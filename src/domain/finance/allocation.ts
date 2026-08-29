/**
 * ============================================================
 * Asset Allocation & Target Validation
 * ============================================================
 *
 * Validates portfolio target allocations and calculates rebalancing
 * metrics.
 *
 * PRECISION RULE:
 * Total percentage validation uses a tolerance of 0.01%:
 *   Math.abs(soma - 100) < 0.01
 *
 * This ensures that common three-way splits such as:
 *   33.33% + 33.33% + 33.34% = 100.00%
 * are correctly accepted as valid 100% allocations, while
 * rejecting invalid distributions (e.g. 50% + 40% = 90%).
 * ============================================================
 */

import type {
  AllocationSlice,
  AllocationValidationResult,
  AllocationRebalanceItem,
} from './types';
import { roundCentavos, roundPercent } from './precision';

/**
 * Validate asset allocation percentages and optionally compute rebalancing values.
 *
 * @param slices - Array of numbers (percentages) or AllocationSlice objects
 * @param totalPortfolioValue - Optional total portfolio capital for monetary rebalancing
 * @returns AllocationValidationResult
 */
export function calculateAllocation(
  slices: Array<number | AllocationSlice>,
  totalPortfolioValue?: number
): AllocationValidationResult {
  if (!slices || slices.length === 0) {
    return {
      valid: false,
      totalPercent: 0,
      deviation: 100,
      items: [],
    };
  }

  // Normalize slices to AllocationSlice format
  const normalizedSlices: AllocationSlice[] = slices.map((s, idx) => {
    if (typeof s === 'number') {
      return {
        label: `Item ${idx + 1}`,
        targetPercent: s,
      };
    }
    return s;
  });

  // Calculate sum of target percentages
  const rawSum = normalizedSlices.reduce((acc, slice) => acc + slice.targetPercent, 0);
  const totalPercent = roundPercent(rawSum);
  const deviation = roundPercent(Math.abs(totalPercent - 100));

  // Acceptance tolerance: Math.abs(soma - 100) < 0.01
  const valid = Math.abs(rawSum - 100) < 0.01;

  // Calculate current vs target rebalancing if current monetary values or total is provided
  const currentTotal = totalPortfolioValue ??
    normalizedSlices.reduce((acc, slice) => acc + (slice.currentValue ?? 0), 0);

  const items: AllocationRebalanceItem[] = normalizedSlices.map((slice) => {
    const val = slice.currentValue ?? 0;
    const currentPercent = currentTotal > 0 ? roundPercent((val / currentTotal) * 100) : 0;
    const targetValue = currentTotal > 0 ? roundCentavos(currentTotal * (slice.targetPercent / 100)) : 0;
    const differenceValue = roundCentavos(targetValue - val);

    return {
      label: slice.label,
      targetPercent: slice.targetPercent,
      currentPercent,
      currentValue: roundCentavos(val),
      targetValue,
      differenceValue,
      suggestedContribution: Math.max(0, differenceValue),
    };
  });

  return {
    valid,
    totalPercent,
    deviation,
    items,
  };
}
