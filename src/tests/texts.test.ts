import { describe, expect, it, vi } from 'vitest';
import * as XLSX from 'xlsx';
import { exportToExcel } from '@/services/reports/excel';
import { useToastStore } from '@/stores/toastStore';
import { formatYears } from '@/utils/format';

vi.mock('@/services/database', () => ({
  db: {
    ativos: { toArray: async () => [{ ticker: 'FICT3', tipo: 'acao_br', classe: 'renda_variavel', moeda: 'BRL', ativo: true, quantidade: 1, precoMedio: 0, precoAtual: 2, dataCompra: '2024-01-01' }] },
    simulacoes: { toArray: async () => [{ nome: 'A', tipo: 'deterministico', parametros: {}, dataCriacao: '2024-01-01T12:00:00Z' }] },
    metas: { toArray: async () => [{ nome: 'M', valorAlvo: 10, valorAtual: 1, prazo: '2030-01-01', status: 'ativa' }] },
  },
}));
const gravados = vi.hoisted(() => [] as unknown[]);
vi.mock('xlsx', async (original) => ({ ...(await original<typeof import('xlsx')>()), writeFile: (wb: unknown) => gravados.push(wb) }));

describe('textos para quem usa', () => {
  it('escreve anos com vírgula', () => {
    expect(formatYears(120)).toBe('10,0 anos');
    expect(formatYears(18)).toBe('1,5 anos');
  });

  it('a mensagem de erro diz o que houve uma vez só', () => {
    useToastStore.getState().showError('Relatórios', 'Erro ao exportar a carteira');
    expect(useToastStore.getState().toasts.at(-1)!.message).toBe('Erro ao exportar a carteira. Tente novamente.');
  });

  it('a planilha usa nomes legíveis e não inventa rentabilidade sem preço médio', async () => {
    await exportToExcel();
    const wb = gravados[0] as XLSX.WorkBook;
    const [ativo] = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets.Carteira);

    expect(wb.SheetNames).not.toContain('Aportes');
    expect(ativo).toMatchObject({ Tipo: 'Ação (BR)', Classe: 'Renda Variável' });
    expect(ativo['Rentabilidade (%)']).toBeUndefined();
    expect(XLSX.utils.sheet_to_json(wb.Sheets['Simulações'])[0]).toMatchObject({ 'Método': 'Retorno fixo' });
    expect(XLSX.utils.sheet_to_json(wb.Sheets.Metas)[0]).toMatchObject({ Status: 'Ativa' });
  });
});
