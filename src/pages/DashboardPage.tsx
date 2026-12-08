import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { AvisoSimulacao } from '@/components/AvisoSimulacao';
import { CarteiraGrafico } from '@/components/carteira/CarteiraGrafico';
import { Apresentacao } from '@/components/dashboard/Apresentacao';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { totalsByCurrency } from '@/domain/portfolio';
import { db } from '@/services/database';
import { formatCurrency, formatPercent } from '@/utils/format';

const secundario = 'text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]';

export function DashboardPage() {
  const ativos = useLiveQuery(() => db.ativos.toArray());
  const metas = useLiveQuery(() => db.metas.toArray());

  if (!ativos || !metas) return <p role="status">Carregando...</p>;
  if (ativos.length === 0) return <Apresentacao />;

  const emCarteira = ativos.filter((a) => a.ativo);
  const metasAtivas = metas.filter((m) => m.status === 'ativa').length;

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">Início</h1>
          <p className={secundario}>Resumo da sua carteira</p>
        </div>
        <Button asChild>
          <Link to="/simulador">Simular o futuro</Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {totalsByCurrency(emCarteira).map(({ moeda, investido, atual }) => (
          <Card key={moeda} className="p-5">
            <p className={secundario}>Patrimônio em {moeda}</p>
            <p className="mt-2 text-2xl font-bold tabular-nums">{formatCurrency(atual, moeda)}</p>
            <p className={secundario}>
              {formatPercent(investido > 0 ? atual / investido - 1 : 0)} sobre o valor investido
            </p>
          </Card>
        ))}
        <Card className="p-5">
          <p className={secundario}>Ativos na carteira</p>
          <p className="mt-2 text-2xl font-bold">{emCarteira.length}</p>
          <Link to="/carteira" className="text-sm underline underline-offset-4">Abrir carteira</Link>
        </Card>
        <Card className="p-5">
          <p className={secundario}>Metas ativas</p>
          <p className="mt-2 text-2xl font-bold">{metasAtivas}</p>
          <Link to="/metas" className="text-sm underline underline-offset-4">Ver metas</Link>
        </Card>
      </div>

      <div className="max-w-md">
        <CarteiraGrafico />
      </div>

      <AvisoSimulacao />
    </div>
  );
}
