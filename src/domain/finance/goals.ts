/**
 * ============================================================
 * Financial Goal Solver (Planejador de Metas)
 * ============================================================
 *
 * Calculates the required monthly contribution to reach a financial
 * target within a given time horizon, accounting for real returns
 * (inflation-adjusted using the Fisher equation) and existing capital.
 *
 * FINANCIAL FORMULAS:
 *   1. Real Annual Rate (Fisher): r_real = (1 + r_nom) / (1 + r_inf) - 1
 *   2. Monthly Real Rate: i_m = (1 + r_real)^(1/12) - 1
 *   3. FV of Current Capital: FV_curr = PV * (1 + i_m)^n
 *   4. Annuity Future Value Factor: S_n = ((1 + i_m)^n - 1) / i_m
 *   5. Required Contribution: PMT = (Target - FV_curr) / S_n
 * ============================================================
 */

import type { GoalContributionInput, GoalContributionResult } from './types';
import { calculateMonthlyRateFromAnnual } from './rates';
import { roundCentavos, roundPercent } from './precision';

/**
 * Calculate the required monthly contribution to reach a financial goal,
 * current projected total, and feasibility probability.
 *
 * @param input - Goal parameters (target, current capital, deadline, return, inflation)
 * @returns GoalContributionResult
 */
export function calculateGoalContribution(
  input: GoalContributionInput
): GoalContributionResult {
  const {
    targetValue,
    currentValue = 0,
    deadlineMonths,
    currentMonthlyContribution = 0,
    annualReturnRate,
    annualInflationRate = 0,
  } = input;

  if (targetValue <= 0 || deadlineMonths <= 0) {
    return {
      requiredMonthlyContribution: 0,
      currentProjectedValue: roundCentavos(currentValue),
      deficit: 0,
      successProbability: 1.0,
    };
  }

  // 1. Calculate Real Annual Rate (Fisher equation)
  const realAnnualRate = (1 + annualReturnRate) / (1 + annualInflationRate) - 1;
  const i_m = calculateMonthlyRateFromAnnual(realAnnualRate);
  const n = deadlineMonths;

  // 2. Future Value of current capital
  const fvCurrent = i_m === 0
    ? currentValue
    : currentValue * Math.pow(1 + i_m, n);

  // 3. Future Value of current monthly contributions
  let fvCurrentContribs = 0;
  if (currentMonthlyContribution > 0) {
    if (Math.abs(i_m) < 1e-9) {
      fvCurrentContribs = currentMonthlyContribution * n;
    } else {
      fvCurrentContribs = currentMonthlyContribution * ((Math.pow(1 + i_m, n) - 1) / i_m);
    }
  }

  const currentProjectedValue = roundCentavos(fvCurrent + fvCurrentContribs);
  const deficit = roundCentavos(Math.max(0, targetValue - currentProjectedValue));

  // 4. Calculate required monthly contribution to bridge the remaining gap from current capital
  const targetGapFromPrincipal = targetValue - fvCurrent;
  let requiredMonthlyContribution = 0;

  if (targetGapFromPrincipal > 0) {
    if (Math.abs(i_m) < 1e-9) {
      requiredMonthlyContribution = targetGapFromPrincipal / n;
    } else {
      const annuityFactor = (Math.pow(1 + i_m, n) - 1) / i_m;
      requiredMonthlyContribution = targetGapFromPrincipal / annuityFactor;
    }
  }

  // 5. Success Probability (Feasibility score based on progress towards target)
  let successProbability = 1.0;
  if (currentProjectedValue < targetValue) {
    const ratio = currentProjectedValue / targetValue;
    successProbability = roundPercent(Math.max(0, Math.min(0.99, ratio)));
  }

  return {
    requiredMonthlyContribution: roundCentavos(Math.max(0, requiredMonthlyContribution)),
    currentProjectedValue,
    deficit,
    successProbability,
  };
}
