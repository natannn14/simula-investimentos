import { Legenda } from '@/components/Origem';
import type { ProjectionMonth } from '@/domain/finance/types';
import { reais } from '@/utils/projecao';

/** Cada quadrado é um mês; a parte amarela é quanto do saldo já era rendimento. */
export function MapaDeMeses({ months }: { months: ProjectionMonth[] }) {
  const anos = Array.from({ length: Math.ceil(months.length / 12) }, (_, i) => months.slice(i * 12, i * 12 + 12));

  return (
    <section aria-labelledby="titulo-mapa" className="space-y-3">
      <h2 id="titulo-mapa" className="text-2xl font-bold">Cada quadrado é um mês guardado</h2>
      <Legenda />
      {/* subgrid: a coluna dos valores cresce com o maior número e os quadrados continuam alinhados */}
      <ol className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-2 gap-y-1 sm:gap-x-3">
        {anos.map((meses, i) => (
          <li key={i} className="col-span-3 grid grid-cols-subgrid items-center">
            <span className="text-sm text-ardosia">{i + 1}º<span className="sr-only"> ano</span></span>
            <span aria-hidden="true" className="grid grid-cols-12 gap-0.5 sm:gap-1">
              {meses.map((mes) => {
                const rendimento = mes.endingValue > 0 ? Math.max(0, 1 - mes.capitalContributed / mes.endingValue) * 100 : 0;
                return (
                  <i
                    key={mes.month}
                    data-mes={mes.month}
                    className="h-4 rounded-[3px] sm:h-5"
                    style={{ background: `linear-gradient(to top, var(--gema) ${rendimento}%, var(--cobalto) ${rendimento}%)` }}
                  />
                );
              })}
            </span>
            <b className="text-right font-titulo text-sm tabular-nums sm:text-base">{reais(meses[meses.length - 1].endingValue)}</b>
          </li>
        ))}
      </ol>
    </section>
  );
}
