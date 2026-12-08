import type { SimulacaoParametrosUI } from '@/stores/simulatorStore';
import { projetar } from '@/utils/projecao';

type Percentil = 'p5' | 'p25' | 'p50' | 'p75' | 'p95';

/** Números do Monte Carlo usados na frase, nos detalhes e ao salvar. */
export function resumoMonteCarlo(parametros: SimulacaoParametrosUI, percentiles: Record<Percentil, number[]>) {
  const meses = percentiles.p50.length - 1;
  const emDinheiroDeHoje = (valor: number, mes: number) => valor / Math.pow(1 + parametros.taxaInflacao / 100, mes / 12);
  const final = (p: Percentil) => percentiles[p][meses];
  // Os aportes são os mesmos do retorno fixo; só o rendimento muda.
  const aportes = projetar({ ...parametros, horizonte: meses }).months;
  const totalContributed = aportes[meses - 1]?.capitalContributed ?? parametros.valorInicial;
  const percentis = { p5: final('p5'), p25: final('p25'), p50: final('p50'), p75: final('p75'), p95: final('p95') };
  const finalValueNominal = percentis.p50;
  const finalValueReal = emDinheiroDeHoje(finalValueNominal, meses);
  const rendimento = finalValueNominal - totalContributed;
  const percentual = (valor: number) => (totalContributed > 0 ? Math.round((valor / totalContributed) * 10000) / 100 : 0);

  return {
    meses,
    percentis,
    totalContributed,
    totalAppreciation: rendimento,
    totalDividends: 0,
    totalFees: 0,
    totalTaxes: 0,
    totalEarnings: rendimento,
    finalValueNominal,
    finalValueReal,
    nominalReturnPercent: percentual(rendimento),
    realReturnPercent: percentual(finalValueReal - totalContributed),
    serie: () =>
      aportes.map((m) => ({
        mes: m.month,
        aportesAcumulados: m.capitalContributed,
        valorNominal: percentiles.p50[m.month],
        valorReal: emDinheiroDeHoje(percentiles.p50[m.month], m.month),
      })),
  };
}
