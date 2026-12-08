import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEMO_DB_NAME, REAL_DB_NAME, databaseName, exitDemo, isDemo, seedDemo, startDemo } from '@/services/demo';
import { DashboardPage } from '@/pages/DashboardPage';

const db = vi.hoisted(() => ({ ativos: { toArray: vi.fn(), filter: vi.fn() }, metas: { toArray: vi.fn() } }));
vi.mock('@/services/database', () => ({ db }));

const live = vi.hoisted(() => ({ ativos: [] as unknown[], metas: [] as unknown[] }));
vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: (query: () => unknown) => (String(query).includes('metas') ? live.metas : live.ativos),
}));
vi.mock('@/components/carteira/CarteiraGrafico', () => ({ CarteiraGrafico: () => null }));

beforeEach(() => {
  sessionStorage.clear();
  live.ativos = [];
  live.metas = [];
});
afterEach(() => vi.restoreAllMocks());

describe('modo demonstração', () => {
  it('usa um banco separado do banco real', async () => {
    const apagar = vi.spyOn(Dexie, 'delete').mockResolvedValue();
    const recarregar = vi.fn();
    expect(databaseName()).toBe('InvestimentosDB');

    await startDemo(recarregar);
    expect(isDemo()).toBe(true);
    expect(databaseName()).toBe(DEMO_DB_NAME);

    await exitDemo(recarregar);
    expect(databaseName()).toBe(REAL_DB_NAME);
    expect(recarregar).toHaveBeenCalledTimes(2);
    // Entrar e sair só podem apagar o banco da demonstração.
    expect(apagar.mock.calls.map(([nome]) => nome)).toEqual([DEMO_DB_NAME, DEMO_DB_NAME]);
  });

  it('preenche a carteira fictícia com números', () => {
    const gravado: Record<string, Record<string, unknown>[]> = {};
    seedDemo((tabela) => ({ bulkAdd: (linhas: object[]) => (gravado[tabela] = linhas as Record<string, unknown>[]) }));

    expect(gravado.ativos.length).toBeGreaterThanOrEqual(3);
    for (const ativo of gravado.ativos) {
      expect(String(ativo.nome)).toContain('fictíci');
      for (const campo of ['quantidade', 'precoMedio', 'precoAtual']) expect(typeof ativo[campo]).toBe('number');
    }
    for (const meta of gravado.metas) expect(typeof meta.valorAlvo).toBe('number');
    expect(gravado.alocacaoMeta.reduce((soma, a) => soma + Number(a.percentualMeta), 0)).toBe(100);
    expect(gravado.marketData.every((ponto) => ponto.fonte === 'mock')).toBe(true);
  });
});

describe('parâmetros do simulador na demonstração', () => {
  const carregarStore = async () => {
    vi.resetModules();
    return (await import('@/stores/simulatorStore')).useSimulatorStore;
  };

  it('o que é editado na demonstração não altera os parâmetros reais', async () => {
    vi.spyOn(Dexie, 'delete').mockResolvedValue();
    localStorage.clear();
    (await carregarStore()).getState().setParametros({ aporteMensal: 300 });

    await startDemo(() => {});
    (await carregarStore()).getState().setParametros({ aporteMensal: 9999 });
    await exitDemo(() => {});

    expect((await carregarStore()).getState().parametros.aporteMensal).toBe(300);
  });
});

describe('tela inicial', () => {
  const abrir = () => render(<MemoryRouter><DashboardPage /></MemoryRouter>);

  it('com a carteira vazia apresenta o app, a demonstração e o aviso', async () => {
    const apagar = vi.spyOn(Dexie, 'delete').mockResolvedValue();
    abrir();

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('quanto o que você guarda por mês pode virar');
    expect(screen.getByRole('link', { name: 'Ver código' })).toHaveAttribute('href', 'https://github.com/natannn14/simula-investimentos');
    expect(screen.getByText(/não é recomendação de investimento/)).toBeInTheDocument();
    expect(screen.queryByText(/será implementado/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Ver demonstração' }));
    await waitFor(() => expect(apagar).toHaveBeenCalledWith(DEMO_DB_NAME));
  });

  it('com ativos mostra os totais reais por moeda', () => {
    live.ativos = [
      { moeda: 'BRL', ativo: true, quantidade: 100, precoMedio: 20, precoAtual: 25 },
      { moeda: 'USD', ativo: true, quantidade: 10, precoMedio: 80, precoAtual: 100 },
    ];
    live.metas = [{ status: 'ativa' }];
    const { container } = abrir();
    const texto = container.textContent!.replace(/\s/g, ' ');

    expect(texto).toContain('R$ 2.500,00');
    expect(texto).toContain('US$ 1.000,00');
    expect(screen.getByRole('link', { name: 'Simular o futuro' })).toBeInTheDocument();
  });
});
