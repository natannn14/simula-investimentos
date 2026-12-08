import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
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

// `terminate` do dublê não interrompe os lotes já agendados no módulo do worker.
let ultimaMensagem = 0;

beforeAll(async () => {
  vi.spyOn(self, 'postMessage').mockImplementation((message: unknown) => {
    ultimaMensagem = Date.now();
    InlineWorker.current?.onmessage?.({ data: message });
  });
  await import('@/workers/monteCarlo.worker');
  InlineWorker.handler = self.onmessage as unknown as typeof InlineWorker.handler;
  self.onmessage = null;
  vi.stubGlobal('Worker', InlineWorker);
});

// Sem esperar, um lote atrasado chamaria o postMessage real depois do fim do arquivo.
afterAll(async () => {
  await waitFor(() => expect(Date.now() - ultimaMensagem).toBeGreaterThan(500), { timeout: 20000 });
}, 30000);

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

  it('usa os valores digitados: R$ 10.000 + 120 aportes de R$ 500', async () => {
    render(<SimuladorPage />);
    await medianaFinal();

    type('valorInicial', '10000');
    type('aporteMensal', '500');

    expect(await medianaFinal()).toBeCloseTo(70000);
  }, 30000);

  it('grava números no store, inclusive no horizonte', async () => {
    render(<SimuladorPage />);

    type('horizonte', '24');

    await waitFor(() => expect(useSimulatorStore.getState().parametros.horizonte).toBe(24));
  }, 30000);

  it('com um campo apagado, mantém o último valor válido e avisa', async () => {
    render(<SimuladorPage />);

    type('aporteMensal', '');

    expect(await screen.findByText('Preencha um número')).toBeInTheDocument();
    expect(useSimulatorStore.getState().parametros.aporteMensal).toBe(1000);
  }, 30000);

  it('converte valores que ficaram salvos como texto no navegador', async () => {
    localStorage.setItem(
      useSimulatorStore.persist.getOptions().name!,
      JSON.stringify({ state: { parametros: { valorInicial: '10000', aporteMensal: '', horizonte: '120' } }, version: 0 }),
    );

    await useSimulatorStore.persist.rehydrate();

    const { parametros } = useSimulatorStore.getState();
    expect(parametros.valorInicial).toBe(10000);
    expect(parametros.horizonte).toBe(120);
    expect(parametros.aporteMensal).toBe(1000);
    expect(parametros.taxaInflacao).toBe(4.5);
  });
});
