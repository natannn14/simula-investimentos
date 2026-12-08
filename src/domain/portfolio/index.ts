import type { Ativo } from '@/types';

export type Moeda = Ativo['moeda'];

export interface TotalPorMoeda {
  moeda: Moeda;
  investido: number;
  atual: number;
}

const MOEDAS: Moeda[] = ['BRL', 'USD', 'EUR'];

/** Soma a carteira separadamente por moeda: o app não tem câmbio para converter. */
export function totalsByCurrency(
  ativos: Pick<Ativo, 'moeda' | 'quantidade' | 'precoMedio' | 'precoAtual'>[],
): TotalPorMoeda[] {
  return MOEDAS.flatMap((moeda) => {
    const daMoeda = ativos.filter((ativo) => ativo.moeda === moeda);
    if (daMoeda.length === 0) return [];
    return {
      moeda,
      investido: daMoeda.reduce((total, a) => total + a.quantidade * a.precoMedio, 0),
      atual: daMoeda.reduce((total, a) => total + a.quantidade * a.precoAtual, 0),
    };
  });
}
