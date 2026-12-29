import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Search,
  RefreshCw,
  AlertCircle,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Calendar,
} from 'lucide-react';
import { repairService } from '../services/repairService';
import { extractApiError, formatDate, formatShortId } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { TableSkeleton } from '../components/Skeletons';

const PAGE_LIMIT = 8;

export default function CompletedRepairsPage() {
  const [repairs, setRepairs] = useState([]);
  const [completedCount, setCompletedCount] = useState(0);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 280);
    return () => clearTimeout(t);
  }, [search]);

  const loadCompleted = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await repairService.getMyRepairs({
        scope: 'completed',
        search: debouncedSearch,
        completedFrom: fromDate,
        completedTo: toDate,
        sort: 'newest',
        page,
        limit: PAGE_LIMIT,
      });
      setRepairs(res.repairs);
      setCompletedCount(res.stats?.completed ?? res.total ?? 0);
      setTotalPages(Math.max(1, res.totalPages || 1));
    } catch (err) {
      setError(extractApiError(err, 'Unable to load completed repairs.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, fromDate, toDate, page]);

  useEffect(() => {
    loadCompleted();
  }, [loadCompleted]);

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="glass-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-[#16A34A] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-[#171717]">
                Completed Repairs
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B]">
                <strong className="text-[#171717]">{completedCount}</strong> completed{' '}
                {completedCount === 1 ? 'repair' : 'repairs'} assigned to you (Ready &amp; Delivered)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadCompleted}
            disabled={loading}
            className="sh-btn-secondary py-2.5 px-4 text-xs self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-slate-100">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search completed repairs by device, customer, or ID…"
              className="sh-input pl-10 py-2.5 text-xs"
            />
          </div>
          <div className="md:col-span-3 relative">
            <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              aria-label="Completed from date"
              className="sh-input pl-9 py-2.5 text-xs"
            />
          </div>
          <div className="md:col-span-3 flex items-center gap-2">
            <div className="relative flex-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
                aria-label="Completed to date"
                className="sh-input pl-9 py-2.5 text-xs"
              />
            </div>
            {(fromDate || toDate) && (
              <button
                type="button"
                onClick={() => {
                  setFromDate('');
                  setToDate('');
                  setPage(1);
                }}
                className="text-xs font-semibold text-[#7C3AED] hover:underline shrink-0"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="glass-card border-red-200 bg-red-50/90 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-[#DC2626] font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={loadCompleted} className="sh-btn-secondary py-1.5 px-3 text-xs">
            Retry
          </button>
        </div>
      )}

      <div className="glass-card overflow-hidden">
        {loading ? (
          <TableSkeleton rows={5} />
        ) : repairs.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No completed repairs found"
            description={
              debouncedSearch || fromDate || toDate
                ? 'No completed repairs match your current filters.'
                : 'Repairs you mark as Ready or Delivered will stay archived here for reference.'
            }
          />
        ) : (
          <>
            <div className="divide-y divide-slate-100">
              {repairs.map((repair) => (
                <Link
                  key={repair._id}
                  to={`/repairs/${repair._id}`}
                  className="px-6 py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-[#F5F3FF]/40 transition-colors group"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-[#7C3AED]">
                        {formatShortId(repair._id)}
                      </span>
                      <span className="font-bold text-sm text-[#171717] group-hover:text-[#7C3AED]">
                        {repair.device}
                      </span>
                      <StatusBadge status={repair.status} />
                    </div>
                    <p className="text-xs text-[#64748B]">
                      Customer:{' '}
                      <strong className="text-[#171717]">
                        {repair.customerInfo?.name || 'Customer'}
                      </strong>{' '}
                      · Completed {formatDate(repair.completedAt || repair.updatedAt)}
                    </p>
                    {repair.diagnosisNotes && (
                      <p className="text-xs text-[#171717]/80 bg-[#F5F5F7] rounded-xl px-3 py-2 mt-2 line-clamp-2">
                        <span className="font-semibold">Diagnosis:</span> {repair.diagnosisNotes}
                      </p>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-[#F5F3FF] group-hover:bg-[#7C3AED] text-[#7C3AED] group-hover:text-white px-3 py-1.5 text-xs font-semibold transition-colors shrink-0 self-start">
                    Review History
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              ))}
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
    </div>
  );
}
