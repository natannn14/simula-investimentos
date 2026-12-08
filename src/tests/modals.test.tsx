import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useEffect, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AlocacaoModal } from '@/components/carteira/AlocacaoModal';
import { AtivoDetalhesModal } from '@/components/carteira/AtivoDetalhesModal';
import { usePortfolioStore } from '@/stores/portfolioStore';

const db = vi.hoisted(() => ({
  alocacaoMeta: {
    toArray: vi.fn(async () => [
      { classe: 'renda_fixa', percentualMeta: 60 },
      { classe: 'renda_variavel', percentualMeta: 40 },
    ]),
    clear: vi.fn(),
    bulkAdd: vi.fn(),
  },
  transaction: vi.fn(async (_mode: string, _table: unknown, work: () => Promise<void>) => work()),
  ativos: { get: vi.fn(async (id: number) => ({ id, ticker: 'FICT3', nome: `Ativo fictício ${id}`, tipo: 'acao_br', classe: 'renda_variavel', moeda: 'BRL', quantidade: 1, precoMedio: 1, precoAtual: 1, dataCompra: '2024-01-01', ativo: true })) },
  marketData: { where: () => ({ equals: () => ({ toArray: async () => [] }) }) },
}));
vi.mock('@/services/database', () => ({ db }));

// O useLiveQuery do Dexie precisa de IndexedDB; aqui basta rodar a consulta.
vi.mock('dexie-react-hooks', () => ({
  useLiveQuery: (query: () => Promise<unknown>, deps: unknown[] = []) => {
    const [value, setValue] = useState<unknown>();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { void query().then(setValue); }, deps);
    return value;
  },
}));

beforeEach(() => vi.clearAllMocks());

describe('metas de alocação', () => {
  it('mostra o que está salvo e grava a alteração', async () => {
    usePortfolioStore.setState({ isAlocacaoModalOpen: true });
    render(<AlocacaoModal />);
    await waitFor(() => expect(screen.getByDisplayValue('60')).toBeInTheDocument());

    fireEvent.change(screen.getByDisplayValue('60'), { target: { value: '70' } });
    fireEvent.change(screen.getByDisplayValue('40'), { target: { value: '30' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => expect(db.alocacaoMeta.bulkAdd).toHaveBeenCalledTimes(1));
    expect(db.alocacaoMeta.bulkAdd.mock.calls[0][0]).toMatchObject([
      { classe: 'renda_variavel', percentualMeta: 30 },
      { classe: 'renda_fixa', percentualMeta: 70 },
    ]);
  });
});

describe('detalhes do ativo', () => {
  it('carrega o ativo escolhido', async () => {
    usePortfolioStore.setState({ isDetalhesModalOpen: true, viewingAtivoId: 7 });
    render(<AtivoDetalhesModal />);

    expect(await screen.findByText('Ativo fictício 7')).toBeInTheDocument();
    expect(screen.getByText('01/01/2024')).toBeInTheDocument();
  });
});
