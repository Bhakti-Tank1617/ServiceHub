import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Wrench,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  ArrowUpDown,
  Loader2,
} from 'lucide-react';
import { repairService } from '../services/repairService';
import { useToast } from '../context/ToastContext';
import { REPAIR_STATUSES } from '../utils/constants';
import { extractApiError, formatDate, formatDateTime, formatShortId } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { TableSkeleton } from '../components/Skeletons';

const PAGE_LIMIT = 8;

export default function MyRepairsPage() {
  const toast = useToast();

  const [repairs, setRepairs] = useState([]);
  const [stats, setStats] = useState({ totalAssigned: 0, byStatus: {} });
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Quick update status modal
  const [statusTarget, setStatusTarget] = useState(null);
  const [newStatus, setNewStatus] = useState('In Progress');
  const [statusNote, setStatusNote] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 280);
    return () => clearTimeout(t);
  }, [search]);

  const loadRepairs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await repairService.getMyRepairs({
        status: statusFilter,
        search: debouncedSearch,
        sort,
        page,
        limit: PAGE_LIMIT,
      });
      setRepairs(res.repairs);
      setStats(res.stats);
      setTotalPages(Math.max(1, res.totalPages || 1));
    } catch (err) {
      setError(extractApiError(err, 'Unable to load your assigned repairs.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch, sort, page]);

  useEffect(() => {
    loadRepairs();
  }, [loadRepairs]);

  const openStatusModal = (repair) => {
    setStatusTarget(repair);
    setNewStatus(repair.status);
    setStatusNote('');
  };

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    if (!statusTarget) return;
    setUpdating(true);
    try {
      await repairService.updateStatus(statusTarget._id, newStatus, statusNote);
      toast.success('Repair updated', `${statusTarget.device} moved to ${newStatus}.`);
      setStatusTarget(null);
      await loadRepairs();
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-[#171717]">
              My Repairs
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
              {stats.totalAssigned} {stats.totalAssigned === 1 ? 'repair' : 'repairs'} assigned to your account
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, device, or ID…"
                className="sh-input pl-10 py-2.5 text-xs"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setSort((prev) => (prev === 'newest' ? 'oldest' : 'newest'));
                setPage(1);
              }}
              className="sh-btn-secondary py-2.5 px-4 text-xs"
              title="Toggle sort order"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              {sort === 'newest' ? 'Newest' : 'Oldest'}
            </button>

            <button
              type="button"
              onClick={loadRepairs}
              disabled={loading}
              className="sh-btn-secondary py-2.5 px-4 text-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {['All', ...REPAIR_STATUSES].map((st) => {
            const count =
              st === 'All'
                ? stats.totalAssigned
                : stats.byStatus?.[st] || 0;
            return (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  statusFilter === st
                    ? 'bg-[#171717] text-white shadow-sm'
                    : 'bg-[#F5F5F7] text-[#64748B] hover:text-[#171717]'
                }`}
              >
                {st}
                <span
                  className={`text-[10px] font-bold px-1.5 rounded-full ${
                    statusFilter === st ? 'bg-white/20 text-white' : 'bg-white text-[#64748B]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="glass-card border-red-200 bg-red-50/90 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-[#DC2626] font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={loadRepairs} className="sh-btn-secondary py-1.5 px-3 text-xs">
            Retry
          </button>
        </div>
      )}

      <div className="glass-card overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : repairs.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title={
              debouncedSearch || statusFilter !== 'All'
                ? 'No matching assigned repairs'
                : 'No repairs assigned yet'
            }
            description={
              debouncedSearch || statusFilter !== 'All'
                ? 'Try clearing your search or choosing a different status filter.'
                : 'No repairs assigned yet. New repairs assigned by your administrator will appear here.'
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F5F5F7]/70 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    <th className="py-3.5 px-6">Repair ID</th>
                    <th className="py-3.5 px-6">Customer</th>
                    <th className="py-3.5 px-6">Device & Issue</th>
                    <th className="py-3.5 px-6">Status</th>
                    <th className="py-3.5 px-6">Assigned</th>
                    <th className="py-3.5 px-6">Updated</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {repairs.map((repair) => (
                    <tr
                      key={repair._id}
                      className="hover:bg-[#F5F3FF]/40 transition-colors"
                    >
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span className="font-mono text-xs font-bold text-[#7C3AED]">
                          {formatShortId(repair._id)}
                        </span>
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <p className="font-semibold text-[#171717]">
                          {repair.customerInfo?.name || 'Customer'}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {repair.customerInfo?.phone || '—'}
                        </p>
                      </td>
                      <td className="py-4 px-6 max-w-[260px]">
                        <p className="font-bold text-[#171717] truncate">{repair.device}</p>
                        <p className="text-xs text-[#64748B] truncate mt-0.5">{repair.issue}</p>
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <StatusBadge status={repair.status} />
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap text-xs text-[#64748B]">
                        {repair.assignedAt ? formatDate(repair.assignedAt) : '—'}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap text-xs text-[#64748B]">
                        {formatDateTime(repair.updatedAt)}
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openStatusModal(repair)}
                            className="rounded-xl bg-[#F5F3FF] hover:bg-[#7C3AED] text-[#7C3AED] hover:text-white px-3 py-1.5 text-xs font-semibold transition-colors"
                          >
                            Update Status
                          </button>
                          <Link
                            to={`/repairs/${repair._id}`}
                            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-[#171717] text-slate-600 hover:text-white flex items-center justify-center transition-colors"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="px-6 py-4 border-t border-slate-100 bg-[#F5F5F7]/50 flex items-center justify-between">
                <p className="text-xs font-medium text-[#64748B]">
                  Page <span className="font-bold text-[#171717]">{page}</span> of{' '}
                  <span className="font-bold text-[#171717]">{totalPages}</span>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="sh-btn-secondary py-1.5 px-3 text-xs"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                    className="sh-btn-secondary py-1.5 px-3 text-xs"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Quick Update Status Modal */}
      <Modal
        isOpen={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        title="Update Repair Status"
        subtitle={
          statusTarget
            ? `${formatShortId(statusTarget._id)} · ${statusTarget.device}`
            : ''
        }
        maxWidth="max-w-md"
      >
        <form onSubmit={handleStatusSubmit} className="space-y-4">
          <div>
            <label htmlFor="quick-status" className="sh-label">
              New Status
            </label>
            <select
              id="quick-status"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="sh-input"
            >
              {REPAIR_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="quick-status-note" className="sh-label">
              Progress Note <span className="font-normal text-[#64748B]">(optional)</span>
            </label>
            <textarea
              id="quick-status-note"
              rows={3}
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="Add a brief update recorded in the activity timeline…"
              className="sh-input resize-none"
            />
          </div>
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setStatusTarget(null)}
              disabled={updating}
              className="sh-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={updating} className="sh-btn-primary">
              {updating && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Update
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
