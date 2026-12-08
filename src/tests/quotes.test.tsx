import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { syncAssetMarketData } from '@/services/marketDataApi';
import { CarteiraResumo } from '@/components/carteira/CarteiraResumo';

const db = vi.hoisted(() => ({
  ativos: { rows: [] as { id: number; ticker: string; moeda: string }[], update: vi.fn(), where: vi.fn() },
  marketData: { bulkDelete: vi.fn(), bulkAdd: vi.fn(), where: vi.fn() },
  transaction: vi.fn(async (...args: unknown[]) => (args.at(-1) as () => Promise<void>)()),
}));
vi.mock('@/services/database', () => ({ db }));
vi.mock('dexie-react-hooks', () => ({ useLiveQuery: () => [] }));

const resposta = (body: object, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status }));
const cotacao = (extra: object = {}) => ({
  results: [{ symbol: 'FICT3', currency: 'BRL', regularMarketPrice: 30, historicalDataPrice: [
    { date: 1_700_000_000, close: 10 },
    { date: 1_702_600_000, close: null },
    { date: 1_705_200_000, close: 12 },
  ], ...extra }],
});

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  db.ativos.rows = [{ id: 1, ticker: 'FICT3', moeda: 'BRL' }, { id: 2, ticker: 'FICT3', moeda: 'BRL' }];
  db.ativos.where.mockImplementation(() => ({ equals: () => ({ toArray: async () => db.ativos.rows }) }));
  db.marketData.where.mockImplementation(() => ({ equals: () => ({ toArray: async () => [{ id: 9, fonte: 'api' }] }) }));
});
afterEach(() => vi.unstubAllGlobals());

describe('sincronização de cotações', () => {
  it('atualiza todos os ativos do ticker e grava o histórico em uma transação', async () => {
    const buscar = resposta(cotacao());
    vi.stubGlobal('fetch', buscar);

    expect(await syncAssetMarketData('FICT3', 'tok&1')).toEqual({ ok: true });

    expect(db.ativos.update.mock.calls.map(([id, dados]) => [id, dados.precoAtual])).toEqual([[1, 30], [2, 30]]);
    expect(db.transaction).toHaveBeenCalledTimes(1);
    const gravado = db.marketData.bulkAdd.mock.calls[0][0];
    expect(gravado.map((p: { preco: number }) => p.preco)).toEqual([10, 12]);
    expect(gravado[1].variacao).toBeCloseTo(0.2);
    expect(String((buscar.mock.calls[0] as unknown[])[0])).toContain('token=tok%261');
  });

  it('codifica o ticker no endereço', async () => {
    const buscar = resposta(cotacao());
    vi.stubGlobal('fetch', buscar);

    await syncAssetMarketData('A/B?', 't');

    expect(String((buscar.mock.calls[0] as unknown[])[0])).toContain('/quote/A%2FB%3F?');
  });

  it('não grava preço de outra moeda', async () => {
    vi.stubGlobal('fetch', resposta(cotacao({ currency: 'USD' })));

    expect(await syncAssetMarketData('FICT3', 't')).toEqual({ ok: false, motivo: 'a cotação veio em outra moeda' });
    expect(db.ativos.update).not.toHaveBeenCalled();
    expect(db.marketData.bulkAdd).not.toHaveBeenCalled();
  });

  it.each([
    [401, 'token recusado pela brapi'],
    [404, 'código não encontrado na brapi'],
    [429, 'limite de consultas da brapi atingido'],
    [500, 'a brapi respondeu com erro'],
  ])('explica a resposta %i', async (status, motivo) => {
    vi.stubGlobal('fetch', resposta({}, status));

    expect(await syncAssetMarketData('FICT3', 't')).toEqual({ ok: false, motivo });
  });

  it('explica a falta de conexão', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline'); }));

    expect(await syncAssetMarketData('FICT3', 't')).toEqual({ ok: false, motivo: 'sem resposta da brapi' });
  });
});

describe('histórico fictício', () => {
  it('não é oferecido na carteira real', () => {
    render(<CarteiraResumo />);
    expect(screen.queryByRole('button', { name: /histórico fictício/ })).not.toBeInTheDocument();
  });

  it('é oferecido na demonstração', () => {
    sessionStorage.setItem('simula-demo', '1');
    render(<CarteiraResumo />);
    expect(screen.getByRole('button', { name: /histórico fictício/ })).toBeInTheDocument();
  });
});
