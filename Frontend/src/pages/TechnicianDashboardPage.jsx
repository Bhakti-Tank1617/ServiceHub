import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Wrench,
  Clock,
  Activity,
  CheckCircle2,
  ArrowUpRight,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import techBannerImg from '../assets/images/action-repair.jpg';
import { useAuth } from '../context/AuthContext';
import { repairService } from '../services/repairService';
import { REPAIR_STATUSES, STATUS_CONFIG } from '../utils/constants';
import { extractApiError, formatDate, formatShortId, getInitials } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { CardSkeleton, TableSkeleton } from '../components/Skeletons';

export default function TechnicianDashboardPage() {
  const { user } = useAuth();
  const [repairs, setRepairs] = useState([]);
  const [stats, setStats] = useState({
    totalAssigned: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
    byStatus: {
      Received: 0,
      Diagnosing: 0,
      'In Progress': 0,
      Ready: 0,
      Delivered: 0,
    },
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await repairService.getMyRepairs({
        page: 1,
        limit: 50,
        sort: 'newest',
      });
      setRepairs(res.repairs);
      setStats(res.stats);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load your assigned repairs.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const donutData = useMemo(
    () =>
      REPAIR_STATUSES.map((status) => ({
        name: status,
        value: stats.byStatus?.[status] || 0,
        color: STATUS_CONFIG[status].chartColor,
      })).filter((item) => item.value > 0),
    [stats.byStatus]
  );

  const recentlyAssigned = useMemo(() => {
    return [...repairs]
      .sort(
        (a, b) =>
          new Date(b.assignedAt || b.createdAt || 0) -
          new Date(a.assignedAt || a.createdAt || 0)
      )
      .slice(0, 5);
  }, [repairs]);

  const activeRepairs = useMemo(
    () =>
      repairs
        .filter((r) => r.status !== 'Ready' && r.status !== 'Delivered')
        .slice(0, 5),
    [repairs]
  );

  const recentlyCompleted = useMemo(
    () =>
      repairs
        .filter((r) => r.status === 'Ready' || r.status === 'Delivered')
        .sort(
          (a, b) =>
            new Date(b.completedAt || b.updatedAt || 0) -
            new Date(a.completedAt || a.updatedAt || 0)
        )
        .slice(0, 4),
    [repairs]
  );

  const statCards = [
    {
      label: 'Total Assigned',
      value: stats.totalAssigned,
      icon: Wrench,
      accent: 'from-[#171717]/10 to-slate-200/50 text-[#171717]',
      note: 'Assigned to you',
    },
    {
      label: 'Pending Repairs',
      value: stats.pending,
      icon: Clock,
      accent: 'from-amber-500/15 to-amber-100/50 text-[#F59E0B]',
      note: 'Received & Diagnosing',
    },
    {
      label: 'In Progress',
      value: stats.inProgress,
      icon: Activity,
      accent: 'from-[#7C3AED]/15 to-[#A78BFA]/20 text-[#7C3AED]',
      note: 'Active bench work',
    },
    {
      label: 'Completed Repairs',
      value: stats.completed,
      icon: CheckCircle2,
      accent: 'from-emerald-500/15 to-emerald-100/50 text-[#16A34A]',
      note: 'Ready & Delivered',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Personalized Technician Hero Banner */}
      <section className="relative rounded-[32px] overflow-hidden bg-[#171717] min-h-[250px] sm:min-h-[280px] flex items-end shadow-float">
        <img
          src={techBannerImg}
          alt="Electronics technician working in a modern repair workshop"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#171717]/95 via-[#171717]/72 to-[#2e1065]/30" />

        <div className="relative z-10 w-full p-7 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-xl space-y-3">
            <span className="inline-flex items-center rounded-full bg-white/15 backdrop-blur-md border border-white/20 px-3 py-1 text-[11px] font-semibold text-[#DDD6FE]">
              Technician Workspace
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
              Welcome back, {user?.name}
            </h2>
            <p className="text-sm sm:text-base text-white/80 leading-relaxed">
              Manage your assigned repairs, track your progress and keep your work organized.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white text-sm font-semibold px-4 py-3 transition-all"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <Link
              to="/my-repairs"
              className="sh-btn-primary px-5 py-3 shadow-lg shadow-[#7C3AED]/30"
            >
              View My Repairs
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <div className="glass-card border-red-200 bg-red-50/90 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-[#DC2626] font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={loadData} className="sh-btn-secondary py-1.5 px-3 text-xs">
            Retry
          </button>
        </div>
      )}

      {/* Personalized Statistics */}
      {loading ? (
        <CardSkeleton count={4} />
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: idx * 0.04 }}
                className="glass-card-hover p-5 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-semibold text-[#64748B]">{card.label}</span>
                  <div
                    className={`w-10 h-10 rounded-2xl bg-gradient-to-br flex items-center justify-center shrink-0 ${card.accent}`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={2.2} />
                  </div>
                </div>
                <div>
                  <p className="text-3xl font-extrabold tracking-tight text-[#171717]">
                    {card.value}
                  </p>
                  <p className="text-[11px] font-medium text-[#64748B] mt-1">{card.note}</p>
                </div>
              </motion.div>
            );
          })}
        </section>
      )}

      {/* Status Distribution + Active Repairs */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 glass-card p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#171717]">My Repair Statuses</h3>
              <p className="text-xs text-[#64748B]">Only repairs assigned to your account</p>
            </div>
            <span className="rounded-full bg-[#F5F3FF] px-2.5 py-1 text-xs font-bold text-[#7C3AED]">
              {stats.totalAssigned} total
            </span>
          </div>

          {donutData.length === 0 ? (
            <EmptyState
              icon={Wrench}
              title="No repairs assigned yet"
              description="New repairs assigned by your administrator will appear here."
            />
          ) : (
            <div className="flex-1 flex flex-col justify-between gap-4">
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={86}
                      paddingAngle={4}
                      stroke="none"
                    >
                      {donutData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '16px',
                        border: '1px solid #e2e8f0',
                        boxShadow: '0 8px 24px rgba(23,23,23,0.08)',
                        fontSize: '12px',
                        fontWeight: 600,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                {REPAIR_STATUSES.map((status) => (
                  <div key={status} className="flex items-center justify-between text-xs px-2 py-1">
                    <span className="inline-flex items-center gap-2 text-[#64748B] font-medium">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: STATUS_CONFIG[status].chartColor }}
                      />
                      {status}
                    </span>
                    <span className="font-bold text-[#171717]">
                      {stats.byStatus?.[status] || 0}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Active Repairs */}
        <div className="lg:col-span-7 glass-card overflow-hidden flex flex-col">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#171717]">Active Repairs</h3>
              <p className="text-xs text-[#64748B]">In queue or currently in progress</p>
            </div>
            <Link to="/my-repairs" className="sh-btn-secondary py-2 px-3.5 text-xs">
              Open My Repairs
            </Link>
          </div>

          {loading ? (
            <TableSkeleton rows={4} />
          ) : activeRepairs.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No active repairs right now"
              description="You are all caught up on active assignments."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {activeRepairs.map((repair) => (
                <Link
                  key={repair._id}
                  to={`/repairs/${repair._id}`}
                  className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#F5F3FF]/40 transition-colors group"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold text-[#7C3AED]">
                        {formatShortId(repair._id)}
                      </span>
                      <span className="text-sm font-bold text-[#171717] group-hover:text-[#7C3AED] truncate">
                        {repair.device}
                      </span>
                      <StatusBadge status={repair.status} />
                    </div>
                    <p className="text-xs text-[#64748B] truncate mt-1">
                      {repair.customerInfo?.name || 'Customer'} · {repair.issue}
                    </p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#7C3AED] shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recently Assigned & Recently Completed */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 glass-card overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100">
            <h3 className="text-base font-bold text-[#171717]">Recently Assigned</h3>
            <p className="text-xs text-[#64748B]">Latest repairs assigned to you by an admin</p>
          </div>

          {loading ? (
            <TableSkeleton rows={3} />
          ) : recentlyAssigned.length === 0 ? (
            <EmptyState
              icon={Wrench}
              title="No repairs assigned yet"
              description="New repairs assigned by your administrator will appear here."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {recentlyAssigned.map((repair) => (
                <Link
                  key={repair._id}
                  to={`/repairs/${repair._id}`}
                  className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#F5F3FF]/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#7C3AED]/15 to-[#A78BFA]/20 text-[#7C3AED] text-[11px] font-bold flex items-center justify-center shrink-0">
                      {getInitials(repair.customerInfo?.name || 'SH')}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#171717] truncate">
                        {repair.device}
                      </p>
                      <p className="text-xs text-[#64748B] truncate">
                        {repair.customerInfo?.name || 'Customer'} · Assigned{' '}
                        {formatDate(repair.assignedAt || repair.createdAt)}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={repair.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 glass-card overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#171717]">Recently Completed</h3>
              <p className="text-xs text-[#64748B]">Your finished repair work</p>
            </div>
            <Link to="/completed-repairs" className="text-xs font-bold text-[#7C3AED] hover:underline">
              View all
            </Link>
          </div>

          {loading ? (
            <TableSkeleton rows={3} />
          ) : recentlyCompleted.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="No completed repairs yet"
              description="Repairs marked Ready or Delivered will appear here."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {recentlyCompleted.map((repair) => (
                <Link
                  key={repair._id}
                  to={`/repairs/${repair._id}`}
                  className="px-6 py-4 flex items-center justify-between gap-3 hover:bg-[#F5F3FF]/40 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#171717] truncate">{repair.device}</p>
                    <p className="text-xs text-[#64748B] truncate">
                      {repair.customerInfo?.name || 'Customer'} ·{' '}
                      {formatDate(repair.completedAt || repair.updatedAt)}
                    </p>
                  </div>
                  <StatusBadge status={repair.status} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
