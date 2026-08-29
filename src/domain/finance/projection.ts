/**
 * ============================================================
 * Deterministic Financial Projection Engine
 * ============================================================
 *
 * Simulates portfolio evolution month-by-month following the
 * strict canonical execution sequence:
 *
 *   1. Patrimônio Inicial do Mês (Starting Capital)
 *   2. Rendimento / Juros (Market Growth)
 *   3. Dividendos / Proventos (Cashflow yield)
 *   4. Taxas (Custody/Admin fees)
 *   5. Tributação (IR on taxable gains via TaxationEngine)
 *   6. Aporte do Mês (Contribution with annual escalation)
 *   7. Alocação (Asset weighting)
 *   8. Reinvestimento (Add dividends back if enabled)
 *   9. Atualização de Patrimônio (Ending net value)
 *  10. Registro do Mês (Inflation adjustment & ledger)
 *
 * CRITICAL SEPARATION RULE:
 * Capital Contributed (Aportes) is strictly separated from
 * Capital Appreciation (Valorização), Dividends, and Returns.
 * Total Return is defined as Net Earnings / Total Contributed,
 * NEVER as `patrimonio_final - patrimonio_inicial`.
 * ============================================================
 */

import type {
  ProjectionInput,
  ProjectionMonth,
  ProjectionResult,
  ProjectionSummary,
} from './types';
import { calculateMonthlyRateFromAnnual } from './rates';
import { calculateDividends } from './dividends';
import { calculateTax, getTaxRulesForAsset } from './taxation';
import { calculateInflationAdjustment } from './inflation';
import { roundCentavos, roundPercent } from './precision';

/**
 * Execute a deterministic monthly projection over a specified horizon.
 *
 * @param input - Projection parameters
 * @returns ProjectionResult with full monthly ledger and comprehensive summary
 */
export function calculateProjection(input: ProjectionInput): ProjectionResult {
  const {
    initialValue = 0,
    annualReturnRate = 0,
    annualDividendYield = 0,
    annualInflationRate = 0,
    monthlyContribution = 0,
    contributionGrowthRate = 0,
    horizonMonths = 0,
    reinvestDividends = true,
    monthlyFeeRate = 0,
    averageHoldingDays = 730, // > 720 days -> 15% rate by default
    isTaxExempt = false, // legacy override
    assetType,
  } = input;

  const {
    appreciationRuleId,
    dividendRuleId,
    isAppreciationExempt,
    isDividendExempt,
  } = getTaxRulesForAsset(assetType);

  // If the legacy override is true, we force both to be exempt
  const finalAppreciationExempt = isTaxExempt || isAppreciationExempt;
  const finalDividendExempt = isTaxExempt || isDividendExempt;

  if (horizonMonths <= 0) {
    const initRounded = roundCentavos(Math.max(0, initialValue));
    return {
      months: [],
      summary: {
        totalContributed: initRounded,
        totalAppreciation: 0,
        totalDividends: 0,
        totalFees: 0,
        totalTaxes: 0,
        finalValueNominal: initRounded,
        finalValueReal: initRounded,
        nominalReturnPercent: 0,
        realReturnPercent: 0,
        totalEarnings: 0,
      },
    };
  }

  // Pre-calculate monthly equivalent rates
  const monthlyReturnRate = calculateMonthlyRateFromAnnual(annualReturnRate);

  let currentBalance = Math.max(0, initialValue);
  let cumulativeContributed = Math.max(0, initialValue);
  let cumulativeAppreciation = 0;
  let cumulativeDividends = 0;
  let cumulativeFees = 0;
  let cumulativeTaxes = 0;

  const months: ProjectionMonth[] = [];

  for (let m = 1; m <= horizonMonths; m++) {
    const startValue = currentBalance;

    // 1 & 2. Rendimento (Market Appreciation / Interest)
    const monthAppreciation = startValue * monthlyReturnRate;

    // 3. Dividendos / Proventos
    const divResult = calculateDividends(startValue, annualDividendYield);
    const monthDividends = divResult.dividendAmount;

    // 4. Taxas (Fees)
    const monthFees = startValue * monthlyFeeRate;

    // 5. Tributação (IR sobre o rendimento tributável e proventos)
    let monthTaxes = 0;
    
    // Tax on appreciation
    if (monthAppreciation > 0 && !finalAppreciationExempt) {
      const taxResult = calculateTax({
        gain: monthAppreciation,
        holdingDays: averageHoldingDays,
        ruleId: appreciationRuleId,
      });
      monthTaxes += taxResult.taxAmount;
    }

    // Tax on dividends
    if (monthDividends > 0 && !finalDividendExempt) {
      const divTaxResult = calculateTax({
        gain: monthDividends,
        holdingDays: averageHoldingDays,
        ruleId: dividendRuleId,
      });
      monthTaxes += divTaxResult.taxAmount;
    }

    // 6. Aporte do Mês (adjusted for annual growth)
    const yearIndex = Math.floor((m - 1) / 12);
    const growthMultiplier = Math.pow(1 + contributionGrowthRate, yearIndex);
    const monthContribution = monthlyContribution * growthMultiplier;

    // 7 & 8. Reinvestimento
    const reinvestedDividends = reinvestDividends ? monthDividends : 0;

    // 9. Atualização de Patrimônio
    const endValue =
      startValue +
      monthAppreciation +
      reinvestedDividends -
      monthFees -
      monthTaxes +
      monthContribution;

    currentBalance = Math.max(0, endValue);
    cumulativeContributed += monthContribution;
    cumulativeAppreciation += monthAppreciation;
    cumulativeDividends += monthDividends;
    cumulativeFees += monthFees;
    cumulativeTaxes += monthTaxes;

    // 10. Registro do Mês (Ajuste de Inflação)
    const inflationResult = calculateInflationAdjustment(
      currentBalance,
      annualInflationRate,
      m
    );

    months.push({
      month: m,
      capitalContributed: roundCentavos(cumulativeContributed),
      appreciation: roundCentavos(cumulativeAppreciation),
      dividends: roundCentavos(cumulativeDividends),
      interest: roundCentavos(cumulativeAppreciation),
      fees: roundCentavos(cumulativeFees),
      taxes: roundCentavos(cumulativeTaxes),
      endingValue: roundCentavos(currentBalance),
      endingValueReal: inflationResult.realValue,
      contributionThisMonth: roundCentavos(monthContribution),
      earningsThisMonth: roundCentavos(monthAppreciation + monthDividends),
      taxesThisMonth: roundCentavos(monthTaxes),
    });
  }

  // Summary aggregation
  const finalValueNominal = roundCentavos(currentBalance);
  const finalInflationResult = calculateInflationAdjustment(
    currentBalance,
    annualInflationRate,
    horizonMonths
  );
  const finalValueReal = finalInflationResult.realValue;

  const totalContributed = roundCentavos(cumulativeContributed);
  const totalAppreciation = roundCentavos(cumulativeAppreciation);
  const totalDividends = roundCentavos(cumulativeDividends);
  const totalFees = roundCentavos(cumulativeFees);
  const totalTaxes = roundCentavos(cumulativeTaxes);
  const totalEarnings = roundCentavos(totalAppreciation + totalDividends - totalFees - totalTaxes);

  const nominalReturnPercent = totalContributed > 0
    ? roundPercent((totalEarnings / totalContributed) * 100)
    : 0;

  const realReturnPercent = totalContributed > 0
    ? roundPercent(((finalValueReal - totalContributed) / totalContributed) * 100)
    : 0;

  const summary: ProjectionSummary = {
    totalContributed,
    totalAppreciation,
    totalDividends,
    totalFees,
    totalTaxes,
    finalValueNominal,
    finalValueReal,
    nominalReturnPercent,
    realReturnPercent,
    totalEarnings,
  };

  return {
    months,
    summary,
  };
}

/**
 * Calculate the monthly passive income given a real capital base and a withdrawal rate.
 * @param realCapital - The inflation-adjusted capital (Patrimônio Real).
 * @param monthlyWithdrawalRate - The desired monthly withdrawal rate (e.g. 0.005 for 0.5%).
 * @returns The calculated passive income.
 */
export function calculatePassiveIncome(realCapital: number, monthlyWithdrawalRate: number): number {
  return roundCentavos(Math.max(0, realCapital) * monthlyWithdrawalRate);
}
