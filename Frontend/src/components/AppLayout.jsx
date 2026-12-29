import { useState, useRef, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  Wrench,
  UserCheck,
  CheckCircle2,
  User,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from './BrandLogo';
import { getInitials } from '../utils/formatters';

function getPageMeta(pathname, isAdmin) {
  if (pathname.startsWith('/customers/')) {
    return { title: 'Customer Profile', crumbs: [{ label: 'Customers', to: '/customers' }, { label: 'Details' }] };
  }
  if (pathname === '/customers') {
    return { title: 'Customers', crumbs: [{ label: 'Dashboard', to: '/dashboard' }, { label: 'Customers' }] };
  }
  if (pathname.startsWith('/repairs/')) {
    return {
      title: 'Repair Details',
      crumbs: [
        { label: isAdmin ? 'All Repairs' : 'My Repairs', to: isAdmin ? '/repairs' : '/my-repairs' },
        { label: 'Details' },
      ],
    };
  }
  if (pathname === '/repairs') {
    return { title: 'All Repairs', crumbs: [{ label: 'Dashboard', to: '/dashboard' }, { label: 'All Repairs' }] };
  }
  if (pathname === '/my-repairs') {
    return { title: 'My Repairs', crumbs: [{ label: 'My Dashboard', to: '/dashboard' }, { label: 'My Repairs' }] };
  }
  if (pathname === '/completed-repairs') {
    return {
      title: 'Completed Repairs',
      crumbs: [{ label: 'My Dashboard', to: '/dashboard' }, { label: 'Completed Repairs' }],
    };
  }
  if (pathname === '/technicians') {
    return { title: 'Technicians', crumbs: [{ label: 'Dashboard', to: '/dashboard' }, { label: 'Technicians' }] };
  }
  if (pathname === '/profile') {
    return { title: 'Profile', crumbs: [{ label: isAdmin ? 'Dashboard' : 'My Dashboard', to: '/dashboard' }, { label: 'Profile' }] };
  }
  return {
    title: isAdmin ? 'Dashboard' : 'My Dashboard',
    crumbs: [{ label: 'ServiceHub' }, { label: isAdmin ? 'Dashboard' : 'My Dashboard' }],
  };
}

export default function AppLayout() {
  const { user, isAdmin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const navItems = isAdmin
    ? [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/customers', label: 'Customers', icon: Users },
        { to: '/repairs', label: 'All Repairs', icon: Wrench },
        { to: '/technicians', label: 'Technicians', icon: UserCheck },
        { to: '/profile', label: 'Profile', icon: User },
      ]
    : [
        { to: '/dashboard', label: 'My Dashboard', icon: LayoutDashboard },
        { to: '/my-repairs', label: 'My Repairs', icon: Wrench },
        { to: '/completed-repairs', label: 'Completed Repairs', icon: CheckCircle2 },
        { to: '/profile', label: 'Profile', icon: User },
      ];

  const pageMeta = getPageMeta(location.pathname, isAdmin);

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex flex-col h-full">
      {/* Brand header */}
      <div
        className={`h-20 px-4 flex items-center ${
          collapsed && !isMobile ? 'justify-center' : 'justify-between'
        }`}
      >
        <Link to="/dashboard" className="focus:outline-none">
          <BrandLogo compact={collapsed && !isMobile} />
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className={`w-7 h-7 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 flex items-center justify-center transition-colors shadow-sm ${
              collapsed ? 'absolute -right-3.5 top-6 z-20' : ''
            }`}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="w-3.5 h-3.5" />
            ) : (
              <ChevronLeft className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>

      {/* Navigation links */}
      <nav className="flex-1 px-3 py-4 space-y-1.5" aria-label="Primary navigation">
        {!collapsed || isMobile ? (
          <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Workspace
          </p>
        ) : null}

        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={collapsed && !isMobile ? item.label : undefined}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-semibold transition-all duration-200 ${
                  collapsed && !isMobile ? 'justify-center px-0' : ''
                } ${
                  isActive
                    ? 'bg-[#171717] text-white shadow-md shadow-[#171717]/15'
                    : 'text-[#64748B] hover:text-[#171717] hover:bg-white/90'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                      isActive ? 'text-[#C4B5FD]' : 'text-slate-400 group-hover:text-[#7C3AED]'
                    }`}
                    strokeWidth={2}
                  />
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom User Card + Logout */}
      <div className="p-3 mt-auto">
        <div
          className={`rounded-2xl bg-gradient-to-br from-[#F5F3FF] to-white border border-[#DDD6FE]/60 p-3 ${
            collapsed && !isMobile ? 'flex flex-col items-center gap-2' : 'space-y-3'
          }`}
        >
          <div
            className={`flex items-center gap-2.5 ${
              collapsed && !isMobile ? 'justify-center' : ''
            }`}
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#A78BFA] text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-sm">
              {getInitials(user?.name)}
            </div>
            {(!collapsed || isMobile) && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#171717] truncate">{user?.name}</p>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#7C3AED]">
                  {isAdmin && <ShieldCheck className="w-3 h-3" />}
                  {user?.role}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title="Log out"
            className={`w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200/80 bg-white hover:bg-red-50 hover:border-red-200 hover:text-[#DC2626] text-xs font-semibold text-[#64748B] py-2 transition-colors ${
              collapsed && !isMobile ? 'px-0' : 'px-3'
            }`}
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            {(!collapsed || isMobile) && <span>Sign Out</span>}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F5F7]">
      {/* Desktop Floating Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-4 h-[calc(100vh-2rem)] ml-4 my-4 rounded-3xl glass-surface transition-all duration-300 relative z-30 ${
          collapsed ? 'w-[78px]' : 'w-[252px]'
        }`}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#171717]/40 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-72 max-w-[82vw] h-full bg-white/95 backdrop-blur-xl shadow-float"
            >
              <SidebarContent isMobile />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 px-4 sm:px-6 lg:px-8 py-4">
        {/* Top Floating Glass Bar */}
        <header className="sticky top-4 z-20 rounded-3xl glass-surface px-4 sm:px-6 py-3 mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden w-9 h-9 rounded-2xl bg-slate-100 hover:bg-slate-200 text-[#171717] flex items-center justify-center shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="min-w-0">
              <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-medium text-[#64748B]">
                {pageMeta.crumbs.map((crumb, idx) => (
                  <span key={crumb.label} className="inline-flex items-center gap-1.5">
                    {idx > 0 && <span className="text-slate-300">/</span>}
                    {crumb.to ? (
                      <Link
                        to={crumb.to}
                        className="hover:text-[#7C3AED] transition-colors"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="text-[#171717]">{crumb.label}</span>
                    )}
                  </span>
                ))}
              </div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#171717] truncate">
                {pageMeta.title}
              </h1>
            </div>
          </div>

          {/* Profile Dropdown */}
          <div className="relative shrink-0" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              className="flex items-center gap-2.5 rounded-2xl bg-white/80 hover:bg-white border border-slate-200/80 pl-1.5 pr-3 py-1.5 transition-all"
              aria-expanded={profileOpen}
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#A78BFA] text-white text-xs font-bold flex items-center justify-center">
                {getInitials(user?.name)}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-bold text-[#171717] leading-tight max-w-[130px] truncate">
                  {user?.name}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#7C3AED] leading-tight">
                  {user?.role}
                </p>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                  profileOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {profileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.98 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 mt-2 w-60 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200/80 shadow-float p-2 z-40"
                >
                  <div className="px-3 py-2.5 border-b border-slate-100 mb-1">
                    <p className="text-sm font-bold text-[#171717] truncate">{user?.name}</p>
                    <p className="text-xs text-[#64748B] truncate">{user?.email}</p>
                    <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#F5F3FF] border border-[#DDD6FE] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#7C3AED]">
                      {user?.role}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-[#DC2626] hover:bg-red-50 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </header>

        {/* Page Outlet with subtle transition */}
        <main className="flex-1 min-w-0 pb-10">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
