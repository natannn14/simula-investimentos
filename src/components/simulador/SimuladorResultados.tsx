import { useState } from 'react';
import { useSimulatorStore } from '@/stores';
import { Card, Input, Label, Button } from '@/components/ui';
import type { ProjectionResult } from '@/domain/finance/types';
import { calculatePassiveIncome } from '@/domain/finance/projection';
import { formatCurrency } from '@/utils/format';
import { Save, Loader2 } from 'lucide-react';
import { db } from '@/services/database';
import { useToastStore } from '@/stores';
import { AvisoSimulacao } from '@/components/AvisoSimulacao';

interface SimuladorResultadosProps {
  resultado: ProjectionResult | null;
}

export function SimuladorResultados({ resultado }: SimuladorResultadosProps) {
  const { 
    taxaRendaPassiva, 
    setTaxaRendaPassiva, 
    parametros,
    metodo,
    isSimulating,
    simulationProgress,
    monteCarloResultados
  } = useSimulatorStore();
  
  const { addToast, showError } = useToastStore();
  const [salvando, setSalvando] = useState(false);

  if (metodo === 'monte_carlo') {
    if (isSimulating) {
      return (
        <Card className="p-12 flex flex-col items-center justify-center text-center space-y-4">
          <Loader2 className="w-12 h-12 animate-spin text-primary" />
          <h3 className="text-xl font-semibold text-primary dark:text-text-dark-primary">
            Rodando Simulação de Monte Carlo...
          </h3>
          <div className="w-full max-w-md bg-slate-200 dark:bg-slate-700 rounded-full h-4 overflow-hidden">
            <div 
              className="bg-primary h-full transition-all duration-300"
              style={{ width: `${simulationProgress}%` }}
            />
          </div>
          <p className="text-sm text-text-secondary dark:text-text-dark-secondary">
            Processando 10.000 trajetórias ({simulationProgress}%)
          </p>
        </Card>
      );
    }

    if (!monteCarloResultados) return null;

    const percentiles = monteCarloResultados.percentiles;
    const lastIdx = percentiles.p50.length - 1;
    const p50Final = percentiles.p50[lastIdx];
    const p5Final = percentiles.p5[lastIdx];
    const p95Final = percentiles.p95[lastIdx];
    
    // Inflation adjust for P50
    const inflFactor = Math.pow(1 + parametros.taxaInflacao / 100, lastIdx / 12);
    const p50Real = p50Final / inflFactor;

    const rendaPassivaNominal = p50Final * (taxaRendaPassiva / 100);
    const rendaPassivaReal = calculatePassiveIncome(p50Real, taxaRendaPassiva / 100);

    const semAtivos = monteCarloResultados.portfolioStats.assetsStats.length === 0;
    const foraDoCalculo = monteCarloResultados.portfolioStats.foreignCurrencyAssets;

    return (
      <div className="space-y-6">
        {semAtivos && (
          <p role="alert" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
            Como não há ativos em reais na sua carteira, o Monte Carlo não tem retorno nem risco para simular.
            Cadastre ativos na Carteira para ver cenários.
          </p>
        )}
        {foraDoCalculo > 0 && (
          <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
            {foraDoCalculo} ativo(s) em outra moeda ficaram de fora: o app não converte câmbio.
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4 bg-primary/5 dark:bg-primary-light/5 border-primary/20">
            <p className="text-sm font-medium text-text-secondary dark:text-text-dark-secondary">
              Patrimônio Mediano (P50)
            </p>
            <p className="mt-2 text-2xl font-bold text-primary dark:text-text-dark-primary">
              {formatCurrency(p50Final)}
            </p>
          </Card>

          <Card className="p-4">
            <p className="text-sm font-medium text-text-secondary dark:text-text-dark-secondary">
              Pior Cenário (P5)
            </p>
            <p className="mt-2 text-xl font-bold text-red-600 dark:text-red-400">
              {formatCurrency(p5Final)}
            </p>
          </Card>

          <Card className="p-4">
            <p className="text-sm font-medium text-text-secondary dark:text-text-dark-secondary">
              Melhor Cenário (P95)
            </p>
            <p className="mt-2 text-xl font-bold text-green-600 dark:text-green-400">
              {formatCurrency(p95Final)}
            </p>
          </Card>

          <Card className="p-4 bg-secondary/5 dark:bg-secondary-light/5 border-secondary/20">
            <p className="text-sm font-medium text-text-secondary dark:text-text-dark-secondary">
              Patrimônio Mediano (Real)
            </p>
            <p className="mt-2 text-2xl font-bold text-secondary dark:text-text-dark-primary">
              {formatCurrency(p50Real)}
            </p>
          </Card>
        </div>

        <div className="rounded-xl border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-card-light dark:bg-card-dark p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-4">
            <div>
              <h3 className="text-lg font-semibold text-primary dark:text-text-dark-primary">
                Estimativa de Renda Passiva (Mediana)
              </h3>
              <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
                Calculada sobre o Patrimônio Final Mediano (P50)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="taxaRendaPassiva" className="whitespace-nowrap">Taxa Mensal:</Label>
              <div className="relative w-24">
                <Input 
                  id="taxaRendaPassiva" 
                  type="number" 
                  step="0.1" 
                  value={taxaRendaPassiva}
                  onChange={(e) => setTaxaRendaPassiva(parseFloat(e.target.value) || 0)}
                  className="text-right pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-[var(--color-text-secondary)]">%</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50">
              <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
                Renda Mensal Nominal (Mediana)
              </p>
              <p className="text-xl font-bold text-primary dark:text-text-dark-primary mt-1">
                {formatCurrency(rendaPassivaNominal)}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50">
              <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
                Renda Mensal Real (Mediana)
              </p>
              <p className="text-xl font-bold text-secondary dark:text-text-dark-primary mt-1">
                {formatCurrency(rendaPassivaReal)}
              </p>
            </div>
          </div>
          
          <div className="mt-4">
            <AvisoSimulacao>O Monte Carlo não considera impostos nem taxas.</AvisoSimulacao>
          </div>
        </div>
      </div>
    );
  }

  // Deterministic View Below
  if (!resultado) {
    return null;
  }

  const summary = resultado.summary;
  const rendaPassivaNominal = summary.finalValueNominal * (taxaRendaPassiva / 100);
  const rendaPassivaReal = calculatePassiveIncome(summary.finalValueReal, taxaRendaPassiva / 100);

  const handleSave = async () => {
    try {
      setSalvando(true);
      await db.simulacoes.add({
        nome: `Simulação ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`,
        tipo: metodo,
        parametros,
        resultados: {
          ...summary,
          serie: resultado.months.map((m) => ({
            mes: m.month,
            aportesAcumulados: m.capitalContributed,
            valorNominal: m.endingValue,
            valorReal: m.endingValueReal,
          })),
        },
        dataCriacao: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      addToast('Simulação salva com sucesso!', 'success');
    } catch (error) {
      console.error(error);
      showError('Simulador', 'Erro ao salvar simulação');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 bg-primary/5 dark:bg-primary-light/5 border-primary/20">
          <p className="text-sm font-medium text-text-secondary dark:text-text-dark-secondary">
            Patrimônio Final (Nominal)
          </p>
          <p className="mt-2 text-2xl font-bold text-primary dark:text-text-dark-primary">
            {formatCurrency(summary.finalValueNominal)}
          </p>
        </Card>

        <Card className="p-4 bg-secondary/5 dark:bg-secondary-light/5 border-secondary/20">
          <p className="text-sm font-medium text-text-secondary dark:text-text-dark-secondary">
            Patrimônio Final (Real)
          </p>
          <p className="mt-2 text-2xl font-bold text-secondary dark:text-text-dark-primary">
            {formatCurrency(summary.finalValueReal)}
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-sm font-medium text-text-secondary dark:text-text-dark-secondary">
            Total Aportado
          </p>
          <p className="mt-2 text-xl font-bold text-text-primary dark:text-text-dark-primary">
            {formatCurrency(summary.totalContributed)}
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-sm font-medium text-text-secondary dark:text-text-dark-secondary">
            Rendimento Total
          </p>
          <p className="mt-2 text-xl font-bold text-green-600 dark:text-green-400">
            {formatCurrency(summary.totalEarnings)}
          </p>
        </Card>
      </div>

      <div className="rounded-xl border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-card-light dark:bg-card-dark p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-4">
          <div>
            <h3 className="text-lg font-semibold text-primary dark:text-text-dark-primary">
              Estimativa de Renda Passiva
            </h3>
            <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
              Calculada sobre o Patrimônio Final
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="taxaRendaPassiva" className="whitespace-nowrap">Taxa Mensal:</Label>
            <div className="relative w-24">
              <Input 
                id="taxaRendaPassiva" 
                type="number" 
                step="0.1" 
                value={taxaRendaPassiva}
                onChange={(e) => setTaxaRendaPassiva(parseFloat(e.target.value) || 0)}
                className="text-right pr-8"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-[var(--color-text-secondary)]">%</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
              Renda Mensal Nominal
            </p>
            <p className="text-xl font-bold text-primary dark:text-text-dark-primary mt-1">
              {formatCurrency(rendaPassivaNominal)}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
              Renda Mensal Real (Poder de Compra)
            </p>
            <p className="text-xl font-bold text-secondary dark:text-text-dark-primary mt-1">
              {formatCurrency(rendaPassivaReal)}
            </p>
          </div>
        </div>
        
        <div className="mt-4">
          <AvisoSimulacao>O cálculo não considera impostos, taxas nem dividendos.</AvisoSimulacao>
        </div>
      </div>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={salvando} className="gap-2">
          <Save size={16} />
          {salvando ? 'Salvando...' : 'Salvar Simulação'}
        </Button>
      </div>
    </div>
  );
}
