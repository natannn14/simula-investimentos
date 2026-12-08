import type { ReactNode } from 'react';

/** Aviso exibido junto de qualquer projeção. */
export function AvisoSimulacao({ children }: { children?: ReactNode }) {
  return (
    <p className="max-w-prose border-l-4 border-[var(--gema-borda)] pl-3 text-sm text-ardosia">
      <strong className="text-tinta">Isto é uma simulação, não é recomendação de investimento.</strong> Os valores são estimativas e não há
      garantia de rentabilidade. {children}
    </p>
  );
}
