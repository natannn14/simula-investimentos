import type { AssetStatistics } from '@/domain/finance/statistics';

/** Conta o que o Monte Carlo teve de supor por falta de histórico real. */
export function PremissasMonteCarlo({ ativos }: { ativos: AssetStatistics[] }) {
  const tickers = (filtro: (a: AssetStatistics) => boolean) => ativos.filter(filtro).map((a) => a.ticker).join(', ');

  const semHistorico = tickers((a) => a.usedFallback);
  const curto = tickers((a) => !a.usedFallback && a.historyLength < 12);
  const ficticio = tickers((a) => a.usesMockData);

  if (!semHistorico && !curto && !ficticio) return null;

  return (
    <div role="note" className="space-y-1 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
      {semHistorico && (
        <p>
          Sem histórico de preços para {semHistorico}. O cálculo supôs 1% ao mês (0,8% em renda fixa) e uma oscilação
          padrão para o tipo de ativo.
        </p>
      )}
      {curto && <p>Há menos de 12 meses de histórico para {curto}. O resultado é pouco confiável.</p>}
      {ficticio && <p>O histórico é fictício em {ficticio}: os preços foram sorteados e não vêm do mercado.</p>}
    </div>
  );
}
