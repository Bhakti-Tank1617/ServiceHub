import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users,
  Wrench,
  Clock,
  Activity,
  CheckCircle2,
  UserPlus,
  Plus,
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
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import heroBannerImg from '../assets/images/hero-banner.jpg';
import actionCustomersImg from '../assets/images/action-customers.jpg';
import actionRepairImg from '../assets/images/action-repair.jpg';
import actionTrackingImg from '../assets/images/action-tracking.jpg';
import authWorkshopImg from '../assets/images/auth-workshop.jpg';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useServiceHubData } from '../hooks/useServiceHubData';
import { customerService } from '../services/customerService';
import { repairService } from '../services/repairService';
import { REPAIR_STATUSES, STATUS_CONFIG } from '../utils/constants';
import { extractApiError, formatDate, getInitials, getTechnicianInfo } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';
import CustomerFormModal from '../components/CustomerFormModal';
import RepairFormModal from '../components/RepairFormModal';
import EmptyState from '../components/EmptyState';
import { CardSkeleton, TableSkeleton } from '../components/Skeletons';

export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const { customers, repairs, loading, error, refresh } = useServiceHubData();

  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [repairModalOpen, setRepairModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Derived strictly from live backend records
  const stats = useMemo(() => {
    const counts = {
      Received: 0,
      Diagnosing: 0,
      'In Progress': 0,
      Ready: 0,
      Delivered: 0,
    };
    repairs.forEach((r) => {
      if (r.status in counts) counts[r.status] += 1;
    });

    return {
      totalCustomers: customers.length,
      totalRepairs: repairs.length,
      pending: counts.Received + counts.Diagnosing,
      inProgress: counts['In Progress'],
      completed: counts.Ready + counts.Delivered,
      counts,
    };
  }, [customers, repairs]);

  const donutData = useMemo(
    () =>
      REPAIR_STATUSES.map((status) => ({
        name: status,
        value: stats.counts[status] || 0,
        color: STATUS_CONFIG[status].chartColor,
      })).filter((d) => d.value > 0),
    [stats.counts]
  );

  // Only aggregate actual createdAt timestamps — never invent historical dates
  const activityData = useMemo(() => {
    const map = new Map();
    repairs.forEach((r) => {
      if (!r.createdAt) return;
      const d = new Date(r.createdAt);
      if (Number.isNaN(d.getTime())) return;
      const key = d.toISOString().slice(0, 10);
      const label = new Intl.DateTimeFormat('en-IN', {
        day: '2-digit',
        month: 'short',
      }).format(d);
      const existing = map.get(key) || { dateKey: key, label, count: 0 };
      existing.count += 1;
      map.set(key, existing);
    });
    return Array.from(map.values())
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
      .slice(-10);
  }, [repairs]);

  const recentRepairs = useMemo(() => repairs.slice(0, 6), [repairs]);

  const statCards = [
    {
      label: 'Total Customers',
      value: stats.totalCustomers,
      icon: Users,
      accent: 'from-[#7C3AED]/15 to-[#A78BFA]/10 text-[#7C3AED]',
      note: 'Registered profiles',
    },
    {
      label: 'Total Repairs',
      value: stats.totalRepairs,
      icon: Wrench,
      accent: 'from-[#171717]/10 to-slate-200/40 text-[#171717]',
      note: 'Across all customers',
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
      accent: 'from-[#7C3AED]/15 to-blue-100/50 text-[#7C3AED]',
      note: 'Active bench work',
    },
    {
      label: 'Completed',
      value: stats.completed,
      icon: CheckCircle2,
      accent: 'from-emerald-500/15 to-emerald-100/50 text-[#16A34A]',
      note: 'Ready & Delivered',
    },
  ];

  const handleCreateCustomer = async (payload) => {
    setSubmitting(true);
    try {
      const created = await customerService.create(payload);
      toast.success('Customer added', `${created.name} saved to ServiceHub.`);
      setCustomerModalOpen(false);
      await refresh();
    } catch (err) {
      toast.error('Failed to add customer', extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateRepair = async ({ customerId, device, issue }) => {
    setSubmitting(true);
    try {
      await repairService.create(customerId, { device, issue });
      toast.success('Repair created', `${device} logged successfully.`);
      setRepairModalOpen(false);
      await refresh();
    } catch (err) {
      toast.error('Failed to create repair', extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const quickActions = [
    {
      title: 'Customer Management',
      subtitle: 'Browse profiles, edit details & view history',
      image: actionCustomersImg,
      to: '/customers',
    },
    {
      title: 'Create Repair',
      subtitle: 'Log a new device intake & reported issue',
      image: actionRepairImg,
      onClick: () => setRepairModalOpen(true),
    },
    {
      title: 'Track Repairs',
      subtitle: 'Filter active statuses & update progress',
      image: actionTrackingImg,
      to: '/repairs',
    },
    ...(isAdmin
      ? [
          {
            title: 'Assign Technician',
            subtitle: 'Admin queue for unassigned repair tickets',
            image: authWorkshopImg,
            to: '/technicians',
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Photographic Hero Banner */}
      <section className="relative rounded-[32px] overflow-hidden bg-[#171717] min-h-[250px] sm:min-h-[280px] flex items-end shadow-float">
        <img
          src={heroBannerImg}
          alt="Modern electronics repair workshop"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#171717]/95 via-[#171717]/70 to-[#2e1065]/30" />

        <div className="relative z-10 w-full p-7 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-xl space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-md border border-white/20 px-3 py-1 text-[11px] font-semibold text-[#DDD6FE]">
              {isAdmin ? 'Admin Console' : 'Technician Workspace'}
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
              Welcome back, {user?.name}
            </h2>
            <p className="text-sm sm:text-base text-white/80 leading-relaxed">
              Manage your customers, repairs and service operations — all in one place.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCustomerModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white text-sm font-semibold px-5 py-3 transition-all"
            >
              <UserPlus className="w-4 h-4" />
              Add Customer
            </button>
            <button
              type="button"
              onClick={() => setRepairModalOpen(true)}
              className="sh-btn-primary px-5 py-3 shadow-lg shadow-[#7C3AED]/30"
            >
              <Plus className="w-4 h-4" />
              Create Repair
            </button>
          </div>
        </div>
      </section>

      {/* Error Banner */}
      {error && (
        <div className="glass-card border-red-200 bg-red-50/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm font-medium text-[#DC2626]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={refresh} className="sh-btn-secondary py-2 px-4 text-xs">
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Statistics Cards */}
      {loading ? (
        <CardSkeleton count={5} />
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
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

      {/* Analytics Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Status Distribution Donut Chart */}
        <div className="lg:col-span-5 glass-card p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#171717]">Repair Status Distribution</h3>
              <p className="text-xs text-[#64748B]">Live breakdown of current repair records</p>
            </div>
            <span className="rounded-full bg-[#F5F3FF] px-2.5 py-1 text-xs font-bold text-[#7C3AED]">
              {stats.totalRepairs} total
            </span>
          </div>

          {donutData.length === 0 ? (
            <EmptyState
              icon={Wrench}
              title="No repair data yet"
              description="Create your first repair request to view real-time status distribution."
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
                      innerRadius={62}
                      outerRadius={88}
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
                    <span className="font-bold text-[#171717]">{stats.counts[status]}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Repair Activity Over Time (Real createdAt timestamps only) */}
        <div className="lg:col-span-7 glass-card p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#171717]">Repair Intake Activity</h3>
              <p className="text-xs text-[#64748B]">
                Grouped strictly from actual repair creation timestamps
              </p>
            </div>
            <button
              type="button"
              onClick={refresh}
              disabled={loading}
              className="sh-btn-ghost text-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {activityData.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No recorded activity"
              description="Intake activity appears here once repair timestamps exist in MongoDB."
            />
          ) : (
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activityData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="purpleBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#7C3AED" />
                      <stop offset="100%" stopColor="#A78BFA" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748B', fontSize: 11, fontWeight: 500 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748B', fontSize: 11, fontWeight: 500 }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(124, 58, 237, 0.06)' }}
                    contentStyle={{
                      borderRadius: '16px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 8px 24px rgba(23,23,23,0.08)',
                      fontSize: '12px',
                      fontWeight: 600,
                    }}
                  />
                  <Bar
                    dataKey="count"
                    name="Repairs Created"
                    fill="url(#purpleBar)"
                    radius={[10, 10, 0, 0]}
                    maxBarSize={48}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Image-Based Quick Actions */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold tracking-tight text-[#171717]">Quick Actions</h3>
          <span className="text-xs font-medium text-[#64748B]">
            Jump straight into your workflow
          </span>
        </div>

        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            isAdmin ? 'xl:grid-cols-4' : 'xl:grid-cols-3'
          } gap-4`}
        >
          {quickActions.map((action) => {
            const inner = (
              <div className="group relative h-44 rounded-3xl overflow-hidden bg-[#171717] shadow-card hover:shadow-card-hover transition-all duration-300 text-left">
                <img
                  src={action.image}
                  alt={action.title}
                  className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#171717]/95 via-[#171717]/45 to-transparent" />
                <div className="relative z-10 h-full p-5 flex flex-col justify-between">
                  <div className="flex justify-end">
                    <span className="w-9 h-9 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 text-white flex items-center justify-center group-hover:bg-[#7C3AED] group-hover:border-[#7C3AED] transition-colors">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-white">{action.title}</h4>
                    <p className="text-xs text-white/75 mt-1 leading-snug">
                      {action.subtitle}
                    </p>
                  </div>
                </div>
              </div>
            );

            return action.to ? (
              <Link key={action.title} to={action.to} className="block">
                {inner}
              </Link>
            ) : (
              <button
                key={action.title}
                type="button"
                onClick={action.onClick}
                className="block w-full"
              >
                {inner}
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Repairs Table */}
      <section className="glass-card overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[#171717]">Recent Repairs</h3>
            <p className="text-xs text-[#64748B]">Latest device intake records from MongoDB</p>
          </div>
          <Link to="/repairs" className="sh-btn-secondary py-2 px-4 text-xs">
            View All Repairs
          </Link>
        </div>

        {loading ? (
          <TableSkeleton rows={5} />
        ) : recentRepairs.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title="No repairs logged yet"
            description="Start by adding a customer and creating your first repair ticket."
            action={
              <button
                type="button"
                onClick={() => setRepairModalOpen(true)}
                className="sh-btn-primary"
              >
                <Plus className="w-4 h-4" />
                Create First Repair
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F5F5F7]/70 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  <th className="py-3.5 px-6">Customer</th>
                  <th className="py-3.5 px-6">Device</th>
                  <th className="py-3.5 px-6">Issue</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6">Technician</th>
                  <th className="py-3.5 px-6">Date</th>
                  <th className="py-3.5 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentRepairs.map((repair) => {
                  const custName = repair.customerInfo?.name || 'Customer';
                  return (
                    <tr
                      key={repair._id}
                      className="hover:bg-[#F5F3FF]/40 transition-colors"
                    >
                      <td className="py-4 px-6 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#7C3AED]/15 to-[#A78BFA]/20 text-[#7C3AED] text-[11px] font-bold flex items-center justify-center shrink-0">
                            {getInitials(custName)}
                          </div>
                          <span className="font-semibold text-[#171717]">{custName}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 font-semibold text-[#171717] whitespace-nowrap">
                        {repair.device}
                      </td>
                      <td className="py-4 px-6 text-[#64748B] max-w-[260px] truncate">
                        {repair.issue}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <StatusBadge status={repair.status} />
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap text-xs font-medium text-[#171717]">
                        {(() => {
                          const tech = getTechnicianInfo(repair);
                          return tech.isAssigned ? (
                            <span>
                              {tech.name}
                              {tech.isLegacy && (
                                <span className="ml-1 text-[10px] font-medium text-[#F59E0B]">
                                  (legacy)
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">Unassigned</span>
                          );
                        })()}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap text-xs text-[#64748B]">
                        {formatDate(repair.createdAt)}
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <Link
                          to={`/repairs/${repair._id}`}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#F5F3FF] hover:bg-[#7C3AED] text-[#7C3AED] hover:text-white px-3 py-1.5 text-xs font-semibold transition-colors"
                        >
                          Details
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modals */}
      <CustomerFormModal
        isOpen={customerModalOpen}
        onClose={() => setCustomerModalOpen(false)}
        onSubmit={handleCreateCustomer}
        submitting={submitting}
      />
      <RepairFormModal
        isOpen={repairModalOpen}
        onClose={() => setRepairModalOpen(false)}
        onSubmit={handleCreateRepair}
        customers={customers}
        submitting={submitting}
      />
    </div>
  );
}
