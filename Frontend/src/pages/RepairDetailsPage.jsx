import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Wrench,
  User,
  Phone,
  Mail,
  Calendar,
  Clock,
  UserCheck,
  Trash2,
  Loader2,
  AlertCircle,
  Save,
  ShieldAlert,
  FileText,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { repairService } from '../services/repairService';
import { REPAIR_STATUSES } from '../utils/constants';
import { extractApiError, formatDateTime, getInitials, getTechnicianInfo } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';
import RepairStepper from '../components/RepairStepper';
import ActivityTimeline from '../components/ActivityTimeline';
import AssignTechModal from '../components/AssignTechModal';
import ConfirmDialog from '../components/ConfirmDialog';

export default function RepairDetailsPage() {
  const { repairId } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [repair, setRepair] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isForbidden, setIsForbidden] = useState(false);

  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusNote, setStatusNote] = useState('');

  // Structured work record fields + append-only progress note
  const [diagnosisNotes, setDiagnosisNotes] = useState('');
  const [workPerformed, setWorkPerformed] = useState('');
  const [partsReplaced, setPartsReplaced] = useState('');
  const [remarks, setRemarks] = useState('');
  const [progressNote, setProgressNote] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const [assignOpen, setAssignOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const syncFormFields = (data) => {
    setDiagnosisNotes(data?.diagnosisNotes || '');
    setWorkPerformed(data?.workPerformed || '');
    setPartsReplaced(data?.partsReplaced || '');
    setRemarks(data?.remarks || '');
  };

  const loadRepair = useCallback(async () => {
    setLoading(true);
    setError('');
    setIsForbidden(false);
    try {
      const data = await repairService.getById(repairId);
      setRepair(data);
      syncFormFields(data);
    } catch (err) {
      if (err.response?.status === 403) {
        setIsForbidden(true);
      }
      setError(extractApiError(err, 'Repair record not found.'));
    } finally {
      setLoading(false);
    }
  }, [repairId]);

  useEffect(() => {
    loadRepair();
  }, [loadRepair]);

  const handleStatusUpdate = async (newStatus) => {
    if (!repair || newStatus === repair.status) return;
    setUpdatingStatus(true);
    try {
      const updated = await repairService.updateStatus(repair._id, newStatus, statusNote);
      setRepair(updated);
      syncFormFields(updated);
      setStatusNote('');
      toast.success('Status updated', `Repair moved to ${newStatus}.`);
    } catch (err) {
      toast.error('Update failed', extractApiError(err));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSaveNotes = async (e) => {
    e.preventDefault();
    if (!repair) return;
    setSavingNotes(true);
    try {
      const updated = await repairService.updateNotes(repair._id, {
        diagnosisNotes,
        workPerformed,
        partsReplaced,
        remarks,
        progressNote,
      });
      setRepair(updated);
      syncFormFields(updated);
      setProgressNote('');
      toast.success('Work record saved', 'Progress notes and activity history updated.');
    } catch (err) {
      toast.error('Failed to save notes', extractApiError(err));
    } finally {
      setSavingNotes(false);
    }
  };

  const handleAssignTechnician = async (technicianId, selectedTech) => {
    setSubmitting(true);
    try {
      const updated = await repairService.assignTechnician(repair._id, technicianId);
      setRepair(updated);
      syncFormFields(updated);
      toast.success(
        'Technician assigned',
        `Assigned to ${selectedTech?.name || getTechnicianInfo(updated).name || 'technician'}.`
      );
      setAssignOpen(false);
    } catch (err) {
      toast.error('Assignment failed', extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setSubmitting(true);
    try {
      await repairService.remove(repair._id);
      toast.success('Repair deleted', 'The repair ticket has been removed.');
      navigate('/repairs', { replace: true });
    } catch (err) {
      toast.error('Delete failed', extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const backLink = isAdmin ? '/repairs' : '/my-repairs';
  const backLabel = isAdmin ? 'Back to All Repairs' : 'Back to My Repairs';

  if (loading) {
    return (
      <div className="glass-card p-8 space-y-5">
        <div className="h-6 w-40 rounded-full skeleton" />
        <div className="h-12 w-72 rounded-2xl skeleton" />
        <div className="h-24 w-full rounded-3xl skeleton" />
      </div>
    );
  }

  if (error || !repair) {
    return (
      <div className="glass-card p-10 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-red-50 text-[#DC2626] flex items-center justify-center mx-auto">
          {isForbidden ? <ShieldAlert className="w-6 h-6" /> : <AlertCircle className="w-6 h-6" />}
        </div>
        <h2 className="text-lg font-bold text-[#171717]">
          {isForbidden ? 'Access Denied' : error || 'Repair not found'}
        </h2>
        <p className="text-sm text-[#64748B] max-w-md mx-auto">
          {isForbidden
            ? 'This repair is not assigned to your account. You can only view and update repairs currently assigned to you.'
            : 'The requested repair record could not be loaded.'}
        </p>
        <Link to={backLink} className="sh-btn-secondary inline-flex">
          <ArrowLeft className="w-4 h-4" />
          {backLabel}
        </Link>
      </div>
    );
  }

  const customer = typeof repair.customer === 'object' ? repair.customer : null;
  const techInfo = getTechnicianInfo(repair);

  return (
    <div className="space-y-6">
      <Link
        to={backLink}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#64748B] hover:text-[#171717] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        {backLabel}
      </Link>

      {/* Main Header Card */}
      <section className="glass-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-full bg-[#F5F3FF] border border-[#DDD6FE] px-3 py-1 text-[11px] font-bold text-[#7C3AED] font-mono">
                {repair._id}
              </span>
              <StatusBadge status={repair.status} size="md" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#171717] break-words">
              {repair.device}
            </h2>
            <p className="text-sm text-[#64748B] max-w-2xl leading-relaxed">
              <strong className="text-[#171717]">Reported Issue:</strong> {repair.issue}
            </p>
          </div>

          {isAdmin && (
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setAssignOpen(true)}
                className="sh-btn-secondary"
              >
                <UserCheck className="w-4 h-4 text-[#7C3AED]" />
                Assign Technician
              </button>
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="sh-btn-danger"
              >
                <Trash2 className="w-4 h-4" />
                Delete Repair
              </button>
            </div>
          )}
        </div>

        {/* Visual Current Status Stepper */}
        <div className="pt-6 border-t border-slate-100">
          <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-4">
            Current Repair Progress
          </p>
          <RepairStepper status={repair.status} />
        </div>
      </section>

      {/* Grid: Status Update + Metadata + Customer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 glass-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#171717]">Update Repair Status</h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Every status change is recorded automatically in the activity timeline
              </p>
            </div>
            {updatingStatus && <Loader2 className="w-4 h-4 animate-spin text-[#7C3AED]" />}
          </div>

          <div>
            <label htmlFor="status-change-note" className="sh-label">
              Optional note with status update
            </label>
            <input
              id="status-change-note"
              type="text"
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="e.g., Completed power rail diagnostics…"
              className="sh-input py-2.5 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {REPAIR_STATUSES.map((st) => {
              const active = repair.status === st;
              return (
                <button
                  key={st}
                  type="button"
                  disabled={updatingStatus || active}
                  onClick={() => handleStatusUpdate(st)}
                  className={`rounded-2xl border px-4 py-3 text-xs font-bold transition-all ${
                    active
                      ? 'bg-[#171717] border-[#171717] text-white shadow-sm'
                      : 'bg-[#F5F5F7]/70 border-slate-200/80 text-[#171717] hover:border-[#7C3AED] hover:bg-[#F5F3FF] hover:text-[#7C3AED]'
                  }`}
                >
                  {st}
                </button>
              );
            })}
          </div>

          <div className="pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#F5F5F7]/80 p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-white border border-slate-200/70 flex items-center justify-center text-[#7C3AED] shrink-0">
                <Wrench className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  Assigned Technician
                </p>
                <p className="text-sm font-bold text-[#171717] mt-0.5 truncate">
                  {techInfo.isAssigned ? techInfo.name : 'Unassigned'}
                  {techInfo.isLegacy && (
                    <span className="ml-1.5 text-[10px] font-medium text-[#F59E0B]">
                      (legacy)
                    </span>
                  )}
                </p>
                {techInfo.email && (
                  <p className="text-xs text-[#64748B] truncate">{techInfo.email}</p>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-[#F5F5F7]/80 p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-white border border-slate-200/70 flex items-center justify-center text-[#7C3AED] shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                  Created / Assigned
                </p>
                <p className="text-xs font-bold text-[#171717] mt-0.5">
                  {formatDateTime(repair.createdAt)}
                </p>
                {repair.assignedAt && (
                  <p className="text-[11px] text-[#64748B] mt-0.5">
                    Assigned: {formatDateTime(repair.assignedAt)}
                  </p>
                )}
              </div>
            </div>

            {repair.updatedAt && (
              <div className="rounded-2xl bg-[#F5F5F7]/80 p-4 flex items-start gap-3 sm:col-span-2">
                <div className="w-9 h-9 rounded-xl bg-white border border-slate-200/70 flex items-center justify-center text-[#7C3AED] shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                    Last Updated
                  </p>
                  <p className="text-sm font-bold text-[#171717] mt-0.5">
                    {formatDateTime(repair.updatedAt)}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Customer Card */}
        <section className="lg:col-span-5 glass-card p-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <h3 className="text-base font-bold text-[#171717]">Customer Details</h3>
            {customer ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#A78BFA] text-white font-bold flex items-center justify-center shrink-0">
                    {getInitials(customer.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-base text-[#171717] truncate">
                      {customer.name}
                    </p>
                    <p className="text-xs text-[#64748B]">Customer Contact</p>
                  </div>
                </div>

                <div className="space-y-2.5 pt-2">
                  <div className="rounded-2xl bg-[#F5F5F7]/80 px-4 py-3 flex items-center gap-3 text-sm">
                    <Phone className="w-4 h-4 text-[#7C3AED] shrink-0" />
                    <span className="font-semibold text-[#171717]">{customer.phone}</span>
                  </div>
                  <div className="rounded-2xl bg-[#F5F5F7]/80 px-4 py-3 flex items-center gap-3 text-sm">
                    <Mail className="w-4 h-4 text-[#7C3AED] shrink-0" />
                    <span className="text-[#64748B] truncate">
                      {customer.email || 'No email provided'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-sm text-[#64748B]">
                <User className="w-4 h-4" />
                <span>Customer record unavailable.</span>
              </div>
            )}
          </div>

          {isAdmin && customer && (
            <Link to={`/customers/${customer._id}`} className="sh-btn-dark w-full">
              View Customer Profile
            </Link>
          )}
        </section>
      </div>

      {/* Work Records & Progress Notes */}
      <section className="glass-card p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#F5F3FF] border border-[#DDD6FE] text-[#7C3AED] flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#171717]">
              Repair Work Record &amp; Progress Notes
            </h3>
            <p className="text-xs text-[#64748B]">
              Stored persistently in MongoDB. Existing timeline entries are always preserved.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveNotes} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="diagnosis-notes" className="sh-label">
                Diagnosis Notes
              </label>
              <textarea
                id="diagnosis-notes"
                rows={3}
                value={diagnosisNotes}
                onChange={(e) => setDiagnosisNotes(e.target.value)}
                placeholder="Document root cause findings and test readings…"
                className="sh-input resize-none"
              />
            </div>

            <div>
              <label htmlFor="work-performed" className="sh-label">
                Repair Work Performed
              </label>
              <textarea
                id="work-performed"
                rows={3}
                value={workPerformed}
                onChange={(e) => setWorkPerformed(e.target.value)}
                placeholder="Describe steps completed on the device…"
                className="sh-input resize-none"
              />
            </div>

            <div>
              <label htmlFor="parts-replaced" className="sh-label">
                Parts Replaced <span className="font-normal text-[#64748B]">(if applicable)</span>
              </label>
              <input
                id="parts-replaced"
                type="text"
                value={partsReplaced}
                onChange={(e) => setPartsReplaced(e.target.value)}
                placeholder="e.g., OEM Battery Pack, USB-C Port Board"
                className="sh-input"
              />
            </div>

            <div>
              <label htmlFor="tech-remarks" className="sh-label">
                Additional Remarks
              </label>
              <input
                id="tech-remarks"
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Any customer follow-up notes or testing caveats…"
                className="sh-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="progress-note" className="sh-label">
              Append New Timeline Note{' '}
              <span className="font-normal text-[#64748B]">(adds a new dated entry without overwriting history)</span>
            </label>
            <textarea
              id="progress-note"
              rows={2}
              value={progressNote}
              onChange={(e) => setProgressNote(e.target.value)}
              placeholder="Write a timestamped update for this repair…"
              className="sh-input resize-none"
            />
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={savingNotes} className="sh-btn-primary">
              {savingNotes ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save Work Record
            </button>
          </div>
        </form>
      </section>

      {/* Persistent Activity History Timeline */}
      <section className="glass-card p-6 sm:p-8 space-y-5">
        <div>
          <h3 className="text-base font-bold text-[#171717]">Activity History Timeline</h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Authentic chronological log of server-recorded updates, assignments, and notes
          </p>
        </div>

        <ActivityTimeline history={repair.activityHistory || []} />
      </section>

      {isAdmin && (
        <>
          <AssignTechModal
            isOpen={assignOpen}
            onClose={() => setAssignOpen(false)}
            onSubmit={handleAssignTechnician}
            repair={repair}
            customerName={customer?.name || ''}
            submitting={submitting}
          />

          <ConfirmDialog
            isOpen={deleteOpen}
            onClose={() => setDeleteOpen(false)}
            onConfirm={handleDelete}
            title="Delete repair request?"
            message={`This will permanently delete the repair record for ${repair.device}.`}
            confirmLabel="Delete Repair"
            loading={submitting}
          />
        </>
      )}
    </div>
  );
}
