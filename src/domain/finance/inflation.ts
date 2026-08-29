/**
 * ============================================================
 * Inflation Adjustment — Nominal vs Real Purchasing Power
 * ============================================================
 *
 * METHODOLOGY: Fisher Equation & Monthly Inflation Compounding
 * ------------------------------------------------------------
 * Given an annual inflation rate `i_inf` (e.g. 0.045 for 4.5% a.a. IPCA)
 * and a time horizon of `m` months, the cumulative inflation factor is:
 *
 *       F_inf = (1 + i_inf)^(m / 12)
 *
 * The real purchasing power (in today's currency units) is:
 *
 *       V_real = V_nominal / F_inf
 *
 * The loss of purchasing power is:
 *
 *       Loss% = (1 - 1 / F_inf) * 100
 *
 * Note: If inflation is 0%, F_inf = 1, V_real = V_nominal, Loss% = 0.
 * ============================================================
 */

import type { InflationAdjustmentResult } from './types';
import { roundCentavos, roundPercent } from './precision';

/**
 * Adjust a nominal future monetary amount for inflation.
 *
 * @param nominalValue       - Future nominal value in BRL
 * @param annualInflationRate - Annual inflation rate as decimal (e.g. 0.045 for 4.5% a.a.)
 * @param horizonMonths       - Number of months elapsed (e.g. 120 for 10 years)
 * @returns InflationAdjustmentResult with real value and purchasing power loss
 */
export function calculateInflationAdjustment(
  nominalValue: number,
  annualInflationRate: number,
  horizonMonths: number
): InflationAdjustmentResult {
  if (nominalValue <= 0 || horizonMonths <= 0 || annualInflationRate <= 0) {
    return {
      nominalValue: roundCentavos(Math.max(0, nominalValue)),
      realValue: roundCentavos(Math.max(0, nominalValue)),
      inflationFactor: 1.0,
      purchasingPowerLoss: 0,
    };
  }

  // Monthly compound inflation factor
  const inflationFactor = Math.pow(1 + annualInflationRate, horizonMonths / 12);
  const realValue = nominalValue / inflationFactor;
  const purchasingPowerLoss = (1 - 1 / inflationFactor) * 100;

  return {
    nominalValue: roundCentavos(nominalValue),
    realValue: roundCentavos(realValue),
    inflationFactor: roundPercent(inflationFactor),
    purchasingPowerLoss: roundPercent(purchasingPowerLoss),
  };
}
