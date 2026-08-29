/**
 * ============================================================
 * Contribution Engine (Aportes Regulares e Extraordinários)
 * ============================================================
 *
 * Computes monthly contributions with support for:
 *   1. Aporte Fixo: recurring monthly amount.
 *   2. Reajuste Anual (%): annual compound step-up of contribution.
 *   3. Aporte Variável: period-bound contributions.
 *   4. Aporte Extraordinário: 13º salário, annual bonuses, one-off windfalls.
 *   5. Destino opcional: asset allocation or ticker routing.
 * ============================================================
 */

import type {
  ContributionRule,
  ContributionResult,
  ContributionBreakdownItem,
} from './types';
import { roundCentavos } from './precision';

/**
 * Calculate total contribution and itemized breakdown for a specific month.
 *
 * @param rules - Array of active contribution rules
 * @param monthIndex - 1-based month index (e.g. 1 = Month 1, 13 = Month 1 of Year 2)
 * @returns ContributionResult for the given month
 */
export function calculateContribution(
  rules: ContributionRule[],
  monthIndex: number
): ContributionResult {
  if (!rules || rules.length === 0 || monthIndex <= 0) {
    return {
      month: monthIndex,
      totalContribution: 0,
      breakdown: [],
    };
  }

  // Determine current year (0-based: months 1-12 = Year 0, months 13-24 = Year 1, etc.)
  const yearIndex = Math.floor((monthIndex - 1) / 12);
  // Determine calendar month of the year (1 to 12)
  const monthOfYear = ((monthIndex - 1) % 12) + 1;

  const breakdown: ContributionBreakdownItem[] = [];
  let total = 0;

  for (const rule of rules) {
    const startMonth = rule.startMonth ?? 1;
    const endMonth = rule.endMonth;

    // Check month range bounds
    if (monthIndex < startMonth) continue;
    if (endMonth !== undefined && monthIndex > endMonth) continue;

    let appliesThisMonth = true;
    let ruleAmount = 0;

    switch (rule.type) {
      case 'fixo': {
        // Base value adjusted by annual growth rate
        const growth = rule.annualGrowthRate ?? 0;
        const growthFactor = Math.pow(1 + growth, yearIndex);
        ruleAmount = rule.value * growthFactor;
        break;
      }

      case 'variavel': {
        // Variable contribution within active range
        const growth = rule.annualGrowthRate ?? 0;
        const growthFactor = Math.pow(1 + growth, yearIndex);
        ruleAmount = rule.value * growthFactor;
        break;
      }

      case 'extraordinario': {
        // Check if rule specifies active months of year (e.g. month 11/12 for 13th salary)
        if (rule.activeMonthsOfYear && rule.activeMonthsOfYear.length > 0) {
          appliesThisMonth = rule.activeMonthsOfYear.includes(monthOfYear);
        }
        if (appliesThisMonth) {
          const growth = rule.annualGrowthRate ?? 0;
          const growthFactor = Math.pow(1 + growth, yearIndex);
          ruleAmount = rule.value * growthFactor;
        }
        break;
      }
    }

    if (appliesThisMonth && ruleAmount > 0) {
      const roundedAmount = roundCentavos(ruleAmount);
      total += roundedAmount;
      breakdown.push({
        ruleId: rule.id,
        description: rule.description,
        amount: roundedAmount,
        destination: rule.destination,
      });
    }
  }

  return {
    month: monthIndex,
    totalContribution: roundCentavos(total),
    breakdown,
  };
}

/**
 * Convenience helper to calculate total contributions across an entire horizon.
 *
 * @param rules - Array of contribution rules
 * @param horizonMonths - Total simulation horizon in months
 * @returns Array of ContributionResult for each month
 */
export function calculateAllContributions(
  rules: ContributionRule[],
  horizonMonths: number
): ContributionResult[] {
  const results: ContributionResult[] = [];
  for (let m = 1; m <= horizonMonths; m++) {
    results.push(calculateContribution(rules, m));
  }
  return results;
}
