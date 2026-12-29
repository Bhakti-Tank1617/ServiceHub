import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserCheck, Wrench, RefreshCw, AlertCircle, ArrowUpRight, Mail } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useServiceHubData } from '../hooks/useServiceHubData';
import { repairService } from '../services/repairService';
import { userService } from '../services/userService';
import { extractApiError, formatDate, getInitials, getTechnicianInfo } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';
import AssignTechModal from '../components/AssignTechModal';
import EmptyState from '../components/EmptyState';
import { TableSkeleton } from '../components/Skeletons';

// Admin-only view backed by GET /api/users/technicians and PATCH /api/repairs/:id/technician
export default function TechniciansPage() {
  const toast = useToast();
  const { repairs, loading: loadingRepairs, error: repairsError, refresh } = useServiceHubData();

  const [registeredTechs, setRegisteredTechs] = useState([]);
  const [loadingTechs, setLoadingTechs] = useState(true);
  const [techsError, setTechsError] = useState('');

  const [assignTarget, setAssignTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadTechnicians = useCallback(async () => {
    setLoadingTechs(true);
    setTechsError('');
    try {
      const list = await userService.getTechnicians();
      setRegisteredTechs(list);
    } catch (err) {
      setTechsError(extractApiError(err, 'Unable to load registered technicians.'));
    } finally {
      setLoadingTechs(false);
    }
  }, []);

  useEffect(() => {
    loadTechnicians();
  }, [loadTechnicians]);

  const handleRefreshAll = async () => {
    await Promise.all([refresh(), loadTechnicians()]);
  };

  // Merge real registered technicians with workload counts derived from repairs
  const technicianCards = useMemo(() => {
    const statsById = new Map();
    repairs.forEach((r) => {
      const info = getTechnicianInfo(r);
      if (!info.id) return;
      const entry = statsById.get(info.id) || {
        total: 0,
        pending: 0,
        inProgress: 0,
        completed: 0,
      };
      entry.total += 1;
      if (r.status === 'Ready' || r.status === 'Delivered') {
        entry.completed += 1;
      } else if (r.status === 'In Progress') {
        entry.inProgress += 1;
      } else {
        entry.pending += 1;
      }
      statsById.set(info.id, entry);
    });

    return registeredTechs.map((tech) => {
      const st = statsById.get(tech._id) || {
        total: 0,
        pending: 0,
        inProgress: 0,
        completed: 0,
      };
      return { ...tech, ...st };
    });
  }, [registeredTechs, repairs]);

  const unassignedOrLegacyRepairs = useMemo(
    () =>
      repairs.filter((r) => {
        const info = getTechnicianInfo(r);
        return !info.isAssigned || info.isLegacy;
      }),
    [repairs]
  );

  const handleAssign = async (technicianId, selectedTech) => {
    if (!assignTarget) return;
    setSubmitting(true);
    try {
      await repairService.assignTechnician(assignTarget._id, technicianId);
      toast.success(
        'Technician assigned',
        `${assignTarget.device} assigned to ${selectedTech?.name || 'technician'}.`
      );
      setAssignTarget(null);
      await handleRefreshAll();
    } catch (err) {
      toast.error('Assignment failed', extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const loading = loadingRepairs || loadingTechs;
  const error = repairsError || techsError;

  return (
    <div className="space-y-6">
      <div className="glass-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-[#171717]">
            Technician Assignments
          </h2>
          <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
            Live registered technicians from MongoDB (admin only)
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefreshAll}
          disabled={loading}
          className="sh-btn-secondary py-2.5 px-4 text-xs self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="glass-card border-red-200 bg-red-50/90 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-[#DC2626] font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={handleRefreshAll}
            className="sh-btn-secondary py-1.5 px-3 text-xs"
          >
            Retry
          </button>
        </div>
      )}

      {/* Registered Technicians Directory */}
      <section className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-[#64748B]">
          Registered Technicians ({technicianCards.length})
        </h3>
        {loadingTechs ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass-card p-5 h-28 skeleton" />
            ))}
          </div>
        ) : technicianCards.length === 0 ? (
          <div className="glass-card">
            <EmptyState
              icon={UserCheck}
              title="No registered technicians found"
              description="Once technicians register an account, they will appear here automatically."
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {technicianCards.map((tech) => (
              <div key={tech._id} className="glass-card-hover p-5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#171717] to-[#4c1d95] text-white text-sm font-bold flex items-center justify-center shrink-0">
                  {getInitials(tech.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-base text-[#171717] truncate">{tech.name}</p>
                  <p className="text-xs text-[#64748B] truncate flex items-center gap-1 mt-0.5">
                    <Mail className="w-3 h-3 shrink-0" />
                    {tech.email}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-[#64748B]">
                    <span>
                      <strong className="text-[#171717]">{tech.total}</strong> total
                    </span>
                    <span>
                      <strong className="text-[#F59E0B]">{tech.pending}</strong> pending
                    </span>
                    <span>
                      <strong className="text-[#7C3AED]">{tech.inProgress}</strong> in progress
                    </span>
                    <span>
                      <strong className="text-[#16A34A]">{tech.completed}</strong> done
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Unassigned / Legacy Queue */}
      <section className="glass-card overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#171717]">
              Unassigned &amp; Legacy Repairs
            </h3>
            <p className="text-xs text-[#64748B]">
              {unassignedOrLegacyRepairs.length}{' '}
              {unassignedOrLegacyRepairs.length === 1 ? 'repair' : 'repairs'} awaiting a registered technician assignment
            </p>
          </div>
        </div>

        {loadingRepairs ? (
          <TableSkeleton rows={4} />
        ) : unassignedOrLegacyRepairs.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title="All repairs are linked to registered technicians"
            description="Every repair ticket is currently assigned to a verified technician account."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {unassignedOrLegacyRepairs.map((repair) => {
              const info = getTechnicianInfo(repair);
              return (
                <div
                  key={repair._id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F5F3FF]/40 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-bold text-sm text-[#171717]">{repair.device}</span>
                      <StatusBadge status={repair.status} />
                      {info.isLegacy && (
                        <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-bold text-amber-700">
                          Legacy: {info.name}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#64748B] truncate mt-1">{repair.issue}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {repair.customerInfo?.name || 'Customer'} · {formatDate(repair.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/repairs/${repair._id}`}
                      className="sh-btn-secondary py-2 px-3 text-xs"
                    >
                      Details
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setAssignTarget(repair)}
                      className="sh-btn-primary py-2 px-4 text-xs"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      Assign
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <AssignTechModal
        isOpen={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        onSubmit={handleAssign}
        repair={assignTarget}
        customerName={assignTarget?.customerInfo?.name || ''}
        submitting={submitting}
      />
    </div>
  );
}
