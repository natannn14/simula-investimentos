import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CarteiraResumo } from '@/components/carteira/CarteiraResumo';
import { AtivosTable } from '@/components/carteira/AtivosTable';
import { calculatePortfolioStatistics, selectHistory } from '@/domain/finance/statistics';
import type { Ativo, MarketData } from '@/types';

const db = vi.hoisted(() => ({
  ativos: { toArray: vi.fn() },
  marketData: { where: () => ({ equals: () => ({ toArray: async () => [] }) }) },
}));
vi.mock('@/services/database', () => ({ db }));

const live = vi.hoisted(() => ({ value: [] as unknown[] }));
vi.mock('dexie-react-hooks', () => ({ useLiveQuery: () => live.value }));

const ativo = (extra: Partial<Ativo>): Ativo => ({
  id: 1,
  ticker: 'FICT3',
  nome: 'Ação fictícia',
  tipo: 'acao_br',
  classe: 'renda_variavel',
  moeda: 'BRL',
  quantidade: 100,
  precoMedio: 20,
  precoAtual: 25,
  dataCompra: '2024-01-01',
  corretora: 'Fictícia',
  ativo: true,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  ...extra,
});

const carteiraMista = [
  ativo({}),
  ativo({ id: 2, ticker: 'USDF', moeda: 'USD', tipo: 'etf_eua', quantidade: 10, precoMedio: 80, precoAtual: 100 }),
];

const texto = (elemento: HTMLElement) => elemento.textContent!.replace(/\s/g, ' ');

beforeEach(() => {
  live.value = carteiraMista;
});

describe('carteira com mais de uma moeda', () => {
  it('mostra um total por moeda e nenhuma soma misturada', () => {
    const { container } = render(<CarteiraResumo />);

    expect(texto(container)).toContain('R$ 2.500,00');
    expect(texto(container)).toContain('US$ 1.000,00');
    expect(texto(container)).not.toContain('3.500,00');
  });

  it('calcula a participação dentro da própria moeda', () => {
    render(<AtivosTable />);

    expect(screen.getAllByText('100,00%')).toHaveLength(2);
    expect(screen.getAllByText(/US\$/).length).toBeGreaterThan(0);
  });

  it('as estatísticas do simulador usam só os ativos em reais e informam os demais', async () => {
    const stats = await calculatePortfolioStatistics(carteiraMista);

    expect(stats.assetsStats.map((a) => [a.ticker, a.weight])).toEqual([['FICT3', 1]]);
    expect(stats.foreignCurrencyAssets).toBe(1);
  });
});

describe('histórico de preços', () => {
  const ponto = (fonte: string, data: string) => ({ ticker: 'FICT3', data, preco: 1, variacao: 0, fonte, updatedAt: data }) as MarketData;

  it('não mistura dados fictícios com dados reais', () => {
    const real = ponto('api', '2025-01-01');
    expect(selectHistory([ponto('mock', '2025-02-01'), real])).toEqual([real]);
  });

  it('usa os fictícios quando não há dados reais, em ordem de data', () => {
    const [janeiro, fevereiro] = [ponto('mock', '2025-01-01'), ponto('mock', '2025-02-01')];
    expect(selectHistory([fevereiro, janeiro])).toEqual([janeiro, fevereiro]);
  });
});
