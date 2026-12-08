import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Apresentacao } from '@/components/dashboard/Apresentacao';
import { AtivosTable } from '@/components/carteira/AtivosTable';
import { MainLayout } from '@/components/layout/MainLayout';
import { RespostaSimulacao } from '@/components/simulador/RespostaSimulacao';
import { SimuladorResultados } from '@/components/simulador/SimuladorResultados';
import { usePortfolioStore } from '@/stores/portfolioStore';
import { useSimulatorStore } from '@/stores/simulatorStore';
import { projetar } from '@/utils/projecao';

const db = vi.hoisted(() => ({ simulacoes: { add: vi.fn() }, ativos: { toArray: vi.fn() } }));
vi.mock('@/services/database', () => ({ db }));
vi.mock('dexie-react-hooks', () => ({ useLiveQuery: () => [] }));

const texto = (el: Element) => el.textContent!.replace(/\s/g, ' ');
const digitar = (rotulo: string, value: string) => fireEvent.change(screen.getByLabelText(rotulo), { target: { value } });

function Destino() {
  return <RespostaSimulacao resultado={projetar(useSimulatorStore((s) => s.parametros))} />;
}

beforeEach(() => {
  vi.clearAllMocks();
  useSimulatorStore.setState(useSimulatorStore.getInitialState(), true);
});

describe('calculadora da tela inicial', () => {
  const abrir = () =>
    render(
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<Apresentacao />} />
          <Route path="/simulador" element={<Destino />} />
        </Routes>
      </MemoryRouter>,
    );

  it('recalcula a frase e um quadrado por mês', () => {
    const { container } = abrir();
    expect(texto(container)).toContain('você junta R$ 60.000 e pode chegar a R$ 99.932.');
    expect(container.querySelectorAll('[data-mes]')).toHaveLength(120);

    digitar('Quanto você guarda por mês, em reais', '1000');
    digitar('Por quantos anos', '2');

    expect(texto(container)).toContain('você junta R$ 24.000');
    expect(container.querySelectorAll('[data-mes]')).toHaveLength(24);
  });

  it('pede valores válidos em vez de calcular com campo vazio', () => {
    const { container } = abrir();
    digitar('Por quantos anos', '');

    expect(screen.getByText(/de 1 a 50 anos/)).toBeInTheDocument();
    expect(container.querySelectorAll('[data-mes]')).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Usar meus números' })).toBeDisabled();
  });

  it('leva os números ao Simulador, que chega ao mesmo total', () => {
    const { container } = abrir();
    useSimulatorStore.setState({ metodo: 'monte_carlo' });
    digitar('Quanto você guarda por mês, em reais', '750');
    digitar('Por quantos anos', '7');
    const total = texto(container).match(/pode chegar a (R\$ [\d.]*\d)/)![1];

    fireEvent.click(screen.getByRole('button', { name: 'Usar meus números' }));

    expect(useSimulatorStore.getState().metodo).toBe('deterministico');
    expect(useSimulatorStore.getState().parametros).toMatchObject({ aporteMensal: 750, horizonte: 84, valorInicial: 0 });
    expect(texto(container)).toContain(`Em 7 anos você pode ter ${total}`);
  });
});

describe('moldura do app', () => {
  it('tem navegação no topo e o código no rodapé', () => {
    render(<MemoryRouter><MainLayout /></MemoryRouter>);

    const nav = screen.getByRole('navigation', { name: 'Principal' });
    expect(within(nav).getByRole('link', { name: 'Simulador' })).toHaveAttribute('href', '/simulador');
    expect(within(screen.getByRole('contentinfo')).getByRole('link', { name: 'Ver código' }))
      .toHaveAttribute('href', 'https://github.com/natannn14/simula-investimentos');
    const menu = screen.getByRole('button', { name: 'Menu' });
    fireEvent.click(menu);
    expect(menu).toHaveAttribute('aria-expanded', 'true');
  });
});

describe('ações que faltavam', () => {
  it('a carteira vazia oferece o cadastro do primeiro ativo', () => {
    render(<AtivosTable />);
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar o primeiro ativo' }));

    expect(usePortfolioStore.getState().isAtivoModalOpen).toBe(true);
  });

  it('salva uma simulação de Monte Carlo com a mediana e os percentis', async () => {
    const serie = (final: number) => [0, ...Array(11).fill(1), final];
    useSimulatorStore.setState({
      metodo: 'monte_carlo',
      monteCarloResultados: {
        percentiles: { p5: serie(900), p25: serie(1000), p50: serie(1500), p75: serie(1800), p95: serie(2000) },
        portfolioStats: { assetsStats: [{ ticker: 'FICT3', usedFallback: false, usesMockData: false, historyLength: 60 }], foreignCurrencyAssets: 0 },
      },
    });
    useSimulatorStore.getState().setParametros({ horizonte: 12, aporteMensal: 100 });
    render(<SimuladorResultados resultado={null} />);

    fireEvent.click(screen.getByRole('button', { name: 'Salvar Simulação' }));

    await waitFor(() => expect(db.simulacoes.add).toHaveBeenCalledTimes(1));
    const salvo = db.simulacoes.add.mock.calls[0][0];
    expect(salvo.tipo).toBe('monte_carlo');
    expect(salvo.resultados).toMatchObject({
      finalValueNominal: 1500,
      totalContributed: 1200,
      totalEarnings: 300,
      totalAppreciation: 300,
      percentis: { p5: 900, p25: 1000, p50: 1500, p75: 1800, p95: 2000 },
    });
    expect(salvo.resultados.finalValueReal).toBeCloseTo(1500 / 1.045, 2);
    expect(salvo.resultados.serie).toHaveLength(12);
    expect(salvo.resultados.serie[11]).toMatchObject({ mes: 12, aportesAcumulados: 1200, valorNominal: 1500 });
  });
});
