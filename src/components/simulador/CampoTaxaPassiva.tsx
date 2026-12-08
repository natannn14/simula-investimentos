import { useState } from 'react';
import { Input } from '@/components/ui';
import { useSimulatorStore } from '@/stores';

/**
 * Texto livre com teclado decimal: um campo numérico controlado perdia o
 * separador no meio da digitação e transformava 0,8 em 8.
 */
export function CampoTaxaPassiva({ className }: { className?: string }) {
  const { taxaRendaPassiva, setTaxaRendaPassiva } = useSimulatorStore();
  const [texto, setTexto] = useState(() => String(taxaRendaPassiva).replace('.', ','));

  return (
    <Input
      id="taxaRendaPassiva"
      type="text"
      inputMode="decimal"
      className={className}
      value={texto}
      onChange={(e) => {
        const digitado = e.target.value;
        if (!/^\d*([.,]\d*)?$/.test(digitado)) return;
        setTexto(digitado);
        setTaxaRendaPassiva(Number(digitado.replace(',', '.')) || 0);
      }}
    />
  );
}
