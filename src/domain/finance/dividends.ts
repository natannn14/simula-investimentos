/**
 * ============================================================
 * Dividend Calculation
 * ============================================================
 *
 * Approximates monthly dividend income from an annual Dividend
 * Yield (DY). The standard financial approximation for regular
 * monthly payouts (e.g. FIIs, dividend stocks) is DY / 12.
 *
 * Crucially, dividends are computed and kept SEPARATE from
 * capital appreciation (valorização de cota), enabling precise
 * tracking of income vs growth.
 * ============================================================
 */

import type { DividendResult } from './types';
import { roundCentavos, roundPercent } from './precision';

/**
 * Calculate dividend income for a single monthly period.
 *
 * @param baseValue    - Current capital value (patrimônio) base in BRL
 * @param annualYield  - Annual dividend yield as decimal (e.g. 0.06 for 6% a.a.)
 * @returns DividendResult with credited dividend amount and rate breakdown
 */
export function calculateDividends(
  baseValue: number,
  annualYield: number
): DividendResult {
  if (baseValue <= 0 || annualYield <= 0) {
    return {
      annualYield: Math.max(0, annualYield),
      monthlyYield: 0,
      dividendAmount: 0,
      baseValue: Math.max(0, baseValue),
    };
  }

  const monthlyYield = annualYield / 12;
  const dividendAmount = baseValue * monthlyYield;

  return {
    annualYield,
    monthlyYield: roundPercent(monthlyYield),
    dividendAmount: roundCentavos(dividendAmount),
    baseValue: roundCentavos(baseValue),
  };
}
