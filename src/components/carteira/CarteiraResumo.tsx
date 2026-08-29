import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/services/database";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatCurrency, formatPercent } from "@/utils/format";

export function CarteiraResumo() {
  const ativos = useLiveQuery(() => db.ativos.toArray());

  if (!ativos) return null;

  const ativosFiltrados = ativos.filter(a => a.ativo);
  const totalInvestido = ativosFiltrados.reduce((acc, a) => acc + (a.quantidade * a.precoMedio), 0);
  const totalAtual = ativosFiltrados.reduce((acc, a) => acc + (a.quantidade * a.precoAtual), 0);
  
  const lucro = totalAtual - totalInvestido;
  const rentabilidade = totalInvestido > 0 ? (lucro / totalInvestido) : 0;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Patrimônio Atual</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatCurrency(totalAtual)}</div>
          <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mt-1">
            Total investido: {formatCurrency(totalInvestido)}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Resultado</CardTitle>
        </CardHeader>
        <CardContent>
          <div className={`text-2xl font-bold ${lucro >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {lucro > 0 ? '+' : ''}{formatCurrency(lucro)}
          </div>
          <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mt-1">
            {formatPercent(rentabilidade)} de rentabilidade global
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Ativos Cadastrados</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{ativosFiltrados.length}</div>
          <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mt-1">
            {ativos.length - ativosFiltrados.length} inativos
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">Ativa</div>
          <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] mt-1">
            Carteira consolidada
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
