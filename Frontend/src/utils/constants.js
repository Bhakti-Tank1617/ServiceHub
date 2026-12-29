// Exact enum from Backend/models/Repair.js
export const REPAIR_STATUSES = [
  'Received',
  'Diagnosing',
  'In Progress',
  'Ready',
  'Delivered',
];

// Exact validation regex from Backend/controllers/customerController.js
export const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const STATUS_CONFIG = {
  Received: {
    label: 'Received',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-200',
    dot: 'bg-slate-500',
    chartColor: '#64748B',
    stepIndex: 0,
  },
  Diagnosing: {
    label: 'Diagnosing',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
    chartColor: '#F59E0B',
    stepIndex: 1,
  },
  'In Progress': {
    label: 'In Progress',
    bg: 'bg-[#F5F3FF]',
    text: 'text-[#7C3AED]',
    border: 'border-[#DDD6FE]',
    dot: 'bg-[#7C3AED]',
    chartColor: '#7C3AED',
    stepIndex: 2,
  },
  Ready: {
    label: 'Ready',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    dot: 'bg-blue-500',
    chartColor: '#3B82F6',
    stepIndex: 3,
  },
  Delivered: {
    label: 'Delivered',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-600',
    chartColor: '#16A34A',
    stepIndex: 4,
  },
};

export const TOKEN_STORAGE_KEY = 'servicehub_auth_token';
export const USER_STORAGE_KEY = 'servicehub_auth_user';
