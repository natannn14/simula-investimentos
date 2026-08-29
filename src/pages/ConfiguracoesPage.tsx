import { Settings } from 'lucide-react';

export function ConfiguracoesPage() {
  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-primary dark:text-text-dark-primary">
          Configurações
        </h1>
        <p className="mt-1 text-sm text-text-secondary dark:text-text-dark-secondary">
          Personalize as configurações do sistema
        </p>
      </div>

      <div className="rounded-xl border bg-card-light p-8 shadow-sm dark:bg-card-dark dark:border-border-dark">
        <div className="flex flex-col items-center justify-center py-12">
          <div className="rounded-full bg-text-secondary/10 p-4">
            <Settings className="h-8 w-8 text-text-secondary dark:text-text-dark-secondary" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-primary dark:text-text-dark-primary">
            Configurações
          </h2>
          <p className="mt-2 text-sm text-text-secondary dark:text-text-dark-secondary">
            Painel de configurações será implementado em fase posterior
          </p>
        </div>
      </div>
    </div>
  );
}
