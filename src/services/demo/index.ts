/**
 * Modo demonstração: a carteira fictícia vive em um banco separado, escolhido
 * por uma marca na aba atual. O banco com os dados do usuário não é tocado.
 */
import Dexie from 'dexie';
import { addMonths } from '@/domain/goals';
import { todayISO } from '@/utils/format';

export const REAL_DB_NAME = 'InvestimentosDB';
export const DEMO_DB_NAME = 'InvestimentosDB-demo';
export const SIMULATOR_KEY = 'simula-investimentos-simulator-store';
export const DEMO_SIMULATOR_KEY = `${SIMULATOR_KEY}-demo`;
const FLAG = 'simula-demo';

export const isDemo = () => sessionStorage.getItem(FLAG) === '1';

export const databaseName = () => (isDemo() ? DEMO_DB_NAME : REAL_DB_NAME);

// O banco é escolhido quando o app carrega, por isso a troca recarrega a página.
const reload = () => window.location.assign('/');

export async function startDemo(go: () => void = reload) {
  await Dexie.delete(DEMO_DB_NAME); // começa sempre do mesmo ponto
  localStorage.removeItem(DEMO_SIMULATOR_KEY);
  sessionStorage.setItem(FLAG, '1');
  go();
}

export async function exitDemo(go: () => void = reload) {
  sessionStorage.removeItem(FLAG);
  await Dexie.delete(DEMO_DB_NAME);
  localStorage.removeItem(DEMO_SIMULATOR_KEY);
  go();
}

type Table = (name: string) => { bulkAdd: (rows: object[]) => unknown };

/** Preenche o banco de demonstração recém-criado. */
export function seedDemo(table: Table, now = new Date()) {
  const createdAt = now.toISOString();
  const carimbo = { createdAt, updatedAt: createdAt };
  const compra = todayISO(addMonths(now, -18));
  const comum = { corretora: 'Corretora fictícia', dataCompra: compra, ativo: true, ...carimbo };

  const ativos = [
    { ticker: 'FICT3', nome: 'Ação fictícia', tipo: 'acao_br', classe: 'renda_variavel', moeda: 'BRL', quantidade: 200, precoMedio: 24.5, precoAtual: 28.9 },
    { ticker: 'ALFA11', nome: 'Fundo imobiliário fictício', tipo: 'fii', classe: 'renda_variavel', moeda: 'BRL', quantidade: 60, precoMedio: 98, precoAtual: 101.4 },
    { ticker: 'CDB-DEMO', nome: 'CDB fictício', tipo: 'renda_fixa_pos', classe: 'renda_fixa', moeda: 'BRL', quantidade: 1, precoMedio: 12000, precoAtual: 13460 },
    { ticker: 'USDX', nome: 'ETF fictício em dólar', tipo: 'etf_eua', classe: 'renda_variavel', moeda: 'USD', quantidade: 15, precoMedio: 80, precoAtual: 86.2 },
  ].map((ativo) => ({ ...ativo, ...comum }));
  table('ativos').bulkAdd(ativos);

  // Histórico fictício determinístico: oscila e termina no preço atual.
  table('marketData').bulkAdd(
    ativos.flatMap((ativo) => {
      const precos = Array.from({ length: 37 }, (_, i) =>
        Number((ativo.precoAtual * (0.8 + (0.2 * i) / 36 + (i < 36 ? 0.03 * Math.sin(i * 1.7) : 0))).toFixed(2)),
      );
      return precos.map((preco, i) => ({
        ticker: ativo.ticker,
        data: addMonths(now, i - 36).toISOString(),
        preco,
        variacao: i === 0 ? 0 : preco / precos[i - 1] - 1,
        fonte: 'mock',
        updatedAt: createdAt,
      }));
    }),
  );

  const meta = { status: 'ativa', cor: '#3b82f6', taxaRetornoAnual: 10, taxaInflacaoAnual: 4.5, ...carimbo };
  table('metas').bulkAdd([
    { ...meta, nome: 'Reserva de emergência', valorAlvo: 30000, valorAtual: 13460, prazo: addMonths(now, 24).toISOString(), prioridade: 1 },
    { ...meta, nome: 'Entrada de um imóvel', valorAlvo: 90000, valorAtual: 11800, prazo: addMonths(now, 72).toISOString(), prioridade: 2 },
  ]);

  table('alocacaoMeta').bulkAdd(
    [
      { classe: 'renda_fixa', percentualMeta: 50 },
      { classe: 'renda_variavel', percentualMeta: 50 },
    ].map((alvo, i) => ({ ...alvo, percentualAtual: 0, tolerancia: 5, prioridade: i + 1, ...carimbo })),
  );
}
