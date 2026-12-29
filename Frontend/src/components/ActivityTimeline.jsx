import { ArrowRight, FileText, PlusCircle, RefreshCw, UserCheck } from 'lucide-react';
import { formatDateTime } from '../utils/formatters';
import StatusBadge from './StatusBadge';

const ACTION_META = {
  created: {
    icon: PlusCircle,
    label: 'Repair Created',
    accent: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  status_changed: {
    icon: RefreshCw,
    label: 'Status Updated',
    accent: 'bg-[#F5F3FF] text-[#7C3AED] border-[#DDD6FE]',
  },
  note_updated: {
    icon: FileText,
    label: 'Progress Note',
    accent: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  technician_assigned: {
    icon: UserCheck,
    label: 'Technician Assignment',
    accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

export default function ActivityTimeline({ history = [] }) {
  const ordered = [...history].sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
  );

  if (ordered.length === 0) {
    return (
      <div className="rounded-2xl bg-[#F5F5F7]/70 border border-dashed border-slate-300 px-5 py-8 text-center">
        <p className="text-sm font-semibold text-[#171717]">No recorded activity yet</p>
        <p className="text-xs text-[#64748B] mt-1">
          Future status updates, assignments, and progress notes will appear here chronologically.
        </p>
      </div>
    );
  }

  return (
    <ol className="relative space-y-5 before:absolute before:left-[18px] before:top-2 before:bottom-2 before:w-[2px] before:bg-gradient-to-b before:from-[#A78BFA]/60 before:to-slate-200/70">
      {ordered.map((entry, idx) => {
        const meta = ACTION_META[entry.action] || ACTION_META.note_updated;
        const Icon = meta.icon;
        const actorName =
          entry.performedBy?.name || entry.performedByName || 'System User';
        const actorRole = entry.performedBy?.role || entry.performedByRole || '';

        return (
          <li key={entry._id || idx} className="relative pl-12">
            <span
              className={`absolute left-0 top-0.5 w-9 h-9 rounded-2xl border flex items-center justify-center shadow-sm ${meta.accent}`}
            >
              <Icon className="w-4 h-4" />
            </span>

            <div className="rounded-2xl bg-[#F5F5F7]/70 border border-slate-200/70 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#171717]">{meta.label}</span>
                  <span className="text-xs text-[#64748B]">
                    by <strong className="text-[#171717]">{actorName}</strong>
                  </span>
                  {actorRole && (
                    <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#7C3AED]">
                      {actorRole}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-medium text-[#64748B]">
                  {formatDateTime(entry.createdAt)}
                </span>
              </div>

              {entry.action === 'status_changed' &&
                entry.previousStatus &&
                entry.newStatus && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <StatusBadge status={entry.previousStatus} />
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                    <StatusBadge status={entry.newStatus} />
                  </div>
                )}

              {entry.notes && (
                <p className="text-xs sm:text-sm text-[#171717]/90 leading-relaxed whitespace-pre-wrap">
                  {entry.notes}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
