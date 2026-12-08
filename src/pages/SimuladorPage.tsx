import { useState, useMemo, useEffect, useRef } from 'react';
import { useSimulatorStore } from '@/stores';
import { projetar } from '@/utils/projecao';
import { calculatePortfolioStatistics } from '@/domain/finance/statistics';
import { db } from '@/services/database';
import { SimuladorForm, SimuladorGrafico, SimuladorResultados, SimuladorComparacao } from '@/components/simulador';
import { RespostaSimulacao } from '@/components/simulador/RespostaSimulacao';
import { TituloPagina } from '@/components/TituloPagina';
import { Button } from '@/components/ui';

export function SimuladorPage() {
  const { parametros, metodo, setSimulating, setMonteCarloResultados } = useSimulatorStore();
  const [activeTab, setActiveTab] = useState<'simulador' | 'comparacao'>('simulador');
  const workerRef = useRef<Worker | null>(null);
  const [erroCalculo, setErroCalculo] = useState(false);

  const projectionResult = useMemo(
    () => (metodo === 'deterministico' ? projetar(parametros) : null),
    [parametros, metodo],
  );

  // Handle Monte Carlo
  useEffect(() => {
    if (metodo !== 'monte_carlo') {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
      setSimulating(false, 0);
      return;
    }

    let isCancelled = false;
    
    async function runMonteCarlo() {
      setSimulating(true, 0);
      setErroCalculo(false);

      const falhou = (err: unknown) => {
        console.error("Monte Carlo Error:", err);
        if (isCancelled) return;
        setMonteCarloResultados(null);
        setSimulating(false, 0);
        setErroCalculo(true);
      };

      try {
        // 1. Fetch assets and calculate aggregate portfolio stats
        const ativos = await db.ativos.toArray();
        const stats = await calculatePortfolioStatistics(ativos);
        
        if (isCancelled) return;

        // 2. Start worker
        if (workerRef.current) workerRef.current.terminate();
        
        workerRef.current = new Worker(new URL('@/workers/monteCarlo.worker.ts', import.meta.url), {
          type: 'module'
        });

        workerRef.current.onmessage = (e) => {
          if (isCancelled) return;
          
          if (e.data.type === 'progress') {
            setSimulating(true, e.data.progress);
          } else if (e.data.type === 'complete') {
            setMonteCarloResultados({
              ...e.data.result,
              portfolioStats: stats
            });
            setSimulating(false, 100);
          }
        };

        workerRef.current.onerror = falhou;

        // 3. Post message to start
        workerRef.current.postMessage({
          initialValue: parametros.valorInicial,
          monthlyContribution: parametros.aporteMensal,
          contributionGrowthRate: parametros.taxaCrescimentoAporte / 100,
          horizonMonths: parametros.horizonte,
          monthlyReturnMean: stats.weightedMeanReturn,
          monthlyVolatility: stats.weightedVolatility,
          numSimulations: 10000
        });

      } catch (err) {
        falhou(err);
      }
    }

    runMonteCarlo();

    return () => {
      isCancelled = true;
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
      setSimulating(false, 0);
    };
  }, [parametros, metodo, setSimulating, setMonteCarloResultados]);

  const aba = (valor: typeof activeTab, rotulo: string) => (
    <Button variant={activeTab === valor ? 'default' : 'outline'} aria-pressed={activeTab === valor} onClick={() => setActiveTab(valor)}>
      {rotulo}
    </Button>
  );

  return (
    <div className="space-y-8">
      <TituloPagina titulo="Simulador">
        {aba('simulador', 'Nova Simulação')}
        {aba('comparacao', 'Comparação')}
      </TituloPagina>

      {activeTab === 'simulador' ? (
        <div className="grid gap-x-14 gap-y-8 lg:grid-cols-[18rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
          <div className="lg:col-start-2">
            <RespostaSimulacao resultado={projectionResult} />
          </div>
          <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <SimuladorForm />
          </div>
          <div className="min-w-0 space-y-6 lg:col-start-2">
            {metodo === 'monte_carlo' && erroCalculo && (
              <p role="alert" className="rounded-[10px] border-2 border-negativo p-3 text-negativo">
                Não foi possível calcular a simulação. Altere um dos valores ou recarregue a página.
              </p>
            )}
            <SimuladorGrafico />
            <SimuladorResultados resultado={projectionResult} />
          </div>
        </div>
      ) : (
        <SimuladorComparacao />
      )}
    </div>
  );
}
