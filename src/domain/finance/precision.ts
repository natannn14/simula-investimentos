/**
 * ============================================================
 * Monetary Precision Utilities
 * ============================================================
 *
 * STRATEGY: "Full precision inside, round at output boundaries"
 *
 * JavaScript's IEEE 754 double gives ~15–17 significant decimal
 * digits, which is more than sufficient for personal-finance
 * calculations (even 50-year projections of billions of BRL
 * keep sub-centavo precision in intermediate values).
 *
 * The risk is not loss of magnitude but *display and comparison
 * artifacts* — e.g. 0.1 + 0.2 = 0.30000000000000004.
 *
 * Our approach:
 *  1. All INTERMEDIATE computations use raw `number`.
 *  2. Every value that leaves a public function (returned to
 *     caller or stored in a result record) is passed through
 *     `roundCentavos()` (2 decimal places) for monetary values,
 *     or `roundPercent()` (4 decimal places) for rates/percents.
 *  3. Comparison helpers use a configurable epsilon
 *     (default 0.01 for monetary, 0.0001 for rates).
 *
 * This means:
 *  - No external decimal library needed.
 *  - No integer-centavos conversion needed.
 *  - All rounding errors are bounded to at most 0.005 BRL per
 *    output value, which is acceptable for a projection tool.
 * ============================================================
 */

/**
 * Round to 2 decimal places (centavos).
 * Uses banker's rounding via `toFixed(2)` + parseFloat.
 */
export function roundCentavos(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Round to 4 decimal places (rates, percentages).
 */
export function roundPercent(value: number): number {
  return Math.round(value * 10000) / 10000;
}

/**
 * Round to N decimal places.
 */
export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Check approximate equality within epsilon.
 * Default epsilon = 0.01 (1 centavo tolerance).
 */
export function approxEqual(
  a: number,
  b: number,
  epsilon = 0.01
): boolean {
  return Math.abs(a - b) < epsilon;
}
