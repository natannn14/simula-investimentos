import {
  LayoutDashboard,
  TrendingUp,
  Briefcase,
  Target,
} from 'lucide-react';

export function DashboardPage() {
  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-primary dark:text-text-dark-primary">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-text-secondary dark:text-text-dark-secondary">
          Visão geral do seu portfólio de investimentos
        </p>
      </div>

      {/* Placeholder cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            title: 'Patrimônio Total',
            value: 'R$ —',
            icon: LayoutDashboard,
            color: 'text-secondary',
            bg: 'bg-secondary/10',
          },
          {
            title: 'Rentabilidade',
            value: '— %',
            icon: TrendingUp,
            color: 'text-accent',
            bg: 'bg-accent/10',
          },
          {
            title: 'Ativos',
            value: '—',
            icon: Briefcase,
            color: 'text-primary dark:text-blue-400',
            bg: 'bg-primary/10 dark:bg-blue-400/10',
          },
          {
            title: 'Metas Ativas',
            value: '—',
            icon: Target,
            color: 'text-secondary',
            bg: 'bg-secondary/10',
          },
        ].map((card) => (
          <div
            key={card.title}
            className="rounded-xl border bg-card-light p-5 shadow-sm transition-shadow hover:shadow-md dark:bg-card-dark dark:border-border-dark"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-text-secondary dark:text-text-dark-secondary">
                {card.title}
              </p>
              <div className={`rounded-lg p-2 ${card.bg}`}>
                <card.icon className={`h-4 w-4 ${card.color}`} />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-primary dark:text-text-dark-primary">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Placeholder chart area */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="col-span-2 rounded-xl border bg-card-light p-6 shadow-sm dark:bg-card-dark dark:border-border-dark">
          <h2 className="text-lg font-semibold text-primary dark:text-text-dark-primary">
            Evolução Patrimonial
          </h2>
          <div className="mt-4 flex h-64 items-center justify-center rounded-lg border-2 border-dashed border-border-light dark:border-border-dark">
            <p className="text-sm text-text-secondary dark:text-text-dark-secondary">
              Gráfico será implementado em fase posterior
            </p>
          </div>
        </div>
        <div className="rounded-xl border bg-card-light p-6 shadow-sm dark:bg-card-dark dark:border-border-dark">
          <h2 className="text-lg font-semibold text-primary dark:text-text-dark-primary">
            Alocação por Classe
          </h2>
          <div className="mt-4 flex h-64 items-center justify-center rounded-lg border-2 border-dashed border-border-light dark:border-border-dark">
            <p className="text-sm text-text-secondary dark:text-text-dark-secondary">
              Gráfico será implementado em fase posterior
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
