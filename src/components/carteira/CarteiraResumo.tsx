import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/services/database";
import { Button } from "@/components/ui";
import { BarraOrigem, CHEGA, Legenda, SEU } from "@/components/Origem";
import { formatCurrency, formatPercent } from "@/utils/format";
import { generateMockMarketData } from "@/domain/finance/statistics";
import { isDemo } from "@/services/demo";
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
      addToast('Histórico fictício gerado.', 'success');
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
        addToast('Informe o token da brapi em Configurações para sincronizar.', 'error');
        return;
      }

      const { syncAssetMarketData } = await import('@/services/marketDataApi');
      // Renda fixa não tem cotação na brapi; cada código é consultado uma vez.
      const tickers = [...new Set(ativosFiltrados.filter(a => a.classe !== 'renda_fixa').map(a => a.ticker))];
      if (tickers.length === 0) {
        addToast('Não há ativos com cotação para sincronizar.', 'info');
        return;
      }

      let atualizados = 0;
      const falhas: string[] = [];
      for (const ticker of tickers) {
        const resultado = await syncAssetMarketData(ticker, config.valor);
        if (resultado.ok) atualizados++;
        else falhas.push(`${ticker} (${resultado.motivo})`);
      }

      if (atualizados > 0) addToast(`Cotações atualizadas: ${atualizados}.`, 'success');
      if (falhas.length > 0) addToast(`Não atualizados: ${falhas.join(', ')}.`, 'error');
    } catch (e) {
      console.error(e);
      addToast('Erro ao sincronizar com o mercado', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const inativos = ativos.length - ativosFiltrados.length;

  return (
    <div className="space-y-5">
      {ativos.length > 0 && (
        <>
          {porMoeda.map(({ moeda, investido, atual }) => {
            const lucro = atual - investido;
            return (
              <div key={moeda} className="space-y-2">
                <p className="font-titulo text-2xl font-medium sm:text-3xl">
                  <span className={CHEGA}>{formatCurrency(atual, moeda)}</span> hoje
                </p>
                <BarraOrigem guardado={investido} total={atual} />
                <p className="text-sm text-ardosia">
                  Total investido: <span className={SEU}>{formatCurrency(investido, moeda)}</span>. Resultado:{' '}
                  <span className={`font-bold ${lucro >= 0 ? 'text-positivo' : 'text-negativo'}`}>
                    {lucro > 0 ? '+' : ''}{formatCurrency(lucro, moeda)}
                  </span>{' '}
                  ({formatPercent(investido > 0 ? lucro / investido : 0)}).
                </p>
              </div>
            );
          })}
          <Legenda guardado="Dinheiro que você investiu" />
          {porMoeda.length > 1 && (
            <p className="text-sm text-ardosia">
              Os totais ficam separados por moeda porque o app não faz conversão de câmbio.
            </p>
          )}
        </>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t border-nevoa pt-4">
        <p className="mr-auto text-sm text-ardosia">
          {ativosFiltrados.length} {ativosFiltrados.length === 1 ? 'ativo' : 'ativos'} na carteira, {inativos} {inativos === 1 ? 'inativo' : 'inativos'}.
        </p>
        <Button variant="outline" size="sm" onClick={handleSyncMarket} disabled={syncing || generating}>
          {syncing ? <Loader2 className="animate-spin" /> : <DatabaseZap />}
          Sincronizar Cotações
        </Button>
        {isDemo() && (
          <Button variant="outline" size="sm" onClick={handleGenerateMock} disabled={generating || syncing}>
            {generating ? <Loader2 className="animate-spin" /> : <DatabaseZap />}
            Gerar histórico fictício
          </Button>
        )}
      </div>
    </div>
  );
}
