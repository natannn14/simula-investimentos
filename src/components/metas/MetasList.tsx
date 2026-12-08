import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/services/database';
import { useGoalsStore, useToastStore } from '@/stores';
import { Button } from '@/components/ui';
import { SEU } from '@/components/Origem';
import { calculateGoalContribution } from '@/domain/finance/goals';
import { formatCurrency, formatPercent, formatYears } from '@/utils/format';
import { monthsUntil } from '@/domain/goals';
import { AvisoSimulacao } from '@/components/AvisoSimulacao';
import { Pencil, Trash2 } from 'lucide-react';

export function MetasList() {
  const { openMetaModal } = useGoalsStore();
  const { addToast } = useToastStore();
  
  const metas = useLiveQuery(() => db.metas.toArray(), []);

  if (!metas) return <p>Carregando...</p>;

  if (metas.length === 0) {
    return (
      <div className="space-y-3 rounded-[10px] border-2 border-dashed p-6">
        <h2 className="text-xl font-bold">Nenhuma meta definida</h2>
        <p className="max-w-prose text-ardosia">
          Diga quanto quer ter e até quando (uma viagem, a casa, a aposentadoria) para ver quanto guardar por mês.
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
      <ul className="border-t-2 border-tinta">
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
            <li key={meta.id} className="space-y-3 border-b border-nevoa py-6">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-xl font-bold">{meta.nome}</h2>
                  <p className="text-sm text-ardosia">
                    {vencida ? 'Prazo vencido' : `Prazo: ${mesesRestantes} meses (${formatYears(mesesRestantes)})`}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button type="button" aria-label={`Editar a meta ${meta.nome}`} onClick={() => openMetaModal(meta)} className="rounded-md p-2.5 hover:bg-realce">
                    <Pencil size={18} />
                  </button>
                  <button type="button" aria-label={`Excluir a meta ${meta.nome}`} onClick={() => meta.id && handleDelete(meta.id)} className="rounded-md p-2.5 text-negativo hover:bg-realce">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <p className="max-w-[30em] font-titulo text-xl font-medium leading-snug sm:text-2xl sm:leading-snug">
                Guarde <span className={SEU}>{formatCurrency(calcResult.requiredMonthlyContribution)}</span> por mês para chegar a{' '}
                <span className="whitespace-nowrap font-bold">{formatCurrency(meta.valorAlvo)}</span>.
              </p>

              <div>
                <div aria-hidden="true" className="h-3 rounded-[3px] bg-nevoa">
                  <div className="h-3 rounded-[3px] bg-cobalto" style={{ width: `${Math.min(100, progressPercent)}%` }} />
                </div>
                <p className="mt-1 text-sm text-ardosia">
                  Você já tem {formatCurrency(meta.valorAtual)}: <span className="font-bold">{formatPercent(progressPercent / 100)}</span> do valor.
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
