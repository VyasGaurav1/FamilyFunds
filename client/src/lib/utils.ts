import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ===== Currency Formatting =====
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCurrencyDecimal(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// ===== Date Formatting =====
export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTime(dateString: string): string {
  return new Date(dateString).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatDateTime(dateString: string): string {
  return `${formatDate(dateString)} at ${formatTime(dateString)}`;
}

export function formatRelativeTime(dateString: string): string {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(dateString);
}

// ===== Category Helpers =====
export const CREDIT_CATEGORIES = [
  'Allowance', 'Gift', 'Salary', 'Scholarship', 'Refund', 'Prize', 'Other'
];

export const DEBIT_CATEGORIES = [
  'Food', 'Travel', 'Education', 'Shopping', 'Entertainment', 'Medical', 'Fuel', 'Other'
];

const CATEGORY_COLORS: Record<string, string> = {
  Food: '#FF9F43',
  Travel: '#0ABDE3',
  Education: '#5F27CD',
  Shopping: '#EE5A24',
  Entertainment: '#F368E0',
  Medical: '#01A3A4',
  Fuel: '#576574',
  Allowance: '#00D09C',
  Gift: '#FF6B6B',
  Salary: '#6C5CE7',
  Scholarship: '#2ED573',
  Refund: '#FFA502',
  Prize: '#FFD93D',
  Other: '#8A8A9A',
};

export function getCategoryColor(category: string): string {
  return CATEGORY_COLORS[category] || CATEGORY_COLORS.Other;
}

const CATEGORY_EMOJIS: Record<string, string> = {
  Food: '🍔',
  Travel: '🚗',
  Education: '📚',
  Shopping: '🛍️',
  Entertainment: '🎬',
  Medical: '💊',
  Fuel: '⛽',
  Allowance: '💰',
  Gift: '🎁',
  Salary: '💼',
  Scholarship: '🎓',
  Refund: '↩️',
  Prize: '🏆',
  Other: '📋',
};

export function getCategoryEmoji(category: string): string {
  return CATEGORY_EMOJIS[category] || '📋';
}

// ===== Initials =====
export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

// ===== Avatar Colors =====
const AVATAR_COLORS = [
  'bg-purple-600', 'bg-blue-600', 'bg-emerald-600', 'bg-amber-600',
  'bg-rose-600', 'bg-cyan-600', 'bg-indigo-600', 'bg-teal-600',
];

export function getAvatarColor(name: string): string {
  const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}
