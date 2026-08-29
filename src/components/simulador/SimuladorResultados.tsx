import { useState } from 'react';
import { useSimulatorStore } from '@/stores';
import { Card, Input, Label, Button } from '@/components/ui';
import type { ProjectionResult } from '@/domain/finance/types';
import { calculatePassiveIncome } from '@/domain/finance/projection';
import { formatCurrency } from '@/utils/format';
import { Save } from 'lucide-react';
import { db } from '@/services/database';
import { useToastStore } from '@/stores';

interface SimuladorResultadosProps {
  resultado: ProjectionResult | null;
}

export function SimuladorResultados({ resultado }: SimuladorResultadosProps) {
  const { taxaRendaPassiva, setTaxaRendaPassiva, parametros } = useSimulatorStore();
  const { addToast, showError } = useToastStore();
  const [salvando, setSalvando] = useState(false);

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
        tipo: 'deterministico',
        parametros,
        resultados: summary, // store just the summary to save space, or compute on the fly later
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
        
        <div className="mt-4 p-3 rounded bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
          <p className="text-xs text-amber-800 dark:text-amber-200 font-medium">
            ⚠️ Aviso Legal: A renda passiva e os valores projetados não são garantidos. As projeções são estimativas baseadas em modelos matemáticos e dados históricos. Não representam garantia de rentabilidade futura.
          </p>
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
