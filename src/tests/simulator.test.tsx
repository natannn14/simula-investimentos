import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { SimuladorResultados } from '@/components/simulador/SimuladorResultados';
import { calculateProjection } from '@/domain/finance/projection';
import { useSimulatorStore } from '@/stores/simulatorStore';

const db = vi.hoisted(() => ({ simulacoes: { add: vi.fn() } }));
vi.mock('@/services/database', () => ({ db }));

const resultado = calculateProjection({ initialValue: 1000, annualReturnRate: 0.1, monthlyContribution: 100, horizonMonths: 12 });

const monteCarlo = (ativosEmReais: number, ativosEstrangeiros = 0) => ({
  percentiles: { p5: [0, 1], p25: [0, 1], p50: [0, 1], p75: [0, 1], p95: [0, 1] },
  portfolioStats: { assetsStats: Array(ativosEmReais).fill({ ticker: 'FICT3', usedFallback: false, usesMockData: false, historyLength: 60 }), foreignCurrencyAssets: ativosEstrangeiros },
});

beforeEach(() => {
  vi.clearAllMocks();
  useSimulatorStore.setState(useSimulatorStore.getInitialState(), true);
});

describe('resultados da simulação', () => {
  it('salva a evolução mensal, usada pela planilha', async () => {
    render(<SimuladorResultados resultado={resultado} />);
    fireEvent.click(screen.getByRole('button', { name: 'Salvar Simulação' }));

    await waitFor(() => expect(db.simulacoes.add).toHaveBeenCalledTimes(1));
    const { serie } = db.simulacoes.add.mock.calls[0][0].resultados;
    expect(serie).toHaveLength(12);
    expect(serie[11]).toEqual({
      mes: 12,
      aportesAcumulados: 2200,
      valorNominal: resultado.summary.finalValueNominal,
      valorReal: resultado.summary.finalValueReal,
    });
  });

  it('declara o que fica de fora da conta e que não é recomendação', () => {
    render(<SimuladorResultados resultado={resultado} />);

    expect(screen.getByText(/não considera impostos, taxas nem dividendos/)).toBeInTheDocument();
    expect(screen.getByText(/não é recomendação de investimento/)).toBeInTheDocument();
  });

  it('avisa quando o Monte Carlo não tem carteira em reais para usar', () => {
    useSimulatorStore.setState({ metodo: 'monte_carlo', monteCarloResultados: monteCarlo(0) });
    render(<SimuladorResultados resultado={null} />);

    expect(screen.getByRole('alert')).toHaveTextContent('não há ativos em reais');
  });

  it('avisa que ativos em outras moedas ficaram de fora', () => {
    useSimulatorStore.setState({ metodo: 'monte_carlo', monteCarloResultados: monteCarlo(1, 2) });
    render(<SimuladorResultados resultado={null} />);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText(/2 ativo\(s\) em outra moeda ficaram de fora/)).toBeInTheDocument();
  });
});

describe('aporte com aumento anual no Monte Carlo', () => {
  let run: (data: object) => Promise<number>;

  beforeAll(async () => {
    let resolve: (value: number) => void;
    vi.spyOn(self, 'postMessage').mockImplementation((message: { type: string; result?: { percentiles: { p50: number[] } } }) => {
      if (message.type === 'complete') resolve(message.result!.percentiles.p50.at(-1)!);
    });
    await import('@/workers/monteCarlo.worker');
    const handler = self.onmessage as unknown as (event: { data: object }) => void;
    self.onmessage = null;
    run = (data) => new Promise((done) => {
      resolve = done;
      handler({ data });
    });
  });
  afterAll(() => vi.restoreAllMocks());

  it('aumenta o aporte uma vez por ano, como o cálculo de retorno fixo', async () => {
    const final = await run({
      initialValue: 0,
      monthlyContribution: 1000,
      contributionGrowthRate: 0.1,
      horizonMonths: 24,
      monthlyReturnMean: 0,
      monthlyVolatility: 0,
      numSimulations: 10,
    });

    // 12 x 1.000 no primeiro ano + 12 x 1.100 no segundo
    expect(final).toBeCloseTo(25200);
  });
});
