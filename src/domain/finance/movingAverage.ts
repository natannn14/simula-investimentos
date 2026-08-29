/**
 * ============================================================
 * Moving Average & Trend Indicator (MM7 / MM30)
 * ============================================================
 *
 * Computes 7-period (MM7) and 30-period (MM30) simple moving
 * averages to identify statistical trend direction:
 *
 *   - MM7 > MM30  → 'positive' (tendência positiva)
 *   - MM7 <= MM30 → 'negative' (tendência negativa)
 *   - Insufficient data → 'neutral'
 *
 * DISCLAIMER / AVISO OBRIGATÓRIO:
 * The trend output is strictly a historical statistical tendency
 * and must NEVER be treated as a guarantee or certainty of future returns.
 * ============================================================
 */

import type { MovingAverageResult, TrendDirection } from './types';
import { roundCentavos } from './precision';

const STATISTICAL_DISCLAIMER =
  'Esta indicação reflete apenas uma tendência estatística passada baseada em médias móveis (MM7 e MM30) e não representa garantia ou certeza de rentabilidade futura.';

/**
 * Calculate 7-period and 30-period moving averages and statistical trend.
 *
 * @param series - Chronological array of numeric values (e.g. daily/weekly prices or monthly totals)
 * @returns MovingAverageResult
 */
export function calculateMovingAverage(series: number[]): MovingAverageResult {
  if (!series || series.length < 7) {
    return {
      ma7: null,
      ma30: null,
      trend: 'neutral',
      disclaimer: STATISTICAL_DISCLAIMER,
    };
  }

  // Calculate MM7 (last 7 elements)
  const last7 = series.slice(-7);
  const sum7 = last7.reduce((acc, val) => acc + val, 0);
  const ma7 = roundCentavos(sum7 / 7);

  // If less than 30 points, MM30 cannot be computed accurately
  if (series.length < 30) {
    return {
      ma7,
      ma30: null,
      trend: 'neutral',
      disclaimer: STATISTICAL_DISCLAIMER,
    };
  }

  // Calculate MM30 (last 30 elements)
  const last30 = series.slice(-30);
  const sum30 = last30.reduce((acc, val) => acc + val, 0);
  const ma30 = roundCentavos(sum30 / 30);

  // Rule: MM7 > MM30 → positive; MM7 <= MM30 → negative
  const trend: TrendDirection = ma7 > ma30 ? 'positive' : 'negative';

  return {
    ma7,
    ma30,
    trend,
    disclaimer: STATISTICAL_DISCLAIMER,
  };
}
