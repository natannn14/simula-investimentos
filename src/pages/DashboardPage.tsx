import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { AvisoSimulacao } from '@/components/AvisoSimulacao';
import { CarteiraGrafico } from '@/components/carteira/CarteiraGrafico';
import { Apresentacao } from '@/components/dashboard/Apresentacao';
import { BarraOrigem, CHEGA, Legenda, SEU } from '@/components/Origem';
import { Button } from '@/components/ui/Button';
import { totalsByCurrency } from '@/domain/portfolio';
import { db } from '@/services/database';
import { formatCurrency, formatPercent } from '@/utils/format';

export function DashboardPage() {
  const ativos = useLiveQuery(() => db.ativos.toArray());
  const metas = useLiveQuery(() => db.metas.toArray());

  if (!ativos || !metas) return <p role="status">Carregando...</p>;
  if (ativos.length === 0) return <Apresentacao />;

  const emCarteira = ativos.filter((a) => a.ativo);
  const metasAtivas = metas.filter((m) => m.status === 'ativa').length;

  return (
    <div className="space-y-12">
      <div className="space-y-6">
        <h1 className="sr-only">Início</h1>
        {totalsByCurrency(emCarteira).map(({ moeda, investido, atual }) => (
          <div key={moeda} className="space-y-3">
            <p className="max-w-[24em] font-titulo text-2xl font-medium leading-snug sm:text-4xl sm:leading-snug">
              Sua carteira em {moeda} vale <span className={CHEGA}>{formatCurrency(atual, moeda)}</span>, e você pôs{' '}
              <span className={SEU}>{formatCurrency(investido, moeda)}</span> nela.
            </p>
            <BarraOrigem guardado={investido} total={atual} />
            <p className="text-ardosia">
              {formatPercent(investido > 0 ? atual / investido - 1 : 0)} sobre o valor investido
            </p>
          </div>
        ))}
        <Legenda guardado="Dinheiro que você investiu" />
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <Button size="lg" asChild>
          <Link to="/simulador">Simular o futuro</Link>
        </Button>
        <Link to="/carteira" className="py-2 underline underline-offset-4">
          Abrir carteira ({emCarteira.length} {emCarteira.length === 1 ? 'ativo' : 'ativos'})
        </Link>
        <Link to="/metas" className="py-2 underline underline-offset-4">
          Ver metas ({metasAtivas} {metasAtivas === 1 ? 'ativa' : 'ativas'})
        </Link>
      </div>

      <div className="max-w-xl">
        <CarteiraGrafico />
      </div>

      <AvisoSimulacao />
    </div>
  );
}
