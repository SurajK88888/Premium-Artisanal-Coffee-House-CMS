import type { Order, WebsiteContent } from '../types.ts';

export const DEFAULT_TAX_RATE_PERCENT = 8;

export function normalizeTaxRatePercent(
  value: unknown,
  fallback = DEFAULT_TAX_RATE_PERCENT
): number {
  if (value === null || value === undefined || value === '') {
    return fallback;
  }
  const num = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isFinite(num)) {
    return fallback;
  }
  const clamped = Math.min(100, Math.max(0, num));
  return Number(clamped.toFixed(2));
}

export function validateTaxRateInput(raw: string): {
  valid: boolean;
  value?: number;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Tax rate is required (enter 0 for tax-free pricing).' };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num)) {
    return { valid: false, error: 'Please enter a valid numeric percentage (e.g. 8 or 8.25).' };
  }
  if (num < 0 || num > 100) {
    return { valid: false, error: 'Tax rate must be between 0% and 100%.' };
  }
  return { valid: true, value: Number(num.toFixed(2)) };
}

export function formatTaxRateLabel(ratePercent: unknown): string {
  const normalized = normalizeTaxRatePercent(ratePercent);
  return `${Number(normalized.toFixed(2))}%`;
}

export function resolveOrderTaxRate(
  order?: Pick<Order, 'taxRatePercent'> | null,
  storeContent?: Partial<WebsiteContent> | null
): number {
  if (
    order &&
    order.taxRatePercent !== undefined &&
    order.taxRatePercent !== null &&
    Number.isFinite(Number(order.taxRatePercent))
  ) {
    return normalizeTaxRatePercent(order.taxRatePercent);
  }
  return normalizeTaxRatePercent(storeContent?.taxRatePercent, DEFAULT_TAX_RATE_PERCENT);
}

export function computeTaxBreakdown(
  subtotal: number,
  taxRatePercent: number,
  deliveryFee = 0
): {
  subtotal: number;
  taxRatePercent: number;
  taxAmount: number;
  deliveryFee: number;
  grandTotal: number;
} {
  const safeSubtotal = Number((Math.max(0, Number(subtotal) || 0)).toFixed(2));
  const safeRate = normalizeTaxRatePercent(taxRatePercent);
  const safeDelivery = Number((Math.max(0, Number(deliveryFee) || 0)).toFixed(2));
  const taxAmount = Number(((safeSubtotal * safeRate) / 100).toFixed(2));
  const grandTotal = Number((safeSubtotal + taxAmount + safeDelivery).toFixed(2));

  return {
    subtotal: safeSubtotal,
    taxRatePercent: safeRate,
    taxAmount,
    deliveryFee: safeDelivery,
    grandTotal,
  };
}
