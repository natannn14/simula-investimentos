/**
 * ============================================================
 * Finance Domain — Public API
 * ============================================================
 *
 * Pure TypeScript financial engine for personal investments.
 * Zero UI, React, or persistence dependencies.
 *
 * EXPORTED FUNCTIONS (All 10 Core Functions):
 *   1. calculateMonthlyRateFromAnnual, calculateAnnualRateFromMonthly
 *   2. calculateDividends
 *   3. calculateTax, TaxationEngine
 *   4. calculateAllocation
 *   5. calculateProjection
 *   6. calculateInflationAdjustment
 *   7. calculateContribution, calculateAllContributions
 *   8. calculateMovingAverage
 *   9. calculateLinearRegression
 *  10. calculateGoalContribution
 * ============================================================
 */

// 1. Rate conversion
export {
  calculateMonthlyRateFromAnnual,
  calculateMonthlyRateDetails,
  calculateAnnualRateFromMonthly,
} from './rates';

// 2. Dividends
export { calculateDividends } from './dividends';

// 3. Taxation
export {
  calculateTax,
  TaxationEngine,
  rendaFixaRegressivaRule,
  lciLcaIsentoRule,
  acoesSwingTradeRule,
  fiiGanhoCapitalRule,
} from './taxation';

// 4. Allocation
export { calculateAllocation } from './allocation';

// 5. Projection
export { calculateProjection } from './projection';

// 6. Inflation
export { calculateInflationAdjustment } from './inflation';

// 7. Contributions
export {
  calculateContribution,
  calculateAllContributions,
} from './contributions';

// 8. Moving average
export { calculateMovingAverage } from './movingAverage';

// 9. Linear regression
export { calculateLinearRegression } from './linearRegression';

// 10. Goals
export { calculateGoalContribution } from './goals';

// Precision utilities
export {
  roundCentavos,
  roundPercent,
  roundTo,
  approxEqual,
} from './precision';

// Domain Types
export type * from './types';
