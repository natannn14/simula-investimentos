import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/services/database';
import { Button, Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui';
import { FileDown, FileText, Download } from 'lucide-react';
import { useToastStore } from '@/stores';
import { formatDateTime } from '@/utils/format';
import { TituloPagina } from '@/components/TituloPagina';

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
    <div className="space-y-8">
      <TituloPagina titulo="Relatórios" descricao="Baixe sua carteira e suas simulações em PDF ou Excel." />

      <div className="space-y-10">
        {/* Seção 1: Carteira */}
        <section className="border-t-2 border-tinta pt-5">
          <h2 className="mb-2 text-xl font-bold">
            Carteira de hoje
          </h2>
          <p className="text-sm text-ardosia mb-6">
            Exporte os dados consolidados da sua carteira, com os ativos, a divisão por classe, as metas e as simulações salvas.
          </p>
          <div className="flex flex-wrap gap-4">
            <Button
              onClick={handleExportPortfolioExcel}
              disabled={exportingPortfolioExcel}
              
            >
              <FileDown size={18} />
              {exportingPortfolioExcel ? 'Exportando...' : 'Exportar Carteira (Excel)'}
            </Button>
            <Button
              onClick={handleExportPortfolioPDF}
              disabled={exportingPortfolioPdf}
              variant="outline"
            >
              <FileText size={18} />
              {exportingPortfolioPdf ? 'Exportando...' : 'Exportar Carteira (PDF)'}
            </Button>
          </div>
        </section>

        {/* Seção 2: Simulações Salvas */}
        <section className="border-t-2 border-tinta pt-5">
          <h2 className="mb-2 text-xl font-bold">
            Simulações Salvas
          </h2>
          <p className="text-sm text-ardosia mb-6">
            Gere PDFs detalhados com as premissas e os resultados das suas simulações de patrimônio futuro.
          </p>

          {!simulacoes ? (
            <div className="py-8 text-center text-ardosia">Carregando...</div>
          ) : simulacoes.length === 0 ? (
            <div className="py-8 text-center text-ardosia border border-dashed rounded-lg">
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
                      <TableCell className="font-medium text-tinta">
                        {sim.nome}
                      </TableCell>
                      <TableCell className="text-ardosia">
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
        </section>
      </div>
    </div>
  );
}
