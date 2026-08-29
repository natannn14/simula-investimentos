import { FileBarChart2 } from 'lucide-react';

export function RelatoriosPage() {
  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-primary dark:text-text-dark-primary">
          Relatórios
        </h1>
        <p className="mt-1 text-sm text-text-secondary dark:text-text-dark-secondary">
          Gere relatórios detalhados do seu portfólio
        </p>
      </div>

      <div className="rounded-xl border bg-card-light p-8 shadow-sm dark:bg-card-dark dark:border-border-dark">
        <div className="flex flex-col items-center justify-center py-12">
          <div className="rounded-full bg-primary/10 dark:bg-blue-400/10 p-4">
            <FileBarChart2 className="h-8 w-8 text-primary dark:text-blue-400" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-primary dark:text-text-dark-primary">
            Relatórios
          </h2>
          <p className="mt-2 text-sm text-text-secondary dark:text-text-dark-secondary">
            Exportação PDF/Excel será implementada em fase posterior
          </p>
        </div>
      </div>
    </div>
  );
}
