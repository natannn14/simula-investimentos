import { Legenda } from '@/components/Origem';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import type { ProjectionMonth } from '@/domain/finance/types';
import { porAno, reais } from '@/utils/projecao';

/** Barras empilhadas por ano e a tabela com os mesmos números. */
export function EvolucaoPorAno({ months }: { months: ProjectionMonth[] }) {
  const anos = porAno(months);
  const maior = Math.max(1, ...anos.map((a) => Math.max(a.total, a.guardado)));
  const passo = Math.ceil(anos.length / 10); // evita rótulos sobrepostos em prazos longos

  return (
    <section aria-labelledby="titulo-evolucao" className="space-y-4">
      <h2 id="titulo-evolucao" className="text-xl font-bold">Ano a ano</h2>
      <Legenda />
      <div aria-hidden="true">
        <div className="flex h-56 items-end gap-px border-b-2 border-tinta sm:h-72 sm:gap-1">
          {anos.map((a) => (
            <div key={a.ano} title={`${a.ano}º ano: ${reais(a.total)}`} className="flex h-full min-w-0 flex-1 flex-col justify-end">
              <div className="rounded-t-[5px] bg-gema" style={{ height: `${(Math.max(0, a.rendimento) / maior) * 100}%` }} />
              <div className="bg-cobalto" style={{ height: `${(Math.min(a.guardado, a.total) / maior) * 100}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex gap-px text-xs text-ardosia sm:gap-1">
          {anos.map((a, i) => (
            <span key={a.ano} className="min-w-0 flex-1 overflow-visible whitespace-nowrap text-center">
              {(i + 1) % passo === 0 ? `${a.ano}º` : ''}
            </span>
          ))}
        </div>
      </div>

      <div tabIndex={0} role="region" aria-label="Tabela ano a ano" className="max-h-[32rem] overflow-auto">
        <Table className="[&_td]:px-1 [&_td]:text-right [&_th]:px-1 [&_th]:text-right [&_td:first-child]:text-left [&_th:first-child]:text-left max-sm:text-xs">
          <TableHeader>
            <TableRow>
              <TableHead>Ano</TableHead>
              <TableHead>Você guardou</TableHead>
              <TableHead>Rendimento</TableHead>
              <TableHead>Total</TableHead>
              <TableHead className="max-sm:hidden">Em dinheiro de hoje</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {anos.map((a) => (
              <TableRow key={a.ano}>
                <TableCell>{a.ano}º</TableCell>
                <TableCell>{reais(a.guardado)}</TableCell>
                <TableCell>{reais(a.rendimento)}</TableCell>
                <TableCell className="font-bold">{reais(a.total)}</TableCell>
                <TableCell className="max-sm:hidden">{reais(a.real)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
