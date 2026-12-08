import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/services/database";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { totalsByCurrency } from "@/domain/portfolio";
import { formatCurrency, formatPercent } from "@/utils/format";

const COLORS = ['#0F766E', '#2563EB', '#D97706', '#7C3AED', '#DC2626', '#4D7C0F'];

const CLASSES: Record<string, string> = {
  renda_variavel: 'Renda variável',
  renda_fixa: 'Renda fixa',
  multimercado: 'Multimercado',
  cambial: 'Cambial',
  cripto: 'Cripto',
  alternativo: 'Alternativo',
};

export function CarteiraGrafico() {
  const ativos = useLiveQuery(() => db.ativos.filter(a => a.ativo).toArray());

  if (!ativos || ativos.length === 0) return null;

  // Um gráfico por moeda: valores em moedas diferentes não se somam.
  const grupos = totalsByCurrency(ativos).map(({ moeda, atual }) => {
    const porClasse = new Map<string, number>();
    ativos.filter(a => a.moeda === moeda).forEach(a => {
      porClasse.set(a.classe, (porClasse.get(a.classe) || 0) + a.quantidade * a.precoAtual);
    });
    const data = Array.from(porClasse.entries())
      .filter(([, value]) => value > 0)
      .map(([classe, value]) => ({ name: CLASSES[classe] ?? classe, value }));
    return { moeda, total: atual, data };
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Alocação por Classe</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {grupos.map(({ moeda, total, data }) => (
          <div key={moeda}>
            {grupos.length > 1 && <p className="text-sm font-medium">Ativos em {moeda}</p>}
            <div className="h-44 w-full" aria-hidden="true">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data} dataKey="value" outerRadius="90%" innerRadius="55%">
                    {data.map((slice, index) => (
                      <Cell key={slice.name} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(Number(value), moeda)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="mt-2 space-y-1 text-sm">
              {data.map((slice, index) => (
                <li key={slice.name} className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: COLORS[index % COLORS.length] }} />
                  <span className="flex-1">{slice.name}</span>
                  <span className="tabular-nums">{formatPercent(total > 0 ? slice.value / total : 0)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
