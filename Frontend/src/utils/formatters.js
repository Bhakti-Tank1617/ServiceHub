export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatShortId(id = '') {
  if (!id) return '—';
  const str = String(id);
  if (str.length <= 8) return str.toUpperCase();
  return `#${str.slice(-6).toUpperCase()}`;
}

export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SH';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getPasswordStrength(password = '') {
  if (!password) return { score: 0, label: '', color: 'bg-slate-200' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-[#DC2626]' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-[#F59E0B]' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-[#7C3AED]' };
  return { score: 4, label: 'Strong', color: 'bg-[#16A34A]' };
}

export function getTechnicianInfo(repair) {
  if (!repair) {
    return { id: '', name: '', email: '', isAssigned: false, isLegacy: false };
  }
  const ref = repair.technicianId;
  if (ref && typeof ref === 'object' && ref._id) {
    return {
      id: ref._id,
      name: ref.name || repair.technician || 'Technician',
      email: ref.email || '',
      isAssigned: true,
      isLegacy: false,
    };
  }
  if (typeof repair.technician === 'string' && repair.technician.trim()) {
    return {
      id: typeof ref === 'string' ? ref : '',
      name: repair.technician.trim(),
      email: '',
      isAssigned: true,
      isLegacy: !ref,
    };
  }
  return { id: '', name: '', email: '', isAssigned: false, isLegacy: false };
}

export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  if (error.response?.data) {
    const data = error.response.data;
    if (typeof data.message === 'string' && data.message.trim()) return data.message;
    if (typeof data.error === 'string' && data.error.trim()) return data.error;
  }
  const status = error.response?.status;
  if (status === 400) return 'Invalid request. Please check your inputs.';
  if (status === 401) return 'Authentication required or session expired.';
  if (status === 403) return 'Access denied: insufficient permissions.';
  if (status === 404) return 'Requested record was not found.';
  if (status >= 500) return 'Server error. Please try again shortly.';
  if (error.code === 'ECONNABORTED') return 'Request timed out. Check if the backend is running.';
  if (!error.response) return 'Cannot reach the ServiceHub server. Ensure Backend is running on port 3000.';
  return error.message || fallback;
}
