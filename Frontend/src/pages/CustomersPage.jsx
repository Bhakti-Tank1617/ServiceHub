import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  UserPlus,
  Edit3,
  Trash2,
  Eye,
  Users,
  Phone,
  Mail,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useServiceHubData } from '../hooks/useServiceHubData';
import { customerService } from '../services/customerService';
import { extractApiError, getInitials } from '../utils/formatters';
import CustomerFormModal from '../components/CustomerFormModal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { TableSkeleton } from '../components/Skeletons';

export default function CustomersPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const { customers, repairs, loading, error, refresh } = useServiceHubData();

  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const repairCountMap = useMemo(() => {
    const map = {};
    repairs.forEach((r) => {
      const cid = typeof r.customer === 'object' ? r.customer?._id : r.customer;
      if (cid) map[cid] = (map[cid] || 0) + 1;
    });
    return map;
  }, [repairs]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name?.toLowerCase().includes(q) ||
        c.phone?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const openCreate = () => {
    setEditingCustomer(null);
    setFormOpen(true);
  };

  const openEdit = (customer) => {
    setEditingCustomer(customer);
    setFormOpen(true);
  };

  const handleSave = async (payload) => {
    setSubmitting(true);
    try {
      if (editingCustomer) {
        const updated = await customerService.update(editingCustomer._id, payload);
        toast.success('Customer updated', `${updated.name} saved.`);
      } else {
        const created = await customerService.create(payload);
        toast.success('Customer added', `${created.name} created successfully.`);
      }
      setFormOpen(false);
      await refresh();
    } catch (err) {
      toast.error('Operation failed', extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await customerService.remove(deleteTarget._id);
      toast.success('Customer deleted', `${deleteTarget.name} was removed.`);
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
      <div className="glass-card p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-[#171717]">
            Customer Directory
          </h2>
          <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
            {customers.length} {customers.length === 1 ? 'customer' : 'customers'} registered in ServiceHub
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, email…"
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
          <button type="button" onClick={openCreate} className="sh-btn-primary py-2.5 px-5 text-xs">
            <UserPlus className="w-4 h-4" />
            Add Customer
          </button>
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

      {/* Customer Table */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : filteredCustomers.length === 0 ? (
          <EmptyState
            icon={Users}
            title={search ? 'No matching customers' : 'No customers yet'}
            description={
              search
                ? 'Try adjusting your search query.'
                : 'Add your first customer to start managing repair requests.'
            }
            action={
              !search && (
                <button type="button" onClick={openCreate} className="sh-btn-primary">
                  <UserPlus className="w-4 h-4" />
                  Add Customer
                </button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F5F5F7]/70 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  <th className="py-3.5 px-6">Name</th>
                  <th className="py-3.5 px-6">Phone Number</th>
                  <th className="py-3.5 px-6">Email</th>
                  <th className="py-3.5 px-6">Repairs</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredCustomers.map((customer) => {
                  const count = repairCountMap[customer._id] || 0;
                  return (
                    <tr
                      key={customer._id}
                      className="hover:bg-[#F5F3FF]/40 transition-colors"
                    >
                      <td className="py-4 px-6 whitespace-nowrap">
                        <Link
                          to={`/customers/${customer._id}`}
                          className="flex items-center gap-3 group"
                        >
                          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#A78BFA] text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-sm">
                            {getInitials(customer.name)}
                          </div>
                          <div>
                            <p className="font-bold text-[#171717] group-hover:text-[#7C3AED] transition-colors">
                              {customer.name}
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#171717]">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {customer.phone}
                        </span>
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap text-[#64748B]">
                        {customer.email ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                            {customer.email}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <Link
                          to={`/customers/${customer._id}`}
                          className="inline-flex items-center rounded-full bg-[#F5F3FF] border border-[#DDD6FE] px-3 py-1 text-xs font-bold text-[#7C3AED] hover:bg-[#7C3AED] hover:text-white transition-colors"
                        >
                          {count} {count === 1 ? 'repair' : 'repairs'}
                        </Link>
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/customers/${customer._id}`}
                            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-[#F5F3FF] text-slate-600 hover:text-[#7C3AED] flex items-center justify-center transition-colors"
                            title="View profile & repair history"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEdit(customer)}
                            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-[#171717] flex items-center justify-center transition-colors"
                            title="Edit customer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(customer)}
                              className="w-8 h-8 rounded-xl bg-red-50 hover:bg-[#DC2626] text-[#DC2626] hover:text-white flex items-center justify-center transition-colors"
                              title="Delete customer (Admin)"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      <CustomerFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSave}
        initialCustomer={editingCustomer}
        submitting={submitting}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete customer?"
        message={`Are you sure you want to delete ${deleteTarget?.name || 'this customer'}? This action cannot be undone.`}
        confirmLabel="Delete Customer"
        loading={submitting}
      />
    </div>
  );
}
