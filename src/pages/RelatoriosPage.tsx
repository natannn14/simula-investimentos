import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/services/database';
import { Card, Button, Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui';
import { FileDown, FileText, Download } from 'lucide-react';
import { useToastStore } from '@/stores';
import { formatDateTime } from '@/utils/format';

export function RelatoriosPage() {
  const simulacoes = useLiveQuery(() => db.simulacoes.toArray());
  const { addToast, showError } = useToastStore();
  const [exportingPortfolioPdf, setExportingPortfolioPdf] = useState(false);
  const [exportingPortfolioExcel, setExportingPortfolioExcel] = useState(false);
  const [exportingSim, setExportingSim] = useState<number | null>(null);

  const handleExportPortfolioExcel = async () => {
    try {
      setExportingPortfolioExcel(true);
      const { exportToExcel } = await import('@/services/reports/excel');
      await exportToExcel();
      addToast('Carteira exportada para Excel com sucesso', 'success');
    } catch (err) {
      console.error(err);
      showError('Relatórios', 'Erro ao exportar carteira para Excel');
    } finally {
      setExportingPortfolioExcel(false);
    }
  };

  const handleExportPortfolioPDF = async () => {
    try {
      setExportingPortfolioPdf(true);
      const { exportPortfolioToPDF } = await import('@/services/reports/pdf');
      await exportPortfolioToPDF();
      addToast('Carteira exportada para PDF com sucesso', 'success');
    } catch (err) {
      console.error(err);
      showError('Relatórios', 'Erro ao exportar carteira para PDF');
    } finally {
      setExportingPortfolioPdf(false);
    }
  };

  const handleExportSimulationPDF = async (simId: number) => {
    try {
      setExportingSim(simId);
      const { exportSimulationToPDF } = await import('@/services/reports/pdf');
      await exportSimulationToPDF(simId);
      addToast('Simulação exportada para PDF com sucesso', 'success');
    } catch (err) {
      console.error(err);
      showError('Relatórios', 'Erro ao exportar simulação para PDF');
    } finally {
      setExportingSim(null);
    }
  };

  return (
    <div className="animate-fade-in space-y-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-primary dark:text-text-dark-primary">
          Relatórios
        </h1>
        <p className="mt-1 text-sm text-text-secondary dark:text-text-dark-secondary">
          Baixe sua carteira e suas simulações em PDF ou Excel.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Seção 1: Carteira */}
        <Card className="p-6 col-span-1 md:col-span-2">
          <h2 className="text-xl font-semibold text-primary dark:text-text-dark-primary mb-4">
            Carteira e Posição Atual
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mb-6">
            Exporte os dados consolidados da sua carteira, com os ativos, a divisão por classe, as metas e as simulações salvas.
          </p>
          <div className="flex flex-wrap gap-4">
            <Button
              onClick={handleExportPortfolioExcel}
              disabled={exportingPortfolioExcel}
              className="gap-2 bg-[var(--color-secondary)] hover:bg-[#008c59] text-white"
            >
              <FileDown size={18} />
              {exportingPortfolioExcel ? 'Exportando...' : 'Exportar Carteira (Excel)'}
            </Button>
            <Button
              onClick={handleExportPortfolioPDF}
              disabled={exportingPortfolioPdf}
              className="gap-2 bg-[var(--color-primary)] hover:bg-[#081d33] text-white"
            >
              <FileText size={18} />
              {exportingPortfolioPdf ? 'Exportando...' : 'Exportar Carteira (PDF)'}
            </Button>
          </div>
        </Card>

        {/* Seção 2: Simulações Salvas */}
        <Card className="p-6 col-span-1 md:col-span-2">
          <h2 className="text-xl font-semibold text-primary dark:text-text-dark-primary mb-4">
            Simulações Salvas
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mb-6">
            Gere PDFs detalhados com as premissas e os resultados das suas simulações de patrimônio futuro.
          </p>

          {!simulacoes ? (
            <div className="py-8 text-center text-[var(--color-text-secondary)]">Carregando...</div>
          ) : simulacoes.length === 0 ? (
            <div className="py-8 text-center text-[var(--color-text-secondary)] border border-dashed rounded-lg">
              Nenhuma simulação salva.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome da Simulação</TableHead>
                    <TableHead>Data de Criação</TableHead>
                    <TableHead className="text-right">Ação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {simulacoes.map((sim) => (
                    <TableRow key={sim.id}>
                      <TableCell className="font-medium text-[var(--color-text-primary)] dark:text-[var(--color-text-dark-primary)]">
                        {sim.nome}
                      </TableCell>
                      <TableCell className="text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
                        {formatDateTime(sim.dataCriacao)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleExportSimulationPDF(sim.id!)}
                          disabled={exportingSim === sim.id}
                          className="gap-2"
                        >
                          <Download size={14} />
                          {exportingSim === sim.id ? 'Gerando...' : 'Exportar PDF'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
