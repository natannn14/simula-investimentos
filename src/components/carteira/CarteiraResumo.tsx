import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/services/database";
import { Card, CardContent, CardHeader, CardTitle, Button } from "@/components/ui";
import { formatCurrency, formatPercent } from "@/utils/format";
import { generateMockMarketData } from "@/domain/finance/statistics";
import { useToastStore } from "@/stores";
import { DatabaseZap, Loader2 } from "lucide-react";

export function CarteiraResumo() {
  const ativos = useLiveQuery(() => db.ativos.toArray());
  const { addToast } = useToastStore();
  const [generating, setGenerating] = useState(false);

  if (!ativos) return null;

  const ativosFiltrados = ativos.filter(a => a.ativo);
  const totalInvestido = ativosFiltrados.reduce((acc, a) => acc + (a.quantidade * a.precoMedio), 0);
  const totalAtual = ativosFiltrados.reduce((acc, a) => acc + (a.quantidade * a.precoAtual), 0);
  
  const lucro = totalAtual - totalInvestido;
  const rentabilidade = totalInvestido > 0 ? (lucro / totalInvestido) : 0;

  const handleGenerateMock = async () => {
    try {
      setGenerating(true);
      await generateMockMarketData();
      addToast('MOCK / DADOS FICTÍCIOS gerados com sucesso!', 'success');
    } catch (e) {
      console.error(e);
      addToast('Erro ao gerar dados fictícios', 'error');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleGenerateMock} 
          disabled={generating}
          className="bg-amber-100 text-amber-800 hover:bg-amber-200 border-amber-300 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800 dark:hover:bg-amber-900/50"
        >
          {generating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <DatabaseZap className="w-4 h-4 mr-2" />}
          [MOCK / DADOS FICTÍCIOS] Gerar Histórico
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Patrimônio Atual</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalAtual)}</div>
            <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mt-1">
              Total investido: {formatCurrency(totalInvestido)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resultado</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${lucro >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {lucro > 0 ? '+' : ''}{formatCurrency(lucro)}
            </div>
            <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mt-1">
              {formatPercent(rentabilidade)} de rentabilidade global
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ativos Cadastrados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{ativosFiltrados.length}</div>
            <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mt-1">
              {ativos.length - ativosFiltrados.length} inativos
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Ativa</div>
            <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mt-1">
              Carteira consolidada
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
