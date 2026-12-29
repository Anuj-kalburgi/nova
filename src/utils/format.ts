import type { CurrencyCode } from '../types';
import { CURRENCIES } from './constants';

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function formatCurrency(
  amount: number,
  currency: CurrencyCode = 'INR',
  options?: { compact?: boolean; maximumFractionDigits?: number }
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const info = CURRENCIES[currency] ?? CURRENCIES.INR;
  const maxDigits =
    options?.maximumFractionDigits ?? (currency === 'JPY' ? 0 : safeAmount % 1 === 0 ? 0 : 2);

  try {
    return new Intl.NumberFormat(info.locale, {
      style: 'currency',
      currency,
      notation: options?.compact ? 'compact' : 'standard',
      maximumFractionDigits: maxDigits,
      minimumFractionDigits: options?.compact ? 0 : safeAmount % 1 === 0 ? 0 : 2,
    }).format(safeAmount);
  } catch {
    return `${info.symbol}${safeAmount.toFixed(maxDigits)}`;
  }
}

export function getCurrencySymbol(currency: CurrencyCode = 'INR'): string {
  return CURRENCIES[currency]?.symbol ?? '₹';
}

export function roundAmount(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

export function safePercent(numerator: number, denominator: number): number {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return 0;
  }
  const pct = (numerator / denominator) * 100;
  return Number.isFinite(pct) ? Math.round(pct) : 0;
}

export function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
