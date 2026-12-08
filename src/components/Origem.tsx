/** Em todo o app: cobalto é o dinheiro que a pessoa guardou, gema é o rendimento. */
export function Legenda({ guardado = 'Dinheiro que você guardou' }: { guardado?: string }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="h-3 w-3 rounded-[3px] bg-cobalto" />
        {guardado}
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="h-3 w-3 rounded-[3px] border border-[var(--gema-borda)] bg-gema" />
        Rendimento
      </li>
    </ul>
  );
}

/** Barra que divide um total entre o que foi guardado e o que rendeu. */
export function BarraOrigem({ guardado, total }: { guardado: number; total: number }) {
  const parte = total > 0 ? Math.min(100, Math.max(0, (guardado / total) * 100)) : 0;
  return (
    <div aria-hidden="true" className="flex h-3 overflow-hidden rounded-[3px] bg-nevoa">
      <div className="bg-cobalto" style={{ width: `${parte}%` }} />
      {total > guardado && <div className="flex-1 bg-gema" />}
    </div>
  );
}

/** Número que faz parte de uma frase: o que é seu e o que o dinheiro pode render. */
export const SEU = 'whitespace-nowrap font-bold text-cobalto-texto';
export const CHEGA = 'whitespace-nowrap rounded-md bg-gema px-[0.15em] font-bold text-[#14213d]';
