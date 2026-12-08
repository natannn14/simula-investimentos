import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addMonths, monthsUntil } from '@/domain/goals';
import { MetasList } from '@/components/metas/MetasList';
import { MetaForm } from '@/components/metas/MetaForm';
import { useGoalsStore } from '@/stores/goalsStore';
import type { Meta } from '@/types';

const db = vi.hoisted(() => ({ metas: { add: vi.fn(), update: vi.fn(), toArray: vi.fn() } }));
vi.mock('@/services/database', () => ({ db }));

const live = vi.hoisted(() => ({ value: [] as unknown[] }));
vi.mock('dexie-react-hooks', () => ({ useLiveQuery: () => live.value }));

const hoje = new Date(2026, 0, 31, 12);
const meta = (extra: Partial<Meta> = {}): Meta => ({
  id: 1,
  nome: 'Meta fictícia',
  valorAlvo: 10000,
  valorAtual: 5000,
  prazo: new Date(2036, 0, 31, 12).toISOString(),
  prioridade: 1,
  status: 'ativa',
  cor: '#3b82f6',
  taxaRetornoAnual: 10,
  taxaInflacaoAnual: 4.5,
  createdAt: hoje.toISOString(),
  updatedAt: hoje.toISOString(),
  ...extra,
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(hoje);
});
afterEach(() => vi.useRealTimers());

describe('prazo em meses de calendário', () => {
  it('somar meses não pula para o mês seguinte', () => {
    expect(addMonths(new Date(2026, 0, 31), 1)).toEqual(new Date(2026, 1, 28));
  });

  it.each([1, 12, 120, 600])('um prazo de %i meses continua sendo o mesmo ao reler', (meses) => {
    expect(monthsUntil(addMonths(hoje, meses), hoje)).toBe(meses);
  });

  it('prazo vencido não vira prazo futuro', () => {
    expect(monthsUntil(new Date(2025, 0, 1), hoje)).toBe(0);
  });
});

describe('lista de metas', () => {
  it('mostra o progresso e o prazo corretos', () => {
    live.value = [meta()];
    render(<MetasList />);

    expect(screen.getByText('50,00%')).toBeInTheDocument();
    expect(screen.getByText(/Prazo: 120 meses/)).toBeInTheDocument();
  });

  it('avisa quando o prazo venceu', () => {
    live.value = [meta({ prazo: new Date(2025, 0, 1).toISOString() })];
    render(<MetasList />);

    expect(screen.getByText('Prazo vencido')).toBeInTheDocument();
  });
});

describe('edição de meta', () => {
  it('salvar sem mudar o prazo mantém a mesma data', async () => {
    const original = meta({ prazo: new Date(2036, 0, 15, 12).toISOString() });
    useGoalsStore.setState({ isMetaModalOpen: true, editingMeta: original });
    render(<MetaForm />);
    fireEvent.click(screen.getByRole('button', { name: 'Salvar Alterações' }));

    await waitFor(() => expect(db.metas.update).toHaveBeenCalledTimes(1));
    expect(db.metas.update.mock.calls[0][1].prazo).toBe(original.prazo);
  });
});
