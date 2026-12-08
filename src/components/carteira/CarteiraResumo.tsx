import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/services/database";
import { Card, CardContent, CardHeader, CardTitle, Button } from "@/components/ui";
import { formatCurrency, formatPercent } from "@/utils/format";
import { generateMockMarketData } from "@/domain/finance/statistics";
import { totalsByCurrency } from "@/domain/portfolio";
import { useToastStore } from "@/stores";
import { DatabaseZap, Loader2 } from "lucide-react";

export function CarteiraResumo() {
  const ativos = useLiveQuery(() => db.ativos.toArray());
  const { addToast } = useToastStore();
  const [generating, setGenerating] = useState(false);
  const [syncing, setSyncing] = useState(false);

  if (!ativos) return null;

  const ativosFiltrados = ativos.filter(a => a.ativo);
  const totais = totalsByCurrency(ativosFiltrados);
  // Carteira vazia continua mostrando um zero em reais.
  const porMoeda = totais.length > 0 ? totais : [{ moeda: 'BRL' as const, investido: 0, atual: 0 }];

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

  const handleSyncMarket = async () => {
    try {
      setSyncing(true);
      const config = await db.configuracoes.where('chave').equals('brapi_token').first();
      if (!config || !config.valor) {
        addToast('Token da Brapi não configurado. Acesse Configurações.', 'error');
        return;
      }

      const { syncAssetMarketData } = await import('@/services/marketDataApi');
      const ativosAtivos = ativos.filter(a => a.ativo);
      
      let successCount = 0;
      let failCount = 0;

      for (const ativo of ativosAtivos) {
        // Skip renda fixa
        if (ativo.classe === 'renda_fixa') continue;
        
        const success = await syncAssetMarketData(ativo.ticker, config.valor);
        if (success) successCount++;
        else failCount++;
      }

      if (successCount > 0) {
        addToast(`Sincronizado ${successCount} ativos com sucesso.`, 'success');
      }
      if (failCount > 0) {
        addToast(`Falha ao sincronizar ${failCount} ativos.`, 'error');
      }
    } catch (e) {
      console.error(e);
      addToast('Erro ao sincronizar com o mercado', 'error');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 justify-end">
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleSyncMarket} 
          disabled={syncing || generating}
        >
          {syncing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <DatabaseZap className="w-4 h-4 mr-2" />}
          Sincronizar Cotações
        </Button>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleGenerateMock} 
          disabled={generating || syncing}
          className="bg-amber-100 text-amber-800 hover:bg-amber-200 border-amber-300 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800 dark:hover:bg-amber-900/50"
        >
          {generating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <DatabaseZap className="w-4 h-4 mr-2" />}
          [MOCK / DADOS FICTÍCIOS] Gerar Histórico
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Patrimônio Atual</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {porMoeda.map(({ moeda, investido, atual }) => (
              <div key={moeda}>
                <div className="text-2xl font-bold">{formatCurrency(atual, moeda)}</div>
                <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mt-1">
                  Total investido: {formatCurrency(investido, moeda)}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resultado</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {porMoeda.map(({ moeda, investido, atual }) => {
              const lucro = atual - investido;
              return (
                <div key={moeda}>
                  <div className={`text-2xl font-bold ${lucro >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {lucro > 0 ? '+' : ''}{formatCurrency(lucro, moeda)}
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mt-1">
                    {formatPercent(investido > 0 ? lucro / investido : 0)} de rentabilidade
                  </p>
                </div>
              );
            })}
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
      </div>
      {porMoeda.length > 1 && (
        <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
          Os totais ficam separados por moeda porque o app não faz conversão de câmbio.
        </p>
      )}
    </div>
  );
}
