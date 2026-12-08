import { useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { selectHistory } from "@/domain/finance/statistics";
import { db } from "@/services/database";
import type { MarketData } from "@/types";
import { usePortfolioStore } from "@/stores/portfolioStore";
import { Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription, Button } from "@/components/ui";
import { formatCurrency, formatDate, formatPercent } from "@/utils/format";
import { CLASSE_ATIVO_LABELS, RENTABILIDADE_LABELS, TIPO_ATIVO_LABELS } from "@/utils/labels";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

function calculateLinearRegression(data: number[]) {
  const n = data.length;
  if (n === 0) return { m: 0, b: 0 };
  
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += data[i];
    sumXY += i * data[i];
    sumXX += i * i;
  }
  
  const m = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const b = (sumY - m * sumX) / n;
  return { m, b };
}

export function AtivoDetalhesModal() {
  const { isDetalhesModalOpen, viewingAtivoId, closeDetalhesModal } = usePortfolioStore();
  const detalhes = useLiveQuery(async () => {
    if (!isDetalhesModalOpen || !viewingAtivoId) return null;
    const ativo = await db.ativos.get(viewingAtivoId);
    if (!ativo) return null;
    const historico = await db.marketData.where('ticker').equals(ativo.ticker).toArray();
    return { ativo, historico: selectHistory(historico) };
  }, [viewingAtivoId, isDetalhesModalOpen]);

  // Ao trocar de ativo, a consulta anterior ainda responde por um instante.
  const atual = detalhes?.ativo.id === viewingAtivoId ? detalhes : null;
  const ativo = atual?.ativo ?? null;
  const marketData = useMemo<MarketData[]>(() => atual?.historico ?? [], [atual]);

  const chartData = useMemo(() => {
    if (marketData.length === 0) return [];
    
    const prices = marketData.map(md => md.preco);
    const { m, b } = calculateLinearRegression(prices);
    
    return marketData.map((md, index) => {
      // MA7
      let ma7 = null;
      if (index >= 6) {
        const slice = prices.slice(index - 6, index + 1);
        ma7 = slice.reduce((a, b) => a + b, 0) / 7;
      }
      
      // MA30
      let ma30 = null;
      if (index >= 29) {
        const slice = prices.slice(index - 29, index + 1);
        ma30 = slice.reduce((a, b) => a + b, 0) / 30;
      }
      
      // Linear Regression (Tendência)
      const trend = m * index + b;
      
      const date = new Date(md.data);
      const label = `${date.getMonth()+1}/${date.getFullYear()}`;
      
      return {
        label,
        Preço: md.preco,
        MA7: ma7,
        MA30: ma30,
        Tendência: trend,
        isMock: md.fonte === 'mock'
      };
    });
  }, [marketData]);

  const hasMockData = useMemo(() => marketData.some(m => m.fonte === 'mock'), [marketData]);

  return (
    <Modal open={isDetalhesModalOpen} onOpenChange={(open) => !open && closeDetalhesModal()}>
      <ModalContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <ModalHeader>
          <div className="flex items-center gap-3">
            <ModalTitle>Detalhes do Ativo</ModalTitle>
            {hasMockData && (
              <span className="rounded-md bg-gema px-2 py-1 text-xs font-bold text-[#14213d]">
                Histórico fictício
              </span>
            )}
          </div>
          <ModalDescription>Informações completas e histórico</ModalDescription>
        </ModalHeader>
        
        {ativo ? (
          <div className="space-y-6 mt-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm bg-realce p-4 rounded-lg">
              <div>
                <span className="font-semibold text-ardosia block mb-1">Ticker</span>
                <p className="text-base font-medium">{ativo.ticker}</p>
              </div>
              <div>
                <span className="font-semibold text-ardosia block mb-1">Nome</span>
                <p className="text-base font-medium">{ativo.nome}</p>
              </div>
              <div>
                <span className="font-semibold text-ardosia block mb-1">Tipo / Classe</span>
                <p>{TIPO_ATIVO_LABELS[ativo.tipo]} / {CLASSE_ATIVO_LABELS[ativo.classe]}</p>
              </div>
              <div>
                <span className="font-semibold text-ardosia block mb-1">Status</span>
                <p>{ativo.ativo ? "Ativo na Carteira" : "Inativo"}</p>
              </div>
              <div>
                <span className="font-semibold text-ardosia block mb-1">Quantidade</span>
                <p>{ativo.quantidade.toLocaleString()}</p>
              </div>
              <div>
                <span className="font-semibold text-ardosia block mb-1">Preço Médio</span>
                <p>{formatCurrency(ativo.precoMedio, ativo.moeda)}</p>
              </div>
              <div>
                <span className="font-semibold text-ardosia block mb-1">Preço Atual</span>
                <p>{formatCurrency(ativo.precoAtual, ativo.moeda)}</p>
              </div>
              <div>
                <span className="font-semibold text-ardosia block mb-1">Data da Compra</span>
                <p>{formatDate(ativo.dataCompra)}</p>
              </div>
            </div>

            {ativo.tipo.startsWith('renda_fixa') && (
              <div className="bg-realce p-4 rounded-lg">
                <h4 className="font-semibold mb-3">Parâmetros de Renda Fixa</h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                  {ativo.rentabilidadeTipo && (
                    <div>
                      <span className="font-semibold text-ardosia block mb-1">Rentabilidade</span>
                      <p>{RENTABILIDADE_LABELS[ativo.rentabilidadeTipo]}</p>
                    </div>
                  )}
                  {ativo.indexador && (
                    <div>
                      <span className="font-semibold text-ardosia block mb-1">Indexador</span>
                      <p>{ativo.indexador}</p>
                    </div>
                  )}
                  {ativo.taxaPercentual && (
                    <div>
                      <span className="font-semibold text-ardosia block mb-1">Taxa Percentual</span>
                      <p>{formatPercent(ativo.taxaPercentual / 100)}</p>
                    </div>
                  )}
                  {ativo.spread && (
                    <div>
                      <span className="font-semibold text-ardosia block mb-1">Spread</span>
                      <p>+{formatPercent(ativo.spread / 100)}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {ativo.notas && (
              <div className="bg-realce p-4 rounded-lg">
                <span className="font-semibold text-ardosia block mb-1">Notas</span>
                <p className="text-sm">{ativo.notas}</p>
              </div>
            )}

            <div className="mt-6 border-t-2 border-tinta pt-4">
              <h4 className="font-semibold mb-4 text-tinta">
                Histórico de preços
              </h4>
              {chartData.length > 0 ? (
                <div className="h-[350px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis 
                        dataKey="label" 
                        tick={{ fontSize: 11, fill: 'var(--ardosia)' }}
                        tickLine={false}
                        axisLine={false}
                        minTickGap={20}
                      />
                      <YAxis 
                        domain={['auto', 'auto']}
                        tickFormatter={(value) => formatCurrency(value, ativo.moeda)}
                        tick={{ fontSize: 11, fill: 'var(--ardosia)' }}
                        tickLine={false}
                        axisLine={false}
                        width={70}
                      />
                      <Tooltip
                        formatter={(value: any) => formatCurrency(Number(value), ativo.moeda)}
                        contentStyle={{ 
                          backgroundColor: 'var(--superficie)',
                          borderColor: 'var(--nevoa)',
                          borderRadius: '8px',
                          fontSize: '12px'
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                      
                      <Line 
                        type="monotone" 
                        dataKey="Preço" 
                        stroke="var(--tinta)" 
                        strokeWidth={2} 
                        dot={false}
                        isAnimationActive={false}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="MA7" 
                        stroke="var(--cobalto-texto)"
                        strokeWidth={1.5} 
                        dot={false}
                        strokeDasharray="4 2"
                        isAnimationActive={false}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="MA30" 
                        stroke="var(--positivo)"
                        strokeWidth={1.5} 
                        dot={false}
                        strokeDasharray="4 2"
                        isAnimationActive={false}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="Tendência" 
                        stroke="var(--negativo)"
                        strokeWidth={1.5} 
                        dot={false}
                        strokeDasharray="3 3"
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[200px] flex items-center justify-center border-2 border-dashed rounded-[10px]">
                  <p className="text-sm text-ardosia">
                    Nenhum dado histórico encontrado para este ativo.
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="py-8 text-center text-ardosia">Carregando...</div>
        )}

        <div className="flex justify-end pt-4 border-t border-nevoa mt-4">
          <Button onClick={closeDetalhesModal}>Fechar</Button>
        </div>
      </ModalContent>
    </Modal>
  );
}
