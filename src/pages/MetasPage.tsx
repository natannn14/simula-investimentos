import { Target } from 'lucide-react';

export function MetasPage() {
  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-primary dark:text-text-dark-primary">
          Metas
        </h1>
        <p className="mt-1 text-sm text-text-secondary dark:text-text-dark-secondary">
          Defina e acompanhe suas metas financeiras
        </p>
      </div>

      <div className="rounded-xl border bg-card-light p-8 shadow-sm dark:bg-card-dark dark:border-border-dark">
        <div className="flex flex-col items-center justify-center py-12">
          <div className="rounded-full bg-secondary/10 p-4">
            <Target className="h-8 w-8 text-secondary" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-primary dark:text-text-dark-primary">
            Metas Financeiras
          </h2>
          <p className="mt-2 text-sm text-text-secondary dark:text-text-dark-secondary">
            Gerenciamento de metas será implementado em fase posterior
          </p>
        </div>
      </div>
    </div>
  );
}
