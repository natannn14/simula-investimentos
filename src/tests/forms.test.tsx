import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MetaForm } from '@/components/metas/MetaForm';
import { AtivoForm } from '@/components/carteira/AtivoForm';
import { useGoalsStore } from '@/stores/goalsStore';
import { usePortfolioStore } from '@/stores/portfolioStore';

// jsdom não tem IndexedDB: o banco é substituído e conferimos o que seria gravado.
const db = vi.hoisted(() => ({
  metas: { add: vi.fn(), update: vi.fn() },
  ativos: { add: vi.fn(), update: vi.fn(), get: vi.fn() },
}));
vi.mock('@/services/database', () => ({ db }));

const type = (element: Element, value: string) =>
  fireEvent.change(element, { target: { value } });

beforeEach(() => vi.clearAllMocks());

describe('MetaForm', () => {
  beforeEach(() => useGoalsStore.setState({ isMetaModalOpen: true, editingMeta: undefined }));

  it('grava os valores digitados como números', async () => {
    render(<MetaForm />);
    type(screen.getByLabelText('Nome da Meta'), 'Viagem fictícia');
    type(screen.getByLabelText('Valor Alvo (R$)'), '10000');
    type(screen.getByLabelText('Capital Atual (R$)'), '2500.50');
    fireEvent.click(screen.getByRole('button', { name: 'Criar Meta' }));

    await waitFor(() => expect(db.metas.add).toHaveBeenCalledTimes(1));
    expect(db.metas.add.mock.calls[0][0]).toMatchObject({
      nome: 'Viagem fictícia',
      valorAlvo: 10000,
      valorAtual: 2500.5,
      taxaRetornoAnual: 10,
      taxaInflacaoAnual: 4.5,
    });
  });

  it('recusa valores inválidos com as mensagens do formulário', async () => {
    render(<MetaForm />);
    type(screen.getByLabelText('Capital Atual (R$)'), '-1');
    type(screen.getByLabelText('Prazo (Meses)'), '0');
    fireEvent.click(screen.getByRole('button', { name: 'Criar Meta' }));

    expect(await screen.findByText('Nome é obrigatório')).toBeInTheDocument();
    expect(screen.getByText('Valor alvo deve ser maior que 0')).toBeInTheDocument();
    expect(screen.getByText('Valor atual não pode ser negativo')).toBeInTheDocument();
    expect(screen.getByText('Mínimo de 1 mês')).toBeInTheDocument();
    expect(db.metas.add).not.toHaveBeenCalled();
  });
});

describe('AtivoForm', () => {
  const field = (name: string) => document.querySelector(`[name="${name}"]`)!;

  beforeEach(() => usePortfolioStore.setState({ editingAtivoId: null }));

  it('recusa o envio vazio com as mensagens do formulário', async () => {
    render(<AtivoForm />);
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar Ativo' }));

    expect(await screen.findByText('Ticker obrigatório')).toBeInTheDocument();
    expect(screen.getByText('Nome obrigatório')).toBeInTheDocument();
    expect(screen.getByText('Corretora obrigatória')).toBeInTheDocument();
    expect(db.ativos.add).not.toHaveBeenCalled();
  });

  it('grava um ativo novo com quantidades e preços numéricos', async () => {
    render(<AtivoForm />);
    type(field('ticker'), 'FICT3');
    type(field('nome'), 'Ação fictícia');
    type(field('corretora'), 'Corretora fictícia');
    type(field('quantidade'), '10');
    type(field('precoMedio'), '20.50');
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar Ativo' }));

    await waitFor(() => expect(db.ativos.add).toHaveBeenCalledTimes(1));
    expect(db.ativos.add.mock.calls[0][0]).toMatchObject({
      ticker: 'FICT3',
      tipo: 'acao_br',
      moeda: 'BRL',
      quantidade: 10,
      precoMedio: 20.5,
      precoAtual: 20.5,
      ativo: true,
    });
  });

  it('salva a edição de um ativo sem os campos opcionais', async () => {
    db.ativos.get.mockResolvedValue({
      id: 7,
      ticker: 'RF-FICT',
      nome: 'CDB fictício',
      tipo: 'renda_fixa_pos',
      classe: 'renda_fixa',
      moeda: 'BRL',
      quantidade: 1,
      precoMedio: 1000,
      precoAtual: 1100,
      dataCompra: '2024-01-01',
      corretora: 'Corretora fictícia',
      ativo: true,
    });
    usePortfolioStore.setState({ editingAtivoId: 7 });
    render(<AtivoForm />);
    await waitFor(() => expect(field('ticker')).toHaveValue('RF-FICT'));
    fireEvent.click(screen.getByRole('button', { name: 'Salvar Alterações' }));

    await waitFor(() => expect(db.ativos.update).toHaveBeenCalledTimes(1));
    expect(db.ativos.update.mock.calls[0]).toMatchObject([7, { precoAtual: 1100, dataCompra: '2024-01-01' }]);
  });
});
