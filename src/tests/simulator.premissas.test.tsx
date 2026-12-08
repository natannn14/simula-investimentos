import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SimuladorForm } from '@/components/simulador/SimuladorForm';
import { SimuladorResultados } from '@/components/simulador/SimuladorResultados';
import { calculateProjection } from '@/domain/finance/projection';
import { calculatePortfolioStatistics } from '@/domain/finance/statistics';
import { useSimulatorStore } from '@/stores/simulatorStore';
import type { Ativo, MarketData } from '@/types';

const history = vi.hoisted(() => ({ rows: {} as Record<string, unknown[]> }));
vi.mock('@/services/database', () => ({
  db: {
    simulacoes: { add: vi.fn() },
    marketData: { where: () => ({ equals: (ticker: string) => ({ toArray: async () => history.rows[ticker] ?? [] }) }) },
  },
}));

const ativo = (ticker: string): Ativo => ({
  ticker, nome: ticker, tipo: 'acao_br', classe: 'renda_variavel', moeda: 'BRL',
  quantidade: 10, precoMedio: 10, precoAtual: 10, dataCompra: '2024-01-01', corretora: 'X', ativo: true,
  createdAt: '', updatedAt: '',
});
const meses = (n: number, fonte: MarketData['fonte']) =>
  Array.from({ length: n }, (_, i) => ({ data: new Date(2020, i, 1).toISOString(), variacao: 0.01, fonte }));

const resultado = calculateProjection({ initialValue: 1000, annualReturnRate: 0.1, monthlyContribution: 100, horizonMonths: 12 });

beforeEach(() => {
  history.rows = {};
  useSimulatorStore.setState(useSimulatorStore.getInitialState(), true);
});

describe('taxa de renda passiva', () => {
  // Digita um caractere por vez, acrescentando ao que o campo mostra, como no navegador.
  const digitar = (campo: HTMLInputElement, texto: string) => {
    fireEvent.change(campo, { target: { value: '' } });
    for (const letra of texto) fireEvent.change(campo, { target: { value: campo.value + letra } });
  };

  it.each([['0.8', 0.8], ['0,8', 0.8], ['1.5', 1.5], ['12', 12]])('digitar %s usa %s%%', (texto, esperado) => {
    render(<SimuladorResultados resultado={resultado} />);
    const campo = screen.getByLabelText('Taxa Mensal:') as HTMLInputElement;

    digitar(campo, texto);

    expect(useSimulatorStore.getState().taxaRendaPassiva).toBe(esperado);
    expect(campo.value.replace(',', '.')).toBe(texto.replace(',', '.'));
  });
});

describe('premissas do Monte Carlo', () => {
  const mostrar = async (...tickers: string[]) => {
    const stats = await calculatePortfolioStatistics(tickers.map(ativo));
    useSimulatorStore.setState({
      metodo: 'monte_carlo',
      monteCarloResultados: { percentiles: { p5: [0, 1], p25: [0, 1], p50: [0, 1], p75: [0, 1], p95: [0, 1] }, portfolioStats: stats },
    });
    render(<SimuladorResultados resultado={null} />);
  };

  it('avisa quais ativos não têm histórico e qual premissa foi usada', async () => {
    history.rows.CHEIO = meses(60, 'api');
    await mostrar('SEMHIST', 'CHEIO');

    const aviso = screen.getByRole('note');
    expect(aviso).toHaveTextContent('SEMHIST');
    expect(aviso).toHaveTextContent('1% ao mês');
    expect(aviso).not.toHaveTextContent('CHEIO');
  });

  it('avisa histórico curto e histórico fictício', async () => {
    history.rows.CURTO = meses(3, 'api');
    history.rows.FALSO = meses(60, 'mock');
    await mostrar('CURTO', 'FALSO');

    const aviso = screen.getByRole('note');
    expect(aviso).toHaveTextContent(/menos de 12 meses.*CURTO/);
    expect(aviso).toHaveTextContent(/fictício.*FALSO/);
  });

  it('não avisa quando há histórico real suficiente', async () => {
    history.rows.CHEIO = meses(24, 'api');
    await mostrar('CHEIO');

    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('mostra e deixa editar a inflação usada no valor real', () => {
    useSimulatorStore.setState({ metodo: 'monte_carlo' });
    render(<SimuladorForm />);

    const inflacao = screen.getByLabelText('Inflação Anual (%)');
    expect(inflacao).toBeEnabled();
    fireEvent.change(inflacao, { target: { value: '6' } });

    expect(useSimulatorStore.getState().parametros.taxaInflacao).toBe(6);
    expect(useSimulatorStore.getState().cenario).toBe('personalizado');
  });
});
