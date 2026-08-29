/**
 * ============================================================
 * Rate Conversion — Annual ↔ Monthly (Compound Interest)
 * ============================================================
 *
 * METHODOLOGY: Equivalence of Compound Rates (Juros Compostos)
 * ------------------------------------------------------------
 * In Brazilian and international financial math, an annual effective
 * rate `i_a` and its equivalent monthly effective rate `i_m` satisfy:
 *
 *       (1 + i_a) = (1 + i_m)^12
 *
 * Solving for the monthly rate `i_m`:
 *
 *       i_m = (1 + i_a)^(1/12) - 1
 *
 * CRITICAL RULE:
 * DO NOT divide by 12 (i_a / 12). Simple proportional division ignores
 * monthly compounding and produces an incorrect higher rate.
 *
 * Examples:
 *   - 10.0% a.a. (0.10) → (1.10)^(1/12) - 1 ≈ 0.00797414 (0.7974% a.m.)
 *     (Proportional division would incorrectly give 0.8333% a.m.,
 *      which compounded for 12 months results in 10.47% a.a.!).
 *   - 0.0% a.a. (0.00) → (1.00)^(1/12) - 1 = 0.00000000 (0.0% a.m.)
 *   - 100.0% a.a. (1.00) → (2.00)^(1/12) - 1 ≈ 0.05946309 (5.9463% a.m.)
 * ============================================================
 */

import type { MonthlyRateResult } from './types';
import { roundPercent } from './precision';

/**
 * Convert an annual effective rate to a monthly effective rate
 * using compound interest equivalence: i_m = (1 + i_a)^(1/12) - 1.
 *
 * @param annualRate - Annual rate as decimal (e.g. 0.10 for 10% a.a., or 0 for 0%)
 * @returns Monthly effective rate as raw decimal number (unrounded for high precision math)
 */
export function calculateMonthlyRateFromAnnual(annualRate: number): number {
  if (annualRate === 0) return 0;
  if (annualRate < -1) {
    throw new Error('Annual rate cannot be less than -100% (-1.0)');
  }
  return Math.pow(1 + annualRate, 1 / 12) - 1;
}

/**
 * Convert an annual effective rate to structured details with formatted percent.
 *
 * @param annualRate - Annual rate as decimal (e.g. 0.10 for 10%)
 * @returns MonthlyRateResult with monthly rate, monthly rate percent, and annual rate
 */
export function calculateMonthlyRateDetails(annualRate: number): MonthlyRateResult {
  const monthlyRate = calculateMonthlyRateFromAnnual(annualRate);
  return {
    monthlyRate: roundPercent(monthlyRate),
    monthlyRatePercent: roundPercent(monthlyRate * 100),
    annualRate,
  };
}

/**
 * Convert a monthly effective rate back to an annual effective rate:
 * i_a = (1 + i_m)^12 - 1.
 *
 * @param monthlyRate - Monthly rate as decimal (e.g. 0.007974 for 0.7974% a.m.)
 * @returns Annual rate as raw decimal number
 */
export function calculateAnnualRateFromMonthly(monthlyRate: number): number {
  if (monthlyRate === 0) return 0;
  if (monthlyRate < -1) {
    throw new Error('Monthly rate cannot be less than -100% (-1.0)');
  }
  return Math.pow(1 + monthlyRate, 12) - 1;
}
