import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Phone,
  Mail,
  Edit3,
  Plus,
  Wrench,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  AlertCircle,
} from 'lucide-react';
import { customerService } from '../services/customerService';
import { repairService } from '../services/repairService';
import { useToast } from '../context/ToastContext';
import { REPAIR_STATUSES } from '../utils/constants';
import { extractApiError, formatDate, formatShortId, getInitials, getTechnicianInfo } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';
import CustomerFormModal from '../components/CustomerFormModal';
import RepairFormModal from '../components/RepairFormModal';
import EmptyState from '../components/EmptyState';
import { TableSkeleton } from '../components/Skeletons';

const PAGE_LIMIT = 5;

export default function CustomerDetailsPage() {
  const { id } = useParams();
  const toast = useToast();

  const [customer, setCustomer] = useState(null);
  const [loadingCustomer, setLoadingCustomer] = useState(true);
  const [error, setError] = useState('');

  // Repair history with server-side status filter & pagination
  const [repairs, setRepairs] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRepairs, setTotalRepairs] = useState(0);
  const [loadingRepairs, setLoadingRepairs] = useState(true);

  const [editOpen, setEditOpen] = useState(false);
  const [repairOpen, setRepairOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadCustomer = useCallback(async () => {
    setLoadingCustomer(true);
    setError('');
    try {
      const data = await customerService.getById(id);
      setCustomer(data);
    } catch (err) {
      setError(extractApiError(err, 'Customer not found.'));
    } finally {
      setLoadingCustomer(false);
    }
  }, [id]);

  const loadRepairs = useCallback(async () => {
    setLoadingRepairs(true);
    try {
      const res = await repairService.getByCustomer(id, {
        status: statusFilter,
        page,
        limit: PAGE_LIMIT,
      });
      setRepairs(res.repairs);
      setTotalPages(Math.max(1, res.totalPages || 1));
      setTotalRepairs(res.total || 0);
    } catch (err) {
      toast.error('Failed to load repairs', extractApiError(err));
    } finally {
      setLoadingRepairs(false);
    }
  }, [id, statusFilter, page, toast]);

  useEffect(() => {
    loadCustomer();
  }, [loadCustomer]);

  useEffect(() => {
    if (customer) {
      loadRepairs();
    }
  }, [customer, loadRepairs]);

  const handleUpdateCustomer = async (payload) => {
    setSubmitting(true);
    try {
      const updated = await customerService.update(id, payload);
      setCustomer(updated);
      toast.success('Profile updated', `${updated.name} saved.`);
      setEditOpen(false);
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateRepair = async ({ device, issue }) => {
    setSubmitting(true);
    try {
      await repairService.create(id, { device, issue });
      toast.success('Repair created', `${device} added to ${customer.name}'s history.`);
      setRepairOpen(false);
      setPage(1);
      await loadRepairs();
    } catch (err) {
      toast.error('Failed to create repair', extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingCustomer) {
    return (
      <div className="glass-card p-8 space-y-4">
        <div className="h-6 w-48 rounded-full skeleton" />
        <div className="h-20 w-full rounded-3xl skeleton" />
        <TableSkeleton rows={4} />
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div className="glass-card p-10 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-red-50 text-[#DC2626] flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-[#171717]">{error || 'Customer not found'}</h2>
        <Link to="/customers" className="sh-btn-secondary inline-flex">
          <ArrowLeft className="w-4 h-4" />
          Back to Customers
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/customers"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#64748B] hover:text-[#171717] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Customers
      </Link>

      {/* Customer Profile Hero Card */}
      <section className="glass-card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-5 min-w-0">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#7C3AED] to-[#A78BFA] text-white text-2xl font-extrabold flex items-center justify-center shrink-0 shadow-lg shadow-[#7C3AED]/20">
            {getInitials(customer.name)}
          </div>
          <div className="min-w-0 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171717] truncate">
              {customer.name}
            </h2>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#64748B]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#171717]">
                <Phone className="w-4 h-4 text-[#7C3AED]" />
                {customer.phone}
              </span>
              {customer.email && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-[#7C3AED]" />
                  {customer.email}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button type="button" onClick={() => setEditOpen(true)} className="sh-btn-secondary">
            <Edit3 className="w-4 h-4" />
            Edit Customer
          </button>
          <button type="button" onClick={() => setRepairOpen(true)} className="sh-btn-primary">
            <Plus className="w-4 h-4" />
            Create Repair
          </button>
        </div>
      </section>

      {/* Repair History */}
      <section className="glass-card overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[#171717]">Repair History</h3>
            <p className="text-xs text-[#64748B]">
              {totalRepairs} {totalRepairs === 1 ? 'record' : 'records'} found
              {statusFilter !== 'All' ? ` in ${statusFilter}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {['All', ...REPAIR_STATUSES].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  statusFilter === st
                    ? 'bg-[#171717] text-white shadow-sm'
                    : 'bg-[#F5F5F7] text-[#64748B] hover:text-[#171717]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {loadingRepairs ? (
          <TableSkeleton rows={4} />
        ) : repairs.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title="No repair records found"
            description={
              statusFilter !== 'All'
                ? `No repairs currently match the "${statusFilter}" status.`
                : `${customer.name} does not have any repair requests yet.`
            }
            action={
              statusFilter === 'All' && (
                <button type="button" onClick={() => setRepairOpen(true)} className="sh-btn-primary">
                  <Plus className="w-4 h-4" />
                  Create Repair
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="divide-y divide-slate-100">
              {repairs.map((repair) => (
                <Link
                  key={repair._id}
                  to={`/repairs/${repair._id}`}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#F5F3FF]/40 transition-colors group"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-xs font-bold text-[#7C3AED]">
                        {formatShortId(repair._id)}
                      </span>
                      <span className="font-bold text-sm text-[#171717] group-hover:text-[#7C3AED] transition-colors">
                        {repair.device}
                      </span>
                      <StatusBadge status={repair.status} />
                    </div>
                    <p className="text-xs text-[#64748B] mt-1 line-clamp-1">{repair.issue}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Created {formatDate(repair.createdAt)} · Technician:{' '}
                      <span className="font-medium text-[#171717]">
                        {getTechnicianInfo(repair).isAssigned
                          ? getTechnicianInfo(repair).name
                          : 'Unassigned'}
                      </span>
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C3AED] shrink-0">
                    View Details
                    <ArrowUpRight className="w-4 h-4" />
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
      </section>

      <CustomerFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdateCustomer}
        initialCustomer={customer}
        submitting={submitting}
      />

      <RepairFormModal
        isOpen={repairOpen}
        onClose={() => setRepairOpen(false)}
        onSubmit={handleCreateRepair}
        defaultCustomerId={customer._id}
        submitting={submitting}
      />
    </div>
  );
}
