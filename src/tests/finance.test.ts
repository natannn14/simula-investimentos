import { describe, it, expect } from 'vitest';
import {
  calculateMonthlyRateFromAnnual,
  calculateAnnualRateFromMonthly,
  calculateMonthlyRateDetails,
  calculateDividends,
  calculateTax,
  TaxationEngine,
  calculateAllocation,
  calculateProjection,
  calculateInflationAdjustment,
  calculateContribution,
  calculateAllContributions,
  calculateMovingAverage,
  calculateLinearRegression,
  calculateGoalContribution,
  roundCentavos,
  roundPercent,
  approxEqual,
} from '@/domain/finance';

describe('Finance Engine — Precision & Rounding', () => {
  it('correctly rounds to 2 decimal places (centavos)', () => {
    expect(roundCentavos(10.555)).toBe(10.56);
    expect(roundCentavos(10.554)).toBe(10.55);
    expect(roundCentavos(0.1 + 0.2)).toBe(0.3);
    expect(roundCentavos(0)).toBe(0);
  });

  it('correctly rounds percentages to 4 decimal places', () => {
    expect(roundPercent(0.00797414)).toBe(0.008);
    expect(roundPercent(12.34567)).toBe(12.3457);
  });

  it('verifies approxEqual helper within epsilon', () => {
    expect(approxEqual(100.004, 100.0, 0.01)).toBe(true);
    expect(approxEqual(100.05, 100.0, 0.01)).toBe(false);
  });
});

describe('1. Rate Conversion — Compound Interest Equivalence', () => {
  it('converts annual effective rate to monthly effective rate via compound interest', () => {
    // 10% a.a. -> (1.10)^(1/12) - 1 ≈ 0.00797414 (0.7974% a.m.)
    const monthlyRate = calculateMonthlyRateFromAnnual(0.10);
    expect(monthlyRate).toBeCloseTo(0.00797414, 6);

    // NOT simple division (0.10 / 12 = 0.008333)
    expect(monthlyRate).not.toBeCloseTo(0.10 / 12, 4);

    // 12% a.a. -> (1.12)^(1/12) - 1 ≈ 0.00948879
    const monthlyRate12 = calculateMonthlyRateFromAnnual(0.12);
    expect(monthlyRate12).toBeCloseTo(0.00948879, 6);
  });

  it('returns formatted details correctly', () => {
    const details = calculateMonthlyRateDetails(0.10);
    expect(details.annualRate).toBe(0.10);
    expect(details.monthlyRatePercent).toBeCloseTo(0.7974, 2);
  });

  it('reverses monthly rate back to annual rate accurately', () => {
    const monthlyRate = calculateMonthlyRateFromAnnual(0.10);
    const annualBack = calculateAnnualRateFromMonthly(monthlyRate);
    expect(annualBack).toBeCloseTo(0.10, 6);
  });

  it('handles edge case of 0% rate', () => {
    expect(calculateMonthlyRateFromAnnual(0)).toBe(0);
    expect(calculateAnnualRateFromMonthly(0)).toBe(0);
  });

  it('handles high rates (100% a.a.)', () => {
    // (1 + 1.0)^(1/12) - 1 = 2^(1/12) - 1 ≈ 0.059463
    const rate100 = calculateMonthlyRateFromAnnual(1.0);
    expect(rate100).toBeCloseTo(0.059463, 5);
  });
});

describe('2. Dividends Calculation', () => {
  it('calculates monthly dividends based on DY/12, separated from appreciation', () => {
    // R$ 100.000 with 6% a.a. DY -> monthly yield = 0.5%, monthly dividend = R$ 500.00
    const result = calculateDividends(100000, 0.06);
    expect(result.annualYield).toBe(0.06);
    expect(result.monthlyYield).toBe(0.005);
    expect(result.dividendAmount).toBe(500.00);
    expect(result.baseValue).toBe(100000.00);
  });

  it('handles zero base value or zero yield', () => {
    const resZeroVal = calculateDividends(0, 0.08);
    expect(resZeroVal.dividendAmount).toBe(0);

    const resZeroYield = calculateDividends(50000, 0);
    expect(resZeroYield.dividendAmount).toBe(0);
  });
});

describe('3. Taxation Engine — All Brackets & Exemptions', () => {
  it('applies 22.5% for holding period up to 180 days', () => {
    const res = calculateTax({ gain: 1000, holdingDays: 90 });
    expect(res.taxAmount).toBe(225.00);
    expect(res.netGain).toBe(775.00);
    expect(res.effectiveRate).toBe(0.225);
  });

  it('applies 20.0% for holding period 181 to 360 days', () => {
    const res = calculateTax({ gain: 1000, holdingDays: 200 });
    expect(res.taxAmount).toBe(200.00);
    expect(res.netGain).toBe(800.00);
    expect(res.effectiveRate).toBe(0.20);
  });

  it('applies 17.5% for holding period 361 to 720 days', () => {
    const res = calculateTax({ gain: 1000, holdingDays: 500 });
    expect(res.taxAmount).toBe(175.00);
    expect(res.netGain).toBe(825.00);
    expect(res.effectiveRate).toBe(0.175);
  });

  it('applies 15.0% for holding period above 720 days', () => {
    const res = calculateTax({ gain: 1000, holdingDays: 750 });
    expect(res.taxAmount).toBe(150.00);
    expect(res.netGain).toBe(850.00);
    expect(res.effectiveRate).toBe(0.15);
  });

  it('exempts tax for LCI/LCA (isExempt = true)', () => {
    const res = calculateTax({ gain: 5000, holdingDays: 60, isExempt: true });
    expect(res.taxAmount).toBe(0);
    expect(res.netGain).toBe(5000.00);
    expect(res.effectiveRate).toBe(0);
  });

  it('handles zero or negative gain with zero tax', () => {
    const resZero = calculateTax({ gain: 0, holdingDays: 100 });
    expect(resZero.taxAmount).toBe(0);

    const resNeg = calculateTax({ gain: -500, holdingDays: 100 });
    expect(resNeg.taxAmount).toBe(0);
  });

  it('supports custom rule registration in TaxationEngine', () => {
    const engine = new TaxationEngine();
    engine.registerRule({
      id: 'special_flat_10',
      name: 'Special Flat 10%',
      validFrom: '2024-01-01',
      calculate: (gain) => roundCentavos(gain * 0.10),
    });

    const res = calculateTax({ gain: 1000, holdingDays: 50, ruleId: 'special_flat_10' }, engine);
    expect(res.taxAmount).toBe(100.00);
    expect(res.effectiveRate).toBe(0.10);
  });

  it('exempts dividends for Ações and FIIs', () => {
    // dividendosIsentosRule should be exported and used via getTaxRulesForAsset, but we can test calculateTax with it
    const resAcao = calculateTax({ gain: 500, holdingDays: 30, ruleId: 'dividendos_isentos' });
    expect(resAcao.taxAmount).toBe(0);
  });

  it('applies 20% flat rate for FII capital gains', () => {
    const resFii = calculateTax({ gain: 2000, holdingDays: 400, ruleId: 'fii_ganho_capital' });
    expect(resFii.taxAmount).toBe(400.00);
    expect(resFii.effectiveRate).toBe(0.20);
  });

  it('applies 15% flat rate for Crypto capital gains as simplification', () => {
    const resCripto = calculateTax({ gain: 10000, holdingDays: 30, ruleId: 'cripto_ganho_capital' });
    expect(resCripto.taxAmount).toBe(1500.00);
    expect(resCripto.effectiveRate).toBe(0.15);
  });
});

describe('4. Allocation & Tolerance Validation', () => {
  it('accepts 33.33 + 33.33 + 33.34 = 100.00 as valid', () => {
    const res = calculateAllocation([33.33, 33.33, 33.34]);
    expect(res.valid).toBe(true);
    expect(res.totalPercent).toBe(100);
    expect(res.deviation).toBe(0);
  });

  it('rejects an invalid allocation significantly different from 100', () => {
    const res = calculateAllocation([50, 40]);
    expect(res.valid).toBe(false);
    expect(res.totalPercent).toBe(90);
    expect(res.deviation).toBe(10);

    const resOver = calculateAllocation([60, 50]);
    expect(resOver.valid).toBe(false);
    expect(resOver.totalPercent).toBe(110);
  });

  it('calculates rebalance targets and differences when current values are provided', () => {
    const slices = [
      { label: 'Renda Fixa', targetPercent: 50, currentValue: 60000 },
      { label: 'Ações', targetPercent: 50, currentValue: 40000 },
    ];
    const res = calculateAllocation(slices);
    expect(res.valid).toBe(true);
    expect(res.items?.[0].currentPercent).toBe(60);
    expect(res.items?.[0].targetValue).toBe(50000);
    expect(res.items?.[0].differenceValue).toBe(-10000); // overweight
    expect(res.items?.[1].currentPercent).toBe(40);
    expect(res.items?.[1].targetValue).toBe(50000);
    expect(res.items?.[1].differenceValue).toBe(10000); // underweight
  });

  it('handles empty slices array', () => {
    const res = calculateAllocation([]);
    expect(res.valid).toBe(false);
    expect(res.totalPercent).toBe(0);
  });
});

describe('5. Projection Engine — Comprehensive Monthly Simulation', () => {
  it('simulates 12 months with initial value, return, contribution, and dividends', () => {
    const res = calculateProjection({
      initialValue: 10000,
      annualReturnRate: 0.10,
      annualDividendYield: 0.02,
      annualInflationRate: 0.04,
      monthlyContribution: 1000,
      contributionGrowthRate: 0,
      horizonMonths: 12,
      reinvestDividends: true,
      isTaxExempt: true,
    });

    expect(res.months.length).toBe(12);
    expect(res.summary.totalContributed).toBe(22000.00); // 10k initial + 12k aportes
    expect(res.summary.finalValueNominal).toBeGreaterThan(22000.00);
    expect(res.summary.finalValueReal).toBeLessThan(res.summary.finalValueNominal);
    expect(res.summary.totalAppreciation).toBeGreaterThan(0);
    expect(res.summary.totalDividends).toBeGreaterThan(0);

    // Verify separation: net return is positive, distinct from total contributed
    expect(res.summary.nominalReturnPercent).toBeGreaterThan(0);
  });

  it('supports reinvestDividends = false (dividends paid out as cashflow)', () => {
    const resWithReinvest = calculateProjection({
      initialValue: 50000,
      annualReturnRate: 0.08,
      annualDividendYield: 0.06,
      horizonMonths: 24,
      reinvestDividends: true,
      isTaxExempt: true,
    });

    const resWithoutReinvest = calculateProjection({
      initialValue: 50000,
      annualReturnRate: 0.08,
      annualDividendYield: 0.06,
      horizonMonths: 24,
      reinvestDividends: false,
      isTaxExempt: true,
    });

    // Reinvesting dividends must result in higher final portfolio capital
    expect(resWithReinvest.summary.finalValueNominal).toBeGreaterThan(
      resWithoutReinvest.summary.finalValueNominal
    );
    expect(resWithoutReinvest.summary.totalDividends).toBeGreaterThan(0);
  });

  it('handles extreme case: 0 months horizon', () => {
    const res = calculateProjection({
      initialValue: 10000,
      annualReturnRate: 0.10,
      horizonMonths: 0,
    });
    expect(res.months.length).toBe(0);
    expect(res.summary.finalValueNominal).toBe(10000);
  });

  it('handles extreme case: zero initial value, zero contribution, zero rates', () => {
    const res = calculateProjection({
      initialValue: 0,
      annualReturnRate: 0,
      monthlyContribution: 0,
      horizonMonths: 12,
    });
    expect(res.summary.finalValueNominal).toBe(0);
    expect(res.summary.totalContributed).toBe(0);
    expect(res.summary.nominalReturnPercent).toBe(0);
  });

  it('handles long horizon: 50 years (600 months)', () => {
    const res = calculateProjection({
      initialValue: 5000,
      annualReturnRate: 0.10,
      monthlyContribution: 500,
      horizonMonths: 600,
      isTaxExempt: true,
    });
    expect(res.months.length).toBe(600);
    expect(res.summary.finalValueNominal).toBeGreaterThan(1000000); // Exponential compound growth
    expect(res.summary.totalContributed).toBe(5000 + 500 * 600); // 305.000
    expect(Number.isFinite(res.summary.finalValueNominal)).toBe(true);
  });

  it('applies specific asset type tax rules (e.g., Acao: 15% appreciation, 0% dividend)', () => {
    const resAcao = calculateProjection({
      initialValue: 100000,
      annualReturnRate: 0.12,
      annualDividendYield: 0.06,
      horizonMonths: 12,
      averageHoldingDays: 100, // < 180 days would be 22.5% for RF, but acao should be 15%
      assetType: 'acao_br',
      isTaxExempt: false,
    });

    // Check month 1
    const m1 = resAcao.months[0];
    // In month 1 appreciation is earnings - dividends
    const expectedTax = roundCentavos((100000 * calculateMonthlyRateFromAnnual(0.12)) * 0.15); // 15% swing trade
    expect(m1.taxesThisMonth).toBe(expectedTax);
  });

  it('applies specific asset type tax rules (e.g., FII: 20% appreciation, 0% dividend)', () => {
    const resFii = calculateProjection({
      initialValue: 100000,
      annualReturnRate: 0.10, // Appreciation
      annualDividendYield: 0.08, // Dividend
      horizonMonths: 1,
      averageHoldingDays: 300,
      assetType: 'fii',
      isTaxExempt: false,
    });

    const m1 = resFii.months[0];
    const appreciation = 100000 * calculateMonthlyRateFromAnnual(0.10);
    const expectedTax = roundCentavos(appreciation * 0.20); // 20% on FII gain
    expect(m1.taxesThisMonth).toBe(expectedTax);
  });

  it('applies regressive tax for CDB on both appreciation and dividends (coupons)', () => {
    const resCDB = calculateProjection({
      initialValue: 100000,
      annualReturnRate: 0.10, 
      annualDividendYield: 0.05, 
      horizonMonths: 1,
      averageHoldingDays: 100, // 22.5%
      assetType: 'cdb',
      isTaxExempt: false,
    });

    const m1 = resCDB.months[0];
    const appreciation = 100000 * calculateMonthlyRateFromAnnual(0.10);
    const dividend = calculateDividends(100000, 0.05).dividendAmount;
    const expectedTax = roundCentavos((appreciation + dividend) * 0.225); 
    expect(m1.taxesThisMonth).toBe(expectedTax);
  });
});

describe('6. Inflation Adjustment', () => {
  it('calculates purchasing power loss and real value', () => {
    // R$ 100.000 in 10 years (120 months) at 5% a.a. inflation
    const res = calculateInflationAdjustment(100000, 0.05, 120);
    expect(res.nominalValue).toBe(100000);
    // (1.05)^10 ≈ 1.6288946 -> 100.000 / 1.6288946 ≈ 61.391,33
    expect(res.realValue).toBeCloseTo(61391.33, 1);
    expect(res.purchasingPowerLoss).toBeGreaterThan(35);
  });

  it('handles 0% inflation (nominal = real)', () => {
    const res = calculateInflationAdjustment(50000, 0, 60);
    expect(res.realValue).toBe(50000);
    expect(res.purchasingPowerLoss).toBe(0);
    expect(res.inflationFactor).toBe(1.0);
  });
});

describe('7. Contributions Engine', () => {
  it('computes fixed contribution with annual step-up growth', () => {
    const rules = [
      {
        id: 'r1',
        type: 'fixo' as const,
        value: 1000,
        annualGrowthRate: 0.10, // 10% step up each year
        description: 'Aporte Mensal',
      },
    ];

    // Year 1 (month 1 to 12): R$ 1000
    const m1 = calculateContribution(rules, 1);
    expect(m1.totalContribution).toBe(1000);

    const m12 = calculateContribution(rules, 12);
    expect(m12.totalContribution).toBe(1000);

    // Year 2 (month 13 to 24): R$ 1100
    const m13 = calculateContribution(rules, 13);
    expect(m13.totalContribution).toBe(1100);

    // Year 3 (month 25): R$ 1210
    const m25 = calculateContribution(rules, 25);
    expect(m25.totalContribution).toBe(1210);
  });

  it('includes extraordinary contributions (e.g. 13º in month 11 and 12)', () => {
    const rules = [
      {
        id: 'base',
        type: 'fixo' as const,
        value: 2000,
        description: 'Base mensal',
      },
      {
        id: 'decimo_terceiro',
        type: 'extraordinario' as const,
        value: 1000,
        activeMonthsOfYear: [11, 12],
        description: '13º Salário',
      },
    ];

    const m5 = calculateContribution(rules, 5);
    expect(m5.totalContribution).toBe(2000);
    expect(m5.breakdown.length).toBe(1);

    const m11 = calculateContribution(rules, 11);
    expect(m11.totalContribution).toBe(3000);
    expect(m11.breakdown.length).toBe(2);

    const m12 = calculateContribution(rules, 12);
    expect(m12.totalContribution).toBe(3000);
  });

  it('calculates all contributions over horizon', () => {
    const rules = [{ id: '1', type: 'fixo' as const, value: 500, description: 'Fixo' }];
    const all = calculateAllContributions(rules, 6);
    expect(all.length).toBe(6);
    expect(all.every((c) => c.totalContribution === 500)).toBe(true);
  });
});

describe('8. Moving Average (MM7 & MM30) & Trend Indicator', () => {
  it('computes MM7 and MM30 and identifies positive trend', () => {
    // Ascending series of 35 days
    const series = Array.from({ length: 35 }, (_, i) => 100 + i * 2);
    const res = calculateMovingAverage(series);

    expect(res.ma7).not.toBeNull();
    expect(res.ma30).not.toBeNull();
    expect(res.ma7!).toBeGreaterThan(res.ma30!);
    expect(res.trend).toBe('positive');
    expect(res.disclaimer).toContain('tendência estatística');
  });

  it('computes MM7 and MM30 and identifies negative trend', () => {
    // Descending series of 35 days
    const series = Array.from({ length: 35 }, (_, i) => 200 - i * 2);
    const res = calculateMovingAverage(series);

    expect(res.ma7!).toBeLessThan(res.ma30!);
    expect(res.trend).toBe('negative');
  });

  it('returns neutral and nulls if fewer than 7 data points', () => {
    const res = calculateMovingAverage([10, 12, 14]);
    expect(res.ma7).toBeNull();
    expect(res.ma30).toBeNull();
    expect(res.trend).toBe('neutral');
  });

  it('returns ma7 and null for ma30 when length is between 7 and 29', () => {
    const series = Array.from({ length: 15 }, (_, i) => 50 + i);
    const res = calculateMovingAverage(series);
    expect(res.ma7).not.toBeNull();
    expect(res.ma30).toBeNull();
    expect(res.trend).toBe('neutral');
  });
});

describe('9. Linear Regression & 3-Month Projection', () => {
  it('fits linear trend on 12 months and projects next 3 months', () => {
    // Linear series: y = 1000 + 100 * x
    const series = [1000, 1100, 1200, 1300, 1400, 1500, 1600, 1700, 1800, 1900, 2000, 2100];
    const res = calculateLinearRegression(series, 3);

    expect(res.slope).toBe(100);
    expect(res.intercept).toBe(1000);
    expect(res.rSquared).toBe(1.0);
    expect(res.projections).toEqual([2200, 2300, 2400]);
  });

  it('handles noisy data and computes R-squared', () => {
    const series = [100, 105, 98, 110, 115, 112, 120, 128, 125, 135, 138, 145];
    const res = calculateLinearRegression(series, 3);

    expect(res.slope).toBeGreaterThan(0);
    expect(res.rSquared).toBeGreaterThan(0.85);
    expect(res.projections.length).toBe(3);
    expect(res.projections[0]).toBeGreaterThan(145);
  });

  it('handles series with fewer than 2 points gracefully', () => {
    const resSingle = calculateLinearRegression([500]);
    expect(resSingle.projections).toEqual([500, 500, 500]);
    expect(resSingle.rSquared).toBe(0);

    const resEmpty = calculateLinearRegression([]);
    expect(resEmpty.projections).toEqual([0, 0, 0]);
  });
});

describe('10. Financial Goal Solver', () => {
  it('calculates required monthly contribution to reach target', () => {
    // Target R$ 100.000 in 60 months (5 years) with 0 initial capital, 10% return, 4% inflation
    const res = calculateGoalContribution({
      targetValue: 100000,
      currentValue: 0,
      deadlineMonths: 60,
      currentMonthlyContribution: 1000,
      annualReturnRate: 0.10,
      annualInflationRate: 0.04,
    });

    expect(res.requiredMonthlyContribution).toBeGreaterThan(0);
    expect(res.deficit).toBeGreaterThanOrEqual(0);
    expect(res.currentProjectedValue).toBeGreaterThan(0);
  });

  it('returns required contribution = 0 if initial capital already reaches target', () => {
    // R$ 200.000 current capital, target R$ 150.000
    const res = calculateGoalContribution({
      targetValue: 150000,
      currentValue: 200000,
      deadlineMonths: 36,
      annualReturnRate: 0.08,
    });

    expect(res.requiredMonthlyContribution).toBe(0);
    expect(res.deficit).toBe(0);
    expect(res.successProbability).toBe(1.0);
  });

  it('handles extreme case of 0% return and 0% inflation', () => {
    // Target R$ 12.000 in 12 months with 0% interest -> R$ 1.000/month
    const res = calculateGoalContribution({
      targetValue: 12000,
      currentValue: 0,
      deadlineMonths: 12,
      annualReturnRate: 0,
      annualInflationRate: 0,
    });

    expect(res.requiredMonthlyContribution).toBe(1000.00);
    expect(res.deficit).toBe(12000.00);
  });
});
