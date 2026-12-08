import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/services/database';
import { useGoalsStore, useToastStore } from '@/stores';
import { Card, Button } from '@/components/ui';
import { calculateGoalContribution } from '@/domain/finance/goals';
import { formatCurrency, formatPercent, formatYears } from '@/utils/format';
import { monthsUntil } from '@/domain/goals';
import { AvisoSimulacao } from '@/components/AvisoSimulacao';
import { Target, Pencil, Trash2 } from 'lucide-react';

export function MetasList() {
  const { openMetaModal } = useGoalsStore();
  const { addToast } = useToastStore();
  
  const metas = useLiveQuery(() => db.metas.toArray(), []);

  if (!metas) return <p>Carregando...</p>;

  if (metas.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center border border-dashed rounded-lg border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-card-light dark:bg-card-dark">
        <Target className="h-12 w-12 text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mb-4 opacity-50" />
        <h3 className="text-lg font-medium text-primary dark:text-text-dark-primary mb-2">Nenhuma meta definida</h3>
        <p className="text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mb-6 max-w-md">
          Defina objetivos financeiros (ex: Aposentadoria, Viagem, Casa Própria) para calcular o esforço de poupança necessário.
        </p>
        <Button onClick={() => openMetaModal()}>Criar Primeira Meta</Button>
      </div>
    );
  }

  const handleDelete = async (id: number) => {
    if (confirm('Tem certeza que deseja excluir esta meta?')) {
      await db.metas.delete(id);
      addToast('A meta foi removida com sucesso.', 'info');
    }
  };

  return (
    <div className="space-y-6">
      <AvisoSimulacao>O valor alvo é em dinheiro de hoje: o aporte necessário já desconta a inflação.</AvisoSimulacao>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {metas.map((meta) => {
          const mesesRestantes = monthsUntil(new Date(meta.prazo), new Date());
          const vencida = mesesRestantes === 0;
          
          // Use saved assumptions with fallback to defaults
          const taxaRetornoAnual = meta.taxaRetornoAnual ?? 10;
          const taxaInflacaoAnual = meta.taxaInflacaoAnual ?? 4.5;
          
          const calcResult = calculateGoalContribution({
            targetValue: meta.valorAlvo,
            currentValue: meta.valorAtual,
            deadlineMonths: Math.max(1, mesesRestantes),
            currentMonthlyContribution: 0, // We are solving for this
            annualReturnRate: taxaRetornoAnual / 100,
            annualInflationRate: taxaInflacaoAnual / 100,
          });
          
          const progressPercent = meta.valorAlvo > 0 ? (meta.valorAtual / meta.valorAlvo) * 100 : 0;
          
          return (
            <Card key={meta.id} className="p-5 flex flex-col h-full border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-bold text-primary dark:text-text-dark-primary">{meta.nome}</h3>
                  <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
                    {vencida ? 'Prazo vencido' : `Prazo: ${mesesRestantes} meses (${formatYears(mesesRestantes)})`}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button type="button" aria-label={`Editar a meta ${meta.nome}`} onClick={() => openMetaModal(meta)} className="p-2.5 text-text-secondary hover:text-primary transition-colors">
                    <Pencil size={16} />
                  </button>
                  <button type="button" aria-label={`Excluir a meta ${meta.nome}`} onClick={() => meta.id && handleDelete(meta.id)} className="p-2.5 text-text-secondary hover:text-red-500 transition-colors">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              
              <div className="space-y-4 flex-1">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">Progresso Atual</span>
                    <span className="font-medium text-primary dark:text-text-dark-primary">{formatPercent(progressPercent / 100)}</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                    <div className="bg-secondary h-2 rounded-full" style={{ width: `${Math.min(100, progressPercent)}%` }} />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">Valor Atual</p>
                    <p className="font-semibold text-primary dark:text-text-dark-primary">{formatCurrency(meta.valorAtual)}</p>
                  </div>
                  <div>
                    <p className="text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">Valor Alvo</p>
                    <p className="font-semibold text-primary dark:text-text-dark-primary">{formatCurrency(meta.valorAlvo)}</p>
                  </div>
                </div>
              </div>
              
              <div className="mt-6 pt-4 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] bg-slate-50 dark:bg-slate-800/50 -mx-5 -mb-5 p-5 rounded-b-xl">
                <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mb-1">
                  Aporte Mensal Necessário
                </p>
                <div className="flex items-baseline gap-2">
                  <p className="text-2xl font-bold text-secondary dark:text-secondary-light">
                    {formatCurrency(calcResult.requiredMonthlyContribution)}
                  </p>
                  <span className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">/mês</span>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
