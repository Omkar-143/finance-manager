import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { RecurringFrequency, CustomCategory } from '@/types';
import { CATEGORY_ICONS, CATEGORY_COLORS, ICON_LIBRARY } from '@/constants';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatCurrencyShort = (amount: number): string => {
  if (Math.abs(amount) >= 10000000) {
    return `₹${(amount / 10000000).toFixed(1)}Cr`;
  }
  if (Math.abs(amount) >= 100000) {
    return `₹${(amount / 100000).toFixed(1)}L`;
  }
  if (Math.abs(amount) >= 1000) {
    return `₹${(amount / 1000).toFixed(1)}K`;
  }
  return amount.toString();
};

export const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date);
};

export const formatRelativeDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  const now = new Date();

  // Reset hours for accurate day comparison
  const dDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dNow = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const diffTime = dNow.getTime() - dDate.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) {
    return new Intl.DateTimeFormat('en-IN', { weekday: 'long' }).format(date);
  }

  return formatDate(dateStr);
};

export const formatDateTime = (timestamp: number): string => {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(timestamp));
};

export const getNextDate = (currentDate: string, frequency: RecurringFrequency): string => {
  const date = new Date(currentDate);

  switch (frequency) {
    case RecurringFrequency.DAILY:
      date.setDate(date.getDate() + 1);
      break;
    case RecurringFrequency.WEEKLY:
      date.setDate(date.getDate() + 7);
      break;
    case RecurringFrequency.MONTHLY:
      date.setMonth(date.getMonth() + 1);
      break;
    case RecurringFrequency.YEARLY:
      date.setFullYear(date.getFullYear() + 1);
      break;
  }
  return date.toISOString().split('T')[0];
};

export const getCategoryStyles = (category: string, customCategories: CustomCategory[] = []) => {
  const custom = customCategories.find(c => c.name === category);
  if (custom) {
    return {
      Icon: ICON_LIBRARY[custom.icon] || CATEGORY_ICONS['Other'],
      color: custom.color
    };
  }
  return {
    Icon: CATEGORY_ICONS[category] || CATEGORY_ICONS['Other'],
    color: CATEGORY_COLORS[category] || '#94a3b8'
  };
};
