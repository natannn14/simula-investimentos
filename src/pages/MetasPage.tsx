import { Plus } from 'lucide-react';
import { useGoalsStore } from '@/stores';
import { Button } from '@/components/ui';
import { TituloPagina } from '@/components/TituloPagina';
import { MetasList, MetaForm } from '@/components/metas';

export function MetasPage() {
  const { openMetaModal } = useGoalsStore();

  return (
    <div className="space-y-8">
      <TituloPagina titulo="Metas" descricao="Quanto guardar por mês para chegar onde você quer.">
        <Button onClick={() => openMetaModal()}>
          <Plus />
          Nova Meta
        </Button>
      </TituloPagina>

      <MetasList />
      <MetaForm />
    </div>
  );
}
