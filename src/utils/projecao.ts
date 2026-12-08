import { calculateProjection } from '@/domain/finance/projection';
import type { ProjectionMonth, ProjectionResult } from '@/domain/finance/types';
import type { SimulacaoParametrosUI } from '@/stores/simulatorStore';
import { formatCurrency } from './format';

/** Projeção de retorno fixo: a mesma conta na tela inicial e no Simulador. */
export function projetar(parametros: SimulacaoParametrosUI): ProjectionResult {
  return calculateProjection({
    initialValue: parametros.valorInicial,
    annualReturnRate: parametros.taxaRetornoAnual / 100,
    annualDividendYield: 0,
    annualInflationRate: parametros.taxaInflacao / 100,
    monthlyContribution: parametros.aporteMensal,
    contributionGrowthRate: parametros.taxaCrescimentoAporte / 100,
    horizonMonths: parametros.horizonte,
    reinvestDividends: parametros.reinvestirDividendos,
    monthlyFeeRate: 0,
    averageHoldingDays: 730,
    isTaxExempt: true,
    assetType: 'outro',
  });
}

/** O fim de cada ano (e o último mês, se o prazo não fechar um ano). */
export function porAno(months: ProjectionMonth[]) {
  return months
    .filter((m, i) => m.month % 12 === 0 || i === months.length - 1)
    .map((m) => ({
      ano: Math.ceil(m.month / 12),
      guardado: m.capitalContributed,
      rendimento: m.endingValue - m.capitalContributed,
      total: m.endingValue,
      real: m.endingValueReal,
    }));
}

/** Valor em reais sem centavos. */
export const reais = (valor: number) => formatCurrency(Math.round(valor)).replace(/,00$/, '');

export function prazoPorExtenso(meses: number) {
  if (meses % 12 !== 0) return meses === 1 ? '1 mês' : `${meses} meses`;
  return meses === 12 ? '1 ano' : `${meses / 12} anos`;
}
