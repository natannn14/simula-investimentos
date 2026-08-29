/**
 * ============================================================
 * Finance Domain Types
 * ============================================================
 *
 * Types exclusive to the financial engine. These are decoupled
 * from the persistence layer (Dexie) and the UI (React).
 *
 * MONETARY PRECISION STRATEGY
 * -----------------------------------------------------------
 * All monetary values are stored and computed as JavaScript
 * `number` (IEEE 754 double, ~15 significant digits). This is
 * sufficient for personal-finance scenarios up to billions of
 * BRL with sub-centavo accuracy during intermediate math.
 *
 * The `roundCentavos(n)` helper (see precision.ts) is applied
 * at every OUTPUT boundary — i.e. whenever a value is returned
 * to the caller or persisted to a record. Intermediate
 * calculations keep full floating-point precision to avoid
 * cascading rounding errors across multi-year projections.
 *
 * TL;DR: full precision inside, round to 2 decimals at output.
 * ============================================================
 */

// ----- Rate Conversion -----------------------------------

/** Result of annual-to-monthly rate conversion */
export interface MonthlyRateResult {
  /** Monthly effective rate as decimal (e.g. 0.007974 for ~0.80%) */
  monthlyRate: number;
  /** Monthly effective rate as percentage (e.g. 0.7974) */
  monthlyRatePercent: number;
  /** Original annual rate echoed back for traceability */
  annualRate: number;
}

// ----- Dividends -----------------------------------------

export interface DividendResult {
  /** Annual dividend yield as decimal */
  annualYield: number;
  /** Approximated monthly dividend as decimal (DY / 12) */
  monthlyYield: number;
  /** Dividend amount credited for the period */
  dividendAmount: number;
  /** Capital value (patrimônio) used as base */
  baseValue: number;
}

// ----- Taxation ------------------------------------------

/**
 * A single versionable tax rule.
 * `calculate` is a pure function: (ganho, diasCorridos) → imposto.
 */
export interface TaxRule {
  id: string;
  name: string;
  validFrom: string;   // ISO date
  validTo?: string;     // ISO date — undefined means "current"
  calculate: (gain: number, holdingDays: number) => number;
}

export interface TaxCalculationInput {
  gain: number;
  holdingDays: number;
  isExempt?: boolean;   // LCI/LCA, etc.
  ruleId?: string;      // force a specific rule version
}

export interface TaxCalculationResult {
  grossGain: number;
  taxAmount: number;
  netGain: number;
  effectiveRate: number; // alíquota efetiva aplicada (decimal)
  ruleApplied: string;
}

// ----- Allocation ----------------------------------------

export interface AllocationSlice {
  label: string;
  targetPercent: number; // 0–100
  currentValue?: number;
}

export interface AllocationRebalanceItem {
  label: string;
  targetPercent: number;
  currentPercent: number;
  currentValue: number;
  targetValue: number;
  differenceValue: number;
  suggestedContribution: number;
}

export interface AllocationValidationResult {
  valid: boolean;
  totalPercent: number;
  deviation: number;     // Math.abs(total - 100)
  items?: AllocationRebalanceItem[];
}

// ----- Projection ----------------------------------------

export interface ProjectionInput {
  initialValue: number;
  annualReturnRate: number;       // decimal (e.g. 0.10 = 10%)
  annualDividendYield?: number;   // decimal (e.g. 0.06 = 6%)
  annualInflationRate?: number;   // decimal (e.g. 0.045 = 4.5%)
  monthlyContribution?: number;   // fixed base contribution
  contributionGrowthRate?: number;// annual % growth of contribution (decimal)
  horizonMonths: number;
  reinvestDividends?: boolean;    // default true
  monthlyFeeRate?: number;        // administration/custody monthly fee (decimal)
  averageHoldingDays?: number;    // for taxation (default > 720 days -> 15%)
  isTaxExempt?: boolean;          // if true, 0 tax
  assetType?: string;             // to determine specific tax rules
}

export interface ProjectionMonth {
  month: number;
  /** Values at end of month, after all flows */
  capitalContributed: number;     // cumulative capital deposited
  appreciation: number;           // cumulative market gains (capital gain)
  dividends: number;              // cumulative dividends generated
  interest: number;               // alias for appreciation (fixed-income interest)
  fees: number;                   // cumulative fees deducted
  taxes: number;                  // cumulative taxes deducted
  endingValue: number;            // net portfolio value (nominal)
  endingValueReal: number;        // net portfolio value (inflation-adjusted)
  contributionThisMonth: number;  // contribution deposited in this specific month
  earningsThisMonth: number;      // appreciation + dividends in this month
  taxesThisMonth: number;         // taxes paid this month
}

export interface ProjectionSummary {
  totalContributed: number;
  totalAppreciation: number;
  totalDividends: number;
  totalFees: number;
  totalTaxes: number;
  finalValueNominal: number;
  finalValueReal: number;
  nominalReturnPercent: number;
  realReturnPercent: number;
  totalEarnings: number;          // totalAppreciation + totalDividends - totalFees - totalTaxes
}

export interface ProjectionResult {
  months: ProjectionMonth[];
  summary: ProjectionSummary;
}

// ----- Inflation -----------------------------------------

export interface InflationAdjustmentResult {
  nominalValue: number;
  realValue: number;
  inflationFactor: number;
  purchasingPowerLoss: number; // percentage lost (0–100)
}

// ----- Contributions -------------------------------------

export type ContributionType = 'fixo' | 'variavel' | 'extraordinario';

export interface ContributionRule {
  id: string;
  type: ContributionType;
  value: number;
  /** Annual growth rate for the contribution itself (decimal, e.g. 0.05 for 5%) */
  annualGrowthRate?: number;
  /** Month index when this rule starts (1-based, 1 = first month). Default 1 */
  startMonth?: number;
  /** Month index when this rule ends (inclusive). undefined = no end */
  endMonth?: number;
  /** Specific active months for recurring annual/extraordinary rules (e.g. [11, 12] for 13th salary) */
  activeMonthsOfYear?: number[]; // 1 to 12
  description: string;
  /** Optional target (asset class / ticker) */
  destination?: string;
}

export interface ContributionBreakdownItem {
  ruleId: string;
  description: string;
  amount: number;
  destination?: string;
}

export interface ContributionResult {
  month: number;
  totalContribution: number;
  breakdown: ContributionBreakdownItem[];
}

// ----- Moving Average ------------------------------------

export type TrendDirection = 'positive' | 'negative' | 'neutral';

export interface MovingAverageResult {
  ma7: number | null;
  ma30: number | null;
  trend: TrendDirection;
  /** Disclaimer: statistical tendency, never a certainty */
  disclaimer: string;
}

// ----- Linear Regression ---------------------------------

export interface RegressionResult {
  slope: number;
  intercept: number;
  rSquared: number;
  /** Up to 3 months of projected values */
  projections: number[];
}

// ----- Goal Contribution ---------------------------------

export interface GoalContributionInput {
  targetValue: number;
  currentValue?: number;
  deadlineMonths: number;
  currentMonthlyContribution?: number;
  annualReturnRate: number;      // decimal
  annualInflationRate?: number;   // decimal
}

export interface GoalContributionResult {
  requiredMonthlyContribution: number;
  currentProjectedValue: number;
  deficit: number;
  /** Feasibility / success probability (0.0 to 1.0) */
  successProbability: number;
}
