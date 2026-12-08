import { PlayCircle } from 'lucide-react';
import { AvisoSimulacao } from '@/components/AvisoSimulacao';
import { Button } from '@/components/ui/Button';
import { calculateProjection } from '@/domain/finance/projection';
import { startDemo } from '@/services/demo';
import { formatCurrency } from '@/utils/format';

const REPOSITORIO = 'https://github.com/natannn14/simula-investimentos';

// Exemplo calculado pelo mesmo motor do simulador (retorno fixo).
const APORTE = 500;
const exemplo = calculateProjection({
  initialValue: 0,
  monthlyContribution: APORTE,
  annualReturnRate: 0.1,
  annualInflationRate: 0.045,
  horizonMonths: 120,
  isTaxExempt: true,
}).summary;

const reais = (valor: number) => formatCurrency(Math.round(valor)).replace(/,00$/, '');

export function Apresentacao() {
  const linhas = [
    { rotulo: 'Você guarda', valor: exemplo.totalContributed, cor: 'bg-slate-400' },
    { rotulo: 'Pode virar, em dinheiro de hoje', valor: exemplo.finalValueReal, cor: 'bg-secondary' },
    { rotulo: 'Pode virar, no valor da época', valor: exemplo.finalValueNominal, cor: 'bg-[var(--color-chart-primary)]' },
  ];

  return (
    <div className="animate-fade-in mx-auto grid max-w-5xl gap-10 py-4 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:py-12">
      <div className="space-y-6">
        <h1 className="text-3xl font-bold leading-tight tracking-tight text-balance lg:text-4xl">
          Veja quanto o que você guarda por mês pode virar em alguns anos
        </h1>
        <p className="max-w-prose text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
          O Simula Investimentos também organiza a carteira e calcula quanto guardar para cada meta. Os cadastros ficam
          salvos neste navegador, sem criar conta.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg" onClick={() => void startDemo()}>
            <PlayCircle aria-hidden="true" />
            Ver demonstração
          </Button>
          <Button size="lg" variant="outline" asChild>
            <a href={REPOSITORIO} target="_blank" rel="noopener noreferrer">
              Ver código
            </a>
          </Button>
        </div>
        <AvisoSimulacao />
      </div>

      <figure className="rounded-xl border bg-card p-6">
        <figcaption className="text-sm font-medium">
          Exemplo: {reais(APORTE)} por mês durante 10 anos
        </figcaption>
        <dl className="mt-5 space-y-4">
          {linhas.map(({ rotulo, valor, cor }) => (
            <div key={rotulo}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <dt className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">{rotulo}</dt>
                <dd className="text-xl font-bold tabular-nums">{reais(valor)}</dd>
              </div>
              <div className="mt-1 h-2 rounded-full bg-muted" aria-hidden="true">
                <div className={`h-2 rounded-full ${cor}`} style={{ width: `${(valor / exemplo.finalValueNominal) * 100}%` }} />
              </div>
            </div>
          ))}
        </dl>
        <p className="mt-5 text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
          Supõe retorno de 10% ao ano e inflação de 4,5% ao ano, sem impostos nem taxas.
        </p>
      </figure>
    </div>
  );
}
