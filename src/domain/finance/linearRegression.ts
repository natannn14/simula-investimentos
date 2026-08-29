/**
 * ============================================================
 * Linear Regression Trend & 3-Month Projection
 * ============================================================
 *
 * Uses Ordinary Least Squares (OLS) over up to the last 12
 * historical monthly observations to compute the trend line:
 *
 *       y = slope * x + intercept
 *
 * and projects the next 3 future months (t+1, t+2, t+3).
 *
 * Also computes the R² (coefficient of determination) to
 * measure goodness of fit (0.0 to 1.0).
 * ============================================================
 */

import type { RegressionResult } from './types';
import { roundCentavos, roundPercent, roundTo } from './precision';

/**
 * Calculate linear regression on up to 12 months of historical data
 * and project the next 3 months ahead.
 *
 * @param series - Array of historical numbers (monthly values)
 * @param forecastPeriods - Number of future periods to project (default 3)
 * @returns RegressionResult with slope, intercept, R², and projected values
 */
export function calculateLinearRegression(
  series: number[],
  forecastPeriods = 3
): RegressionResult {
  if (!series || series.length < 2) {
    const singleVal = series && series.length === 1 ? series[0] : 0;
    return {
      slope: 0,
      intercept: roundCentavos(singleVal),
      rSquared: 0,
      projections: Array(forecastPeriods).fill(roundCentavos(singleVal)),
    };
  }

  // Use up to the last 12 observations
  const observations = series.slice(-12);
  const n = observations.length;

  // X values are 0, 1, ..., n-1
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;

  for (let i = 0; i < n; i++) {
    const x = i;
    const y = observations[i];
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumX2 += x * x;
  }

  const meanX = sumX / n;
  const meanY = sumY / n;

  // Slope and intercept
  const denominator = sumX2 - (sumX * sumX) / n;
  let slope = 0;
  let intercept = meanY;

  if (denominator !== 0) {
    slope = (sumXY - (sumX * sumY) / n) / denominator;
    intercept = meanY - slope * meanX;
  }

  // Calculate R-squared (R²)
  let ssTotal = 0;
  let ssResidual = 0;

  for (let i = 0; i < n; i++) {
    const x = i;
    const y = observations[i];
    const yPred = slope * x + intercept;
    ssTotal += Math.pow(y - meanY, 2);
    ssResidual += Math.pow(y - yPred, 2);
  }

  const rSquared = ssTotal === 0 ? 1.0 : Math.max(0, Math.min(1.0, 1 - ssResidual / ssTotal));

  // Project future periods (x = n, n+1, n+2, ...)
  const projections: number[] = [];
  for (let step = 0; step < forecastPeriods; step++) {
    const futureX = n + step;
    const projectedVal = slope * futureX + intercept;
    projections.push(roundCentavos(Math.max(0, projectedVal)));
  }

  return {
    slope: roundTo(slope, 4),
    intercept: roundCentavos(intercept),
    rSquared: roundPercent(rSquared),
    projections,
  };
}
