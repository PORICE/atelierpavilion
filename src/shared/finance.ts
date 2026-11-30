/**
 * Shared, integer-minor-unit money helpers.
 *
 * Client values expressed in KES are converted once at the boundary. All
 * authoritative ledger, payment and refund arithmetic uses integer minor
 * units (cents) so repeated calculations cannot accumulate binary-float error.
 */

import type { ProductCategory } from '../types/rental';

export type CurrencyCode = 'KES';

export interface RfqFeeConfig {
  rate: number;
  minFeeKes: number;
  maxFeeKes: number;
  fallbackByCategory: Partial<Record<ProductCategory, number>>;
}

export interface RfqFeeInput {
  declaredBudgetKes?: number;
  budgetMinKes?: number;
  budgetMaxKes?: number;
  category?: ProductCategory;
}

export interface RfqFeeMinorResult {
  feeMinor: number;
  declaredValueMinor: number;
  basis: 'declared_budget' | 'budget_range_midpoint' | 'category_fallback';
  formula: string;
  categoryFallbackMinor?: number;
  rangeMidpointUsed?: boolean;
}

export function kesToMinor(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
  const minor = Math.round(value * 100);
  return Number.isSafeInteger(minor) ? minor : null;
}

export function minorToKes(value: number): number {
  return Math.round(value) / 100;
}

export function formatMinor(value: number, currency: CurrencyCode = 'KES'): string {
  const formatter = new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return formatter.format(minorToKes(value));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Central RFQ fee formula: MIN(MAX(estimated value x 0.005, KES 50), KES 3,000).
 * A budget range uses its midpoint; the category fallback applies only when no
 * usable budget exists. The caller supplies server configuration.
 */
export function calculateRfqFeeMinor(
  input: RfqFeeInput,
  config: RfqFeeConfig
): RfqFeeMinorResult | null {
  const declared = kesToMinor(input.declaredBudgetKes ?? 0);
  const rangeMin = kesToMinor(input.budgetMinKes ?? 0);
  const rangeMax = kesToMinor(input.budgetMaxKes ?? 0);
  const minFee = kesToMinor(config.minFeeKes);
  const maxFee = kesToMinor(config.maxFeeKes);
  if (
    declared === null ||
    rangeMin === null ||
    rangeMax === null ||
    minFee === null ||
    maxFee === null ||
    !Number.isFinite(config.rate) ||
    config.rate <= 0 ||
    maxFee < minFee
  ) {
    return null;
  }

  const midpointMinor = rangeMin > 0 && rangeMax >= rangeMin
    ? Math.round((rangeMin + rangeMax) / 2)
    : 0;
  const basisMinor = declared > 0 ? declared : midpointMinor;

  if (basisMinor > 0) {
    const raw = Math.round(basisMinor * config.rate);
    const feeMinor = clamp(raw, minFee, maxFee);
    const usedMidpoint = declared <= 0;
    return {
      feeMinor,
      declaredValueMinor: basisMinor,
      basis: usedMidpoint ? 'budget_range_midpoint' : 'declared_budget',
      formula: usedMidpoint
        ? `0.5% of budget range midpoint (KES ${minorToKes(basisMinor)})`
        : `0.5% of declared budget (KES ${minorToKes(basisMinor)})`,
      rangeMidpointUsed: usedMidpoint || undefined,
    };
  }

  const fallbackKes = input.category ? config.fallbackByCategory[input.category] : undefined;
  const fallbackMinor = fallbackKes == null ? null : kesToMinor(fallbackKes);
  if (fallbackMinor === null || fallbackMinor <= 0) return null;
  const feeMinor = clamp(fallbackMinor, minFee, maxFee);
  return {
    feeMinor,
    declaredValueMinor: 0,
    basis: 'category_fallback',
    formula: `Category fallback for ${input.category ?? 'unspecified'}`,
    categoryFallbackMinor: fallbackMinor,
  };
}

export function isValidMinorAmount(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}

export function isValidPositiveMinorAmount(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) > 0;
}
