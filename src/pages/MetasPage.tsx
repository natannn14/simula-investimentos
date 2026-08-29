import { Plus } from 'lucide-react';
import { useGoalsStore } from '@/stores';
import { Button } from '@/components/ui';
import { MetasList, MetaForm } from '@/components/metas';

export function MetasPage() {
  const { openMetaModal } = useGoalsStore();

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-primary dark:text-text-dark-primary">
            Metas
          </h1>
          <p className="mt-1 text-sm text-text-secondary dark:text-text-dark-secondary">
            Defina e acompanhe suas metas financeiras
          </p>
        </div>
        <Button onClick={() => openMetaModal()} className="gap-2">
          <Plus size={16} />
          Nova Meta
        </Button>
      </div>

      <MetasList />
      <MetaForm />
    </div>
  );
}
