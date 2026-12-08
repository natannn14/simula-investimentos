import { Label } from '@/components/ui';
import { calculatePassiveIncome } from '@/domain/finance/projection';
import { useSimulatorStore } from '@/stores';
import { formatCurrency } from '@/utils/format';
import { CampoTaxaPassiva } from './CampoTaxaPassiva';

export function RendaPassiva({ nominal, real, base }: { nominal: number; real: number; base: string }) {
  const taxa = useSimulatorStore((s) => s.taxaRendaPassiva) / 100;

  return (
    <section aria-labelledby="titulo-renda" className="space-y-3 border-t border-nevoa pt-6">
      <h2 id="titulo-renda" className="text-xl font-bold">Renda por mês no fim do prazo</h2>
      <div className="flex flex-wrap items-center gap-2">
        <Label htmlFor="taxaRendaPassiva">Taxa Mensal:</Label>
        <div className="relative w-28">
          <CampoTaxaPassiva className="pr-8 text-right" />
          <span aria-hidden="true" className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-ardosia">%</span>
        </div>
      </div>
      <p>
        Retirando essa taxa {base}, seriam <strong>{formatCurrency(nominal * taxa)}</strong> por mês, que compram o mesmo que{' '}
        <strong>{formatCurrency(calculatePassiveIncome(real, taxa))}</strong> hoje.
      </p>
    </section>
  );
}
