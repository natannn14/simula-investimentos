import { render, fireEvent, waitFor } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { SimuladorPage } from '@/pages/SimuladorPage';
import { useSimulatorStore } from '@/stores/simulatorStore';

// Caminho real: campos do formulário -> store -> página -> worker -> resultado.
// Só o que o jsdom não tem é substituído (IndexedDB, Worker, desenho do gráfico).
// A carteira fica vazia, então não há retorno nem risco: o patrimônio final é
// exatamente o valor inicial somado a todos os aportes.
vi.mock('@/services/database', () => ({ db: { ativos: { toArray: async () => [] } } }));
vi.mock('@/components/simulador/SimuladorGrafico', () => ({ SimuladorGrafico: () => null }));

class InlineWorker {
  static current: InlineWorker | null = null;
  static handler: (event: { data: unknown }) => void;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  postMessage(data: unknown) {
    InlineWorker.current = this;
    InlineWorker.handler({ data: structuredClone(data) });
  }
  terminate() {
    this.onmessage = null;
  }
}

beforeAll(async () => {
  vi.spyOn(self, 'postMessage').mockImplementation((message: unknown) => {
    InlineWorker.current?.onmessage?.({ data: message });
  });
  await import('@/workers/monteCarlo.worker');
  InlineWorker.handler = self.onmessage as unknown as typeof InlineWorker.handler;
  self.onmessage = null;
  vi.stubGlobal('Worker', InlineWorker);
});

beforeEach(() => {
  useSimulatorStore.setState(useSimulatorStore.getInitialState(), true);
  useSimulatorStore.setState({ metodo: 'monte_carlo' });
});

async function medianaFinal() {
  await waitFor(
    () => {
      const { isSimulating, monteCarloResultados } = useSimulatorStore.getState();
      expect(isSimulating).toBe(false);
      expect(monteCarloResultados).not.toBeNull();
    },
    { timeout: 20000 },
  );
  return Number(useSimulatorStore.getState().monteCarloResultados.percentiles.p50.at(-1));
}

const type = (id: string, value: string) =>
  fireEvent.change(document.getElementById(id)!, { target: { value } });

describe('Monte Carlo pelo formulário', () => {
  it('com os valores padrão, soma os 120 aportes de R$ 1.000', async () => {
    render(<SimuladorPage />);

    expect(await medianaFinal()).toBeCloseTo(120000);
  }, 30000);

  // BUG CONHECIDO. Troque `it.fails` por `it`, veja o teste falhar e corrija.
  it.fails('usa os valores digitados: R$ 10.000 + 120 aportes de R$ 500', async () => {
    render(<SimuladorPage />);
    await medianaFinal();

    type('valorInicial', '10000');
    type('aporteMensal', '500');

    expect(await medianaFinal()).toBeCloseTo(70000);
  }, 30000);
});
