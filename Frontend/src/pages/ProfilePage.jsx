import { useEffect, useState } from 'react';
import { Mail, ShieldCheck, Wrench, Calendar, CheckCircle2, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { userService } from '../services/userService';
import { formatDate, getInitials } from '../utils/formatters';

export default function ProfilePage() {
  const { user, isAdmin } = useAuth();
  const [profile, setProfile] = useState(user);

  useEffect(() => {
    let active = true;
    userService
      .getMe()
      .then((data) => {
        if (active && data) setProfile(data);
      })
      .catch(() => {
        // Keep session user fallback if /users/me fails
      });
    return () => {
      active = false;
    };
  }, []);

  const permissions = isAdmin
    ? [
        { label: 'View and manage all customers & delete records', allowed: true },
        { label: 'View all repairs, assigned & unassigned', allowed: true },
        { label: 'Create repairs & assign/reassign technicians', allowed: true },
        { label: 'Update repair statuses, notes & delete repairs', allowed: true },
        { label: 'View registered technicians & workload stats', allowed: true },
      ]
    : [
        { label: 'View repairs assigned to your account', allowed: true },
        { label: 'Update status & maintain diagnosis/progress notes', allowed: true },
        { label: 'Review completed repairs & activity timelines', allowed: true },
        { label: 'View other technicians’ or unassigned repairs', allowed: false },
        { label: 'Assign technicians or delete repair/customer records', allowed: false },
      ];

  return (
    <div className="max-w-3xl space-y-6">
      <section className="glass-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-6">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#7C3AED] to-[#A78BFA] text-white text-2xl font-extrabold flex items-center justify-center shrink-0 shadow-lg shadow-[#7C3AED]/20">
          {getInitials(profile?.name)}
        </div>
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#171717] truncate">
              {profile?.name}
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F3FF] border border-[#DDD6FE] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#7C3AED]">
              {isAdmin ? <ShieldCheck className="w-3.5 h-3.5" /> : <Wrench className="w-3.5 h-3.5" />}
              {profile?.role}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-[#64748B]">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-[#7C3AED]" />
              {profile?.email}
            </span>
            {profile?.createdAt && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#7C3AED]" />
                Joined {formatDate(profile.createdAt)}
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="glass-card p-6 space-y-4">
        <div>
          <h3 className="text-base font-bold text-[#171717]">Role Permissions</h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Enforced server-side via JWT authentication and role-based ownership checks
          </p>
        </div>

        <ul className="divide-y divide-slate-100">
          {permissions.map((item) => (
            <li
              key={item.label}
              className="py-3 flex items-center gap-3 text-sm"
            >
              {item.allowed ? (
                <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 text-slate-300 shrink-0" />
              )}
              <span className={item.allowed ? 'text-[#171717] font-medium' : 'text-[#64748B]'}>
                {item.label}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
