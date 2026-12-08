import { render, screen } from '@testing-library/react';
import { useEffect, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AtivoDetalhesModal } from '@/components/carteira/AtivoDetalhesModal';
import { usePortfolioStore } from '@/stores/portfolioStore';

const db = vi.hoisted(() => ({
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

describe('detalhes do ativo', () => {
  it('carrega o ativo escolhido', async () => {
    usePortfolioStore.setState({ isDetalhesModalOpen: true, viewingAtivoId: 7 });
    render(<AtivoDetalhesModal />);

    expect(await screen.findByText('Ativo fictício 7')).toBeInTheDocument();
    expect(screen.getByText('01/01/2024')).toBeInTheDocument();
  });
});
