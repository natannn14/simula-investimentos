import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AtivoForm } from '@/components/carteira/AtivoForm';
import { MetaForm } from '@/components/metas/MetaForm';
import { MetasList } from '@/components/metas/MetasList';
import { SimuladorComparacao } from '@/components/simulador/SimuladorComparacao';
import { SimuladorForm } from '@/components/simulador/SimuladorForm';
import { useGoalsStore } from '@/stores/goalsStore';
import { usePortfolioStore } from '@/stores/portfolioStore';
import { useSimulatorStore } from '@/stores/simulatorStore';

const db = vi.hoisted(() => ({
  metas: { add: vi.fn(), update: vi.fn(), toArray: vi.fn() },
  ativos: { add: vi.fn(), update: vi.fn(), get: vi.fn() },
  simulacoes: { toArray: vi.fn(), delete: vi.fn() },
}));
vi.mock('@/services/database', () => ({ db }));

const live = vi.hoisted(() => ({ value: [] as unknown[] }));
vi.mock('dexie-react-hooks', () => ({ useLiveQuery: () => live.value }));

const type = (element: Element, value: string) => fireEvent.change(element, { target: { value } });

beforeEach(() => {
  vi.clearAllMocks();
  useSimulatorStore.setState(useSimulatorStore.getInitialState(), true);
});

describe('rótulos e nomes', () => {
  it('liga cada rótulo do formulário de ativo ao seu campo', () => {
    usePortfolioStore.setState({ editingAtivoId: null });
    render(<AtivoForm />);

    for (const rotulo of ['Ticker', 'Nome', 'Tipo', 'Classe', 'Moeda', 'Quantidade', 'Preço Médio', 'Preço Atual', 'Data da Compra', 'Corretora', 'DY Anual (%)']) {
      expect(screen.getByLabelText(rotulo)).toBeInTheDocument();
    }
  });

  it('dá nome aos botões de editar e excluir meta', () => {
    live.value = [{ id: 1, nome: 'Viagem', valorAlvo: 100, valorAtual: 10, prazo: '2099-01-01' }];
    render(<MetasList />);

    expect(screen.getByRole('button', { name: 'Editar a meta Viagem' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Excluir a meta Viagem' })).toBeInTheDocument();
  });

  it('permite escolher simulações pelo teclado, com um botão', () => {
    live.value = [{ id: 7, nome: 'Plano A', parametros: { horizonte: 12, aporteMensal: 1, taxaRetornoAnual: 1, taxaInflacao: 1 }, resultados: { finalValueNominal: 1, finalValueReal: 1, totalContributed: 1, totalEarnings: 0 } }];
    render(<SimuladorComparacao />);
    const escolher = screen.getByRole('button', { name: 'Comparar Plano A' });
    expect(escolher).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(escolher);

    expect(useSimulatorStore.getState().simulacoesSelecionadas).toEqual([7]);
    expect(escolher).toHaveAttribute('aria-pressed', 'true');
  });

  it('dá nome ao seletor de método', () => {
    render(<SimuladorForm />);
    expect(screen.getByRole('combobox', { name: 'Método de Simulação' })).toBeInTheDocument();
  });
});

describe('campo apagado não vira zero', () => {
  it('na meta', async () => {
    useGoalsStore.setState({ isMetaModalOpen: true, editingMeta: undefined });
    render(<MetaForm />);
    type(screen.getByLabelText('Nome da Meta'), 'Viagem');
    type(screen.getByLabelText('Valor Alvo (R$)'), '1000');
    type(screen.getByLabelText('Premissa: Retorno (% a.a.)'), '');
    fireEvent.click(screen.getByRole('button', { name: 'Criar Meta' }));

    expect(await screen.findByText('Preencha um número')).toBeInTheDocument();
    expect(db.metas.add).not.toHaveBeenCalled();
  });

  it('no ativo, mas os campos opcionais podem ficar vazios', async () => {
    usePortfolioStore.setState({ editingAtivoId: null });
    render(<AtivoForm />);
    const field = (name: string) => document.querySelector(`[name="${name}"]`)!;
    type(field('ticker'), 'FICT3');
    type(field('nome'), 'Fictício');
    type(field('corretora'), 'X');
    type(field('quantidade'), '');
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar Ativo' }));

    expect(await screen.findByText('Preencha um número')).toBeInTheDocument();
    expect(db.ativos.add).not.toHaveBeenCalled();

    type(field('quantidade'), '2');
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar Ativo' }));

    await waitFor(() => expect(db.ativos.add).toHaveBeenCalledTimes(1));
    expect(db.ativos.add.mock.calls[0][0]).toMatchObject({ quantidade: 2 });
    expect(db.ativos.add.mock.calls[0][0].dyAnual).toBeUndefined();
  });
});
