import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';
import { SimuladorPage } from '@/pages/SimuladorPage';
import { useSimulatorStore } from '@/stores/simulatorStore';

vi.mock('@/services/database', () => ({
  db: { ativos: { toArray: async () => [] }, metas: { toArray: async () => [] }, marketData: {} },
}));
vi.mock('@/components/simulador/SimuladorGrafico', () => ({ SimuladorGrafico: () => null }));

beforeEach(() => useSimulatorStore.setState(useSimulatorStore.getInitialState(), true));
afterEach(() => {
  vi.unstubAllGlobals();
  window.history.pushState({}, '', '/');
});

describe('quando algo dá errado', () => {
  it('um endereço que não existe explica e leva ao início', async () => {
    window.history.pushState({}, '', '/nao-existe');
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar ao início' })).toHaveAttribute('href', '/');
  });

  it('um erro no cálculo de Monte Carlo aparece em vez de calcular para sempre', async () => {
    class BrokenWorker {
      onmessage = null;
      onerror: ((e: unknown) => void) | null = null;
      postMessage() {
        setTimeout(() => this.onerror?.(new Event('error')), 0);
      }
      terminate() {}
    }
    vi.stubGlobal('Worker', BrokenWorker);
    useSimulatorStore.setState({ metodo: 'monte_carlo' });

    render(<SimuladorPage />);

    expect(await screen.findByText(/Não foi possível calcular/)).toBeInTheDocument();
    expect(useSimulatorStore.getState().isSimulating).toBe(false);
  });
});
