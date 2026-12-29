import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  Wrench,
  UserCheck,
  Trash2,
  Eye,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useServiceHubData } from '../hooks/useServiceHubData';
import { repairService } from '../services/repairService';
import { userService } from '../services/userService';
import { REPAIR_STATUSES } from '../utils/constants';
import { extractApiError, formatDate, formatShortId, getTechnicianInfo } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';
import RepairFormModal from '../components/RepairFormModal';
import AssignTechModal from '../components/AssignTechModal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { TableSkeleton } from '../components/Skeletons';

const PAGE_SIZE = 8;

export default function RepairsPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const { customers, repairs, loading, error, refresh } = useServiceHubData();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [techFilter, setTechFilter] = useState('All');
  const [registeredTechs, setRegisteredTechs] = useState([]);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!isAdmin) return;
    userService
      .getTechnicians()
      .then((list) => setRegisteredTechs(list))
      .catch(() => {});
  }, [isAdmin]);

  const [createOpen, setCreateOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const filteredRepairs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return repairs.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      const techInfo = getTechnicianInfo(r);
      if (techFilter !== 'All') {
        if (techFilter === 'unassigned' && techInfo.isAssigned) return false;
        if (techFilter === 'legacy' && !techInfo.isLegacy) return false;
        if (
          techFilter !== 'unassigned' &&
          techFilter !== 'legacy' &&
          techInfo.id !== techFilter
        ) {
          return false;
        }
      }
      if (!q) return true;
      return (
        r._id?.toLowerCase().includes(q) ||
        r.device?.toLowerCase().includes(q) ||
        r.issue?.toLowerCase().includes(q) ||
        techInfo.name.toLowerCase().includes(q) ||
        techInfo.email.toLowerCase().includes(q) ||
        r.customerInfo?.name?.toLowerCase().includes(q) ||
        r.customerInfo?.phone?.toLowerCase().includes(q)
      );
    });
  }, [repairs, statusFilter, techFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredRepairs.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedRepairs = filteredRepairs.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handleCreate = async ({ customerId, device, issue }) => {
    setSubmitting(true);
    try {
      await repairService.create(customerId, { device, issue });
      toast.success('Repair created', `${device} logged successfully.`);
      setCreateOpen(false);
      await refresh();
    } catch (err) {
      toast.error('Failed to create repair', extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (repairId, status) => {
    try {
      await repairService.updateStatus(repairId, status);
      toast.success('Status updated', `Repair moved to ${status}.`);
      await refresh();
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
    }
  };

  const handleAssignTech = async (technicianId, selectedTech) => {
    if (!assignTarget) return;
    setSubmitting(true);
    try {
      await repairService.assignTechnician(assignTarget._id, technicianId);
      toast.success(
        'Technician assigned',
        `${assignTarget.device} assigned to ${selectedTech?.name || 'technician'}.`
      );
      setAssignTarget(null);
      await refresh();
    } catch (err) {
      toast.error('Assignment failed', extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await repairService.remove(deleteTarget._id);
      toast.success('Repair deleted', `${deleteTarget.device} removed.`);
      setDeleteTarget(null);
      await refresh();
    } catch (err) {
      toast.error('Delete failed', extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="glass-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-[#171717]">
              Repair Requests
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
              Aggregated from customer repair APIs · {filteredRepairs.length} matching records
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {isAdmin && (
              <select
                value={techFilter}
                onChange={(e) => {
                  setTechFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by technician"
                className="sh-input py-2.5 px-3 text-xs sm:w-48"
              >
                <option value="All">All Technicians</option>
                <option value="unassigned">Unassigned</option>
                <option value="legacy">Legacy (Text-Only)</option>
                {registeredTechs.map((tech) => (
                  <option key={tech._id} value={tech._id}>
                    {tech.name}
                  </option>
                ))}
              </select>
            )}
            <div className="relative sm:w-60">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search device, customer, tech…"
                className="sh-input pl-10 py-2.5 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={refresh}
              disabled={loading}
              className="sh-btn-secondary py-2.5 px-4 text-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="sh-btn-primary py-2.5 px-5 text-xs"
            >
              <Plus className="w-4 h-4" />
              Create Repair
            </button>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {['All', ...REPAIR_STATUSES].map((st) => {
            const count =
              st === 'All'
                ? repairs.length
                : repairs.filter((r) => r.status === st).length;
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
                  className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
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
          <button type="button" onClick={refresh} className="sh-btn-secondary py-1.5 px-3 text-xs">
            Retry
          </button>
        </div>
      )}

      {/* Repairs Table */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : pagedRepairs.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title={search || statusFilter !== 'All' ? 'No matching repairs' : 'No repairs yet'}
            description={
              search || statusFilter !== 'All'
                ? 'Try clearing your search or selecting another status.'
                : 'Log a device repair request linked to one of your customers.'
            }
            action={
              !search &&
              statusFilter === 'All' && (
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="sh-btn-primary"
                >
                  <Plus className="w-4 h-4" />
                  Create Repair
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F5F5F7]/70 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    <th className="py-3.5 px-6">Repair</th>
                    <th className="py-3.5 px-6">Customer</th>
                    <th className="py-3.5 px-6">Status</th>
                    <th className="py-3.5 px-6">Technician</th>
                    <th className="py-3.5 px-6">Created</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {pagedRepairs.map((repair) => (
                    <tr
                      key={repair._id}
                      className="hover:bg-[#F5F3FF]/40 transition-colors"
                    >
                      <td className="py-4 px-6 max-w-[300px]">
                        <Link
                          to={`/repairs/${repair._id}`}
                          className="group block"
                        >
                          <span className="text-[11px] font-bold text-[#7C3AED]">
                            {formatShortId(repair._id)}
                          </span>
                          <p className="font-bold text-[#171717] group-hover:text-[#7C3AED] transition-colors truncate">
                            {repair.device}
                          </p>
                          <p className="text-xs text-[#64748B] truncate mt-0.5">
                            {repair.issue}
                          </p>
                        </Link>
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        {repair.customerInfo ? (
                          <Link
                            to={`/customers/${repair.customerInfo._id}`}
                            className="hover:text-[#7C3AED] transition-colors"
                          >
                            <p className="font-semibold text-[#171717]">
                              {repair.customerInfo.name}
                            </p>
                            <p className="text-xs text-[#64748B]">
                              {repair.customerInfo.phone}
                            </p>
                          </Link>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1.5">
                          <StatusBadge status={repair.status} />
                          <select
                            value={repair.status}
                            onChange={(e) => handleStatusChange(repair._id, e.target.value)}
                            className="rounded-xl bg-[#F5F5F7] border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#171717] focus:outline-none focus:border-[#7C3AED]"
                            aria-label={`Update status for ${repair.device}`}
                          >
                            {REPAIR_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        {(() => {
                          const tech = getTechnicianInfo(repair);
                          return (
                            <div className="flex items-center gap-2">
                              <div className="min-w-0">
                                <span
                                  className={`block text-xs font-semibold ${
                                    tech.isAssigned ? 'text-[#171717]' : 'text-slate-400 italic'
                                  }`}
                                >
                                  {tech.isAssigned ? tech.name : 'Unassigned'}
                                  {tech.isLegacy && (
                                    <span className="ml-1 text-[10px] font-medium text-[#F59E0B]">
                                      (legacy)
                                    </span>
                                  )}
                                </span>
                                {tech.email && (
                                  <span className="block text-[10px] text-[#64748B] truncate max-w-[160px]">
                                    {tech.email}
                                  </span>
                                )}
                              </div>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => setAssignTarget(repair)}
                                  className="w-7 h-7 rounded-xl bg-[#F5F3FF] hover:bg-[#7C3AED] text-[#7C3AED] hover:text-white flex items-center justify-center transition-colors shrink-0"
                                  title="Assign technician (Admin)"
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          );
                        })()}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap text-xs text-[#64748B]">
                        {formatDate(repair.createdAt)}
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/repairs/${repair._id}`}
                            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-[#F5F3FF] text-slate-600 hover:text-[#7C3AED] flex items-center justify-center transition-colors"
                            title="View repair details"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(repair)}
                              className="w-8 h-8 rounded-xl bg-red-50 hover:bg-[#DC2626] text-[#DC2626] hover:text-white flex items-center justify-center transition-colors"
                              title="Delete repair (Admin)"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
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
                  Page <span className="font-bold text-[#171717]">{currentPage}</span> of{' '}
                  <span className="font-bold text-[#171717]">{totalPages}</span>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage <= 1}
                    className="sh-btn-secondary py-1.5 px-3 text-xs"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage >= totalPages}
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

      <RepairFormModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreate}
        customers={customers}
        submitting={submitting}
      />

      <AssignTechModal
        isOpen={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        onSubmit={handleAssignTech}
        repair={assignTarget}
        customerName={assignTarget?.customerInfo?.name || ''}
        submitting={submitting}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete repair request?"
        message={`Are you sure you want to permanently delete repair ${formatShortId(deleteTarget?._id)} (${deleteTarget?.device || 'device'})?`}
        confirmLabel="Delete Repair"
        loading={submitting}
      />
    </div>
  );
}
