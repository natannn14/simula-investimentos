import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/services/database";
import { totalsByCurrency } from "@/domain/portfolio";
import { formatCurrency, formatPercent } from "@/utils/format";
import { CLASSE_ATIVO_LABELS } from "@/utils/labels";
import type { ClasseAtivo } from "@/types";

export function CarteiraGrafico() {
  const ativos = useLiveQuery(() => db.ativos.filter(a => a.ativo).toArray());

  if (!ativos || ativos.length === 0) return null;

  // Uma lista por moeda: valores em moedas diferentes não se somam.
  const grupos = totalsByCurrency(ativos).map(({ moeda, atual }) => {
    const porClasse = new Map<ClasseAtivo, number>();
    ativos.filter(a => a.moeda === moeda).forEach(a => {
      porClasse.set(a.classe, (porClasse.get(a.classe) || 0) + a.quantidade * a.precoAtual);
    });
    const classes = [...porClasse].filter(([, valor]) => valor > 0).sort((a, b) => b[1] - a[1]);
    return { moeda, total: atual, classes };
  });

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold">Divisão por classe</h2>
      {grupos.map(({ moeda, total, classes }) => (
        <div key={moeda}>
          {grupos.length > 1 && <h3 className="mb-2 font-bold">Ativos em {moeda}</h3>}
          <ul className="space-y-3">
            {classes.map(([classe, valor]) => {
              const parte = total > 0 ? valor / total : 0;
              return (
                <li key={classe}>
                  <div className="flex flex-wrap justify-between gap-x-3 text-sm">
                    <span>{CLASSE_ATIVO_LABELS[classe]}</span>
                    <span className="tabular-nums">{formatCurrency(valor, moeda)} ({formatPercent(parte)})</span>
                  </div>
                  <div aria-hidden="true" className="mt-1 h-2 rounded-[3px] bg-nevoa">
                    <div className="h-2 rounded-[3px] bg-ardosia" style={{ width: `${parte * 100}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
