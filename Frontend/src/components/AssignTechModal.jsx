import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  ChevronDown,
  Loader2,
  RefreshCw,
  Search,
  UserCheck,
  Wrench,
  User,
} from 'lucide-react';
import Modal from './Modal';
import { userService } from '../services/userService';
import {
  extractApiError,
  formatShortId,
  getInitials,
  getTechnicianInfo,
} from '../utils/formatters';

export default function AssignTechModal({
  isOpen,
  onClose,
  onSubmit,
  repair = null,
  customerName = '',
  submitting = false,
}) {
  const [technicians, setTechnicians] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [selectedId, setSelectedId] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  const currentTech = useMemo(() => getTechnicianInfo(repair), [repair]);

  const resolvedCustomerName =
    customerName ||
    repair?.customerInfo?.name ||
    (typeof repair?.customer === 'object' ? repair.customer?.name : '') ||
    'Unknown Customer';

  const fetchTechnicians = useCallback(async () => {
    setLoadingList(true);
    setLoadError('');
    try {
      const list = await userService.getTechnicians();
      setTechnicians(list);

      // Automatically pre-select currently assigned technician if they exist in the list
      if (currentTech.id && list.some((t) => t._id === currentTech.id)) {
        setSelectedId(currentTech.id);
      } else {
        setSelectedId('');
      }
    } catch (err) {
      setTechnicians([]);
      setSelectedId('');
      setLoadError(extractApiError(err, 'Unable to load registered technicians.'));
    } finally {
      setLoadingList(false);
    }
  }, [currentTech.id]);

  // Refresh technician list every time the modal opens
  useEffect(() => {
    if (!isOpen) {
      setDropdownOpen(false);
      setSearchQuery('');
      return;
    }
    setSearchQuery('');
    setDropdownOpen(false);
    fetchTechnicians();
  }, [isOpen, repair?._id, fetchTechnicians]);

  // Close dropdown on outside click
  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [dropdownOpen]);

  // Focus search input when opening dropdown
  useEffect(() => {
    if (dropdownOpen) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 40);
      return () => clearTimeout(timer);
    }
  }, [dropdownOpen]);

  const filteredTechnicians = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return technicians;
    return technicians.filter(
      (tech) =>
        tech.name?.toLowerCase().includes(q) ||
        tech.email?.toLowerCase().includes(q)
    );
  }, [technicians, searchQuery]);

  const selectedTechnician = useMemo(
    () => technicians.find((t) => t._id === selectedId) || null,
    [technicians, selectedId]
  );

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!selectedTechnician || submitting) return;
    await onSubmit(selectedTechnician._id, selectedTechnician);
  };

  const canSubmit = Boolean(selectedTechnician) && !loadingList && !submitting;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Assign Technician"
      subtitle={
        repair
          ? `Repair ${formatShortId(repair._id)} · Select a registered technician from MongoDB`
          : 'Select a registered technician to handle this repair.'
      }
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleConfirm} className="space-y-5">
        {/* Repair & Customer Context Card */}
        <div className="rounded-2xl bg-[#F5F5F7]/90 border border-slate-200/70 p-4 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-white border border-slate-200/80 text-[#7C3AED] flex items-center justify-center shrink-0">
              <Wrench className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Repair Device
              </p>
              <p className="text-sm font-bold text-[#171717] truncate">
                {repair?.device || '—'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-200/60">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-white border border-slate-200/70 text-[#64748B] flex items-center justify-center shrink-0">
                <User className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                  Customer
                </p>
                <p className="text-xs font-semibold text-[#171717] truncate">
                  {resolvedCustomerName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-[#F5F3FF] border border-[#DDD6FE] text-[#7C3AED] flex items-center justify-center shrink-0">
                <UserCheck className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                  Currently Assigned
                </p>
                <p className="text-xs font-semibold text-[#171717] truncate">
                  {currentTech.isAssigned ? (
                    <span>
                      {currentTech.name}
                      {currentTech.isLegacy && (
                        <span className="ml-1.5 text-[10px] font-medium text-[#F59E0B]">
                          (legacy)
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-slate-400 italic">Unassigned</span>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Searchable Technician Dropdown */}
        <div className="space-y-1.5" ref={dropdownRef}>
          <div className="flex items-center justify-between">
            <label htmlFor="tech-dropdown-trigger" className="sh-label mb-0">
              Select Technician <span className="text-[#DC2626]">*</span>
            </label>
            <button
              type="button"
              onClick={fetchTechnicians}
              disabled={loadingList}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7C3AED] hover:text-[#6D28D9] disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${loadingList ? 'animate-spin' : ''}`} />
              Refresh list
            </button>
          </div>

          {loadingList ? (
            <div className="rounded-2xl bg-[#F5F5F7]/80 border border-slate-200/80 px-4 py-3.5 flex items-center gap-2.5 text-sm text-[#64748B]">
              <Loader2 className="w-4 h-4 animate-spin text-[#7C3AED]" />
              <span>Loading registered technicians…</span>
            </div>
          ) : loadError ? (
            <div className="rounded-2xl bg-red-50 border border-red-200 p-3.5 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2 text-xs font-medium text-[#DC2626]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{loadError}</span>
              </div>
              <button
                type="button"
                onClick={fetchTechnicians}
                className="text-xs font-bold text-[#DC2626] underline shrink-0"
              >
                Retry
              </button>
            </div>
          ) : technicians.length === 0 ? (
            <div className="rounded-2xl bg-[#F5F5F7]/80 border border-dashed border-slate-300 px-4 py-5 text-center">
              <p className="text-sm font-semibold text-[#171717]">
                No registered technicians found
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                Register a technician account first to assign them here.
              </p>
            </div>
          ) : (
            <div className="relative">
              {/* Dropdown Trigger */}
              <button
                id="tech-dropdown-trigger"
                type="button"
                onClick={() => setDropdownOpen((prev) => !prev)}
                aria-haspopup="listbox"
                aria-expanded={dropdownOpen}
                className={`w-full rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-all duration-200 ${
                  dropdownOpen
                    ? 'bg-white border-[#7C3AED] ring-4 ring-[#7C3AED]/10'
                    : 'bg-[#F5F5F7]/80 border-slate-200/80 hover:bg-white hover:border-[#A78BFA]'
                }`}
              >
                {selectedTechnician ? (
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#A78BFA] text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-sm">
                      {getInitials(selectedTechnician.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#171717] truncate">
                        {selectedTechnician.name}
                      </p>
                      <p className="text-xs text-[#64748B] truncate">
                        {selectedTechnician.email}
                      </p>
                    </div>
                  </div>
                ) : (
                  <span className="text-sm text-slate-400 py-1.5 px-1">
                    Choose a registered technician…
                  </span>
                )}

                <ChevronDown
                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                    dropdownOpen ? 'rotate-180 text-[#7C3AED]' : ''
                  }`}
                />
              </button>

              {/* Searchable Dropdown Menu */}
              <AnimatePresence>
                {dropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.99 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-2 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-float overflow-hidden z-30"
                  >
                    {/* Search Input */}
                    <div className="p-2.5 border-b border-slate-100 bg-[#F5F5F7]/50">
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          ref={searchInputRef}
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search by name or email…"
                          className="w-full rounded-xl bg-white border border-slate-200/80 pl-9 pr-3 py-2 text-xs text-[#171717] placeholder:text-slate-400 focus:outline-none focus:border-[#7C3AED] focus:ring-2 focus:ring-[#7C3AED]/10"
                          aria-label="Search technicians by name or email"
                        />
                      </div>
                    </div>

                    {/* Technician Options */}
                    <ul
                      role="listbox"
                      className="max-h-56 overflow-y-auto p-1.5 space-y-1"
                    >
                      {filteredTechnicians.length === 0 ? (
                        <li className="px-3 py-5 text-center text-xs text-[#64748B]">
                          No technicians match &ldquo;{searchQuery}&rdquo;
                        </li>
                      ) : (
                        filteredTechnicians.map((tech) => {
                          const isSelected = tech._id === selectedId;
                          return (
                            <li key={tech._id} role="option" aria-selected={isSelected}>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedId(tech._id);
                                  setDropdownOpen(false);
                                }}
                                className={`w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-all ${
                                  isSelected
                                    ? 'bg-[#F5F3FF] border border-[#DDD6FE]'
                                    : 'border border-transparent hover:bg-[#F5F5F7]'
                                }`}
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div
                                    className={`w-9 h-9 rounded-xl text-xs font-bold flex items-center justify-center shrink-0 ${
                                      isSelected
                                        ? 'bg-gradient-to-br from-[#7C3AED] to-[#A78BFA] text-white'
                                        : 'bg-[#171717] text-white'
                                    }`}
                                  >
                                    {getInitials(tech.name)}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-sm font-bold text-[#171717] truncate">
                                      {tech.name}
                                    </p>
                                    <p className="text-xs text-[#64748B] truncate">
                                      {tech.email}
                                    </p>
                                  </div>
                                </div>
                                {isSelected && (
                                  <span className="w-6 h-6 rounded-full bg-[#7C3AED] text-white flex items-center justify-center shrink-0">
                                    <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                                  </span>
                                )}
                              </button>
                            </li>
                          );
                        })
                      )}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="sh-btn-secondary"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="sh-btn-primary"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UserCheck className="w-4 h-4" />
            )}
            Assign Technician
          </button>
        </div>
      </form>
    </Modal>
  );
}
