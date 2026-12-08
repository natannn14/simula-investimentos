import { useState, useMemo, useEffect, useRef } from 'react';
import { TrendingUp, Scale } from 'lucide-react';
import { useSimulatorStore } from '@/stores';
import { calculateProjection } from '@/domain/finance/projection';
import { calculatePortfolioStatistics } from '@/domain/finance/statistics';
import { db } from '@/services/database';
import { SimuladorForm, SimuladorGrafico, SimuladorResultados, SimuladorComparacao } from '@/components/simulador';
import { Card } from '@/components/ui';

export function SimuladorPage() {
  const { parametros, metodo, setSimulating, setMonteCarloResultados } = useSimulatorStore();
  const [activeTab, setActiveTab] = useState<'simulador' | 'comparacao'>('simulador');
  const workerRef = useRef<Worker | null>(null);
  const [erroCalculo, setErroCalculo] = useState(false);

  // Compute deterministic projection on the fly
  const projectionResult = useMemo(() => {
    if (metodo !== 'deterministico') return null;
    return calculateProjection({
      initialValue: parametros.valorInicial,
      annualReturnRate: parametros.taxaRetornoAnual / 100,
      annualDividendYield: 0, 
      annualInflationRate: parametros.taxaInflacao / 100,
      monthlyContribution: parametros.aporteMensal,
      contributionGrowthRate: parametros.taxaCrescimentoAporte / 100,
      horizonMonths: parametros.horizonte,
      reinvestDividends: parametros.reinvestirDividendos,
      monthlyFeeRate: 0,
      averageHoldingDays: 730,
      isTaxExempt: true, 
      assetType: 'outro',
    });
  }, [parametros, metodo]);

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

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-primary dark:text-text-dark-primary">
            Simulador
          </h1>
          <p className="mt-1 text-sm text-text-secondary dark:text-text-dark-secondary">
            Simule cenários de investimento e compare projeções futuras
          </p>
        </div>
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('simulador')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${
              activeTab === 'simulador'
                ? 'bg-white dark:bg-slate-700 text-primary dark:text-text-dark-primary shadow-sm'
                : 'text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] hover:text-primary dark:hover:text-white'
            }`}
          >
            <TrendingUp size={16} />
            Nova Simulação
          </button>
          <button
            onClick={() => setActiveTab('comparacao')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${
              activeTab === 'comparacao'
                ? 'bg-white dark:bg-slate-700 text-primary dark:text-text-dark-primary shadow-sm'
                : 'text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] hover:text-primary dark:hover:text-white'
            }`}
          >
            <Scale size={16} />
            Comparação
          </button>
        </div>
      </div>

      {activeTab === 'simulador' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <Card className="p-6">
              <SimuladorForm />
            </Card>
          </div>
          
          <div className="min-w-0 lg:col-span-2 space-y-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-primary dark:text-text-dark-primary mb-4">
                Evolução Patrimonial
              </h3>
              <SimuladorGrafico resultado={projectionResult} />
            </Card>
            
            {metodo === 'monte_carlo' && erroCalculo && (
              <p role="alert" className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900 dark:border-red-800 dark:bg-red-900/20 dark:text-red-200">
                Não foi possível calcular a simulação. Altere um dos valores ou recarregue a página.
              </p>
            )}
            <SimuladorResultados resultado={projectionResult} />
          </div>
        </div>
      ) : (
        <SimuladorComparacao />
      )}
    </div>
  );
}
