import type { ReactNode } from 'react';

/** Aviso exibido junto de qualquer projeção. */
export function AvisoSimulacao({ children }: { children?: ReactNode }) {
  return (
    <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
      <strong>Isto é uma simulação, não é recomendação de investimento.</strong> Os valores são estimativas e não há garantia de
      rentabilidade. {children}
    </p>
  );
}
