import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatCurrency, formatDate, todayISO } from '@/utils/format';
import { totalsByCurrency } from '@/domain/portfolio';

const semEspacoEspecial = (texto: string) => texto.replace(/\s/g, ' ');

describe('datas', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('mostra uma data sem hora no mesmo dia, em pt-BR, em fuso negativo', () => {
    vi.stubEnv('TZ', 'America/Sao_Paulo');
    expect(formatDate('2024-01-01')).toBe('01/01/2024');
  });

  it('usa o dia local como "hoje", mesmo tarde da noite', () => {
    vi.stubEnv('TZ', 'America/Sao_Paulo');
    expect(todayISO(new Date('2026-03-10T01:30:00Z'))).toBe('2026-03-09');
  });
});

describe('moedas', () => {
  it('formata cada moeda com o próprio símbolo', () => {
    expect(semEspacoEspecial(formatCurrency(10, 'USD'))).toBe('US$ 10,00');
    expect(semEspacoEspecial(formatCurrency(10))).toBe('R$ 10,00');
  });

  it('soma separadamente por moeda, sem converter', () => {
    const ativos = [
      { moeda: 'USD' as const, quantidade: 10, precoMedio: 100, precoAtual: 90 },
      { moeda: 'BRL' as const, quantidade: 100, precoMedio: 20, precoAtual: 25 },
      { moeda: 'BRL' as const, quantidade: 1, precoMedio: 500, precoAtual: 500 },
    ];

    expect(totalsByCurrency(ativos)).toEqual([
      { moeda: 'BRL', investido: 2500, atual: 3000 },
      { moeda: 'USD', investido: 1000, atual: 900 },
    ]);
  });
});
