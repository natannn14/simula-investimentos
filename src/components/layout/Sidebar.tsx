import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  TrendingUp,
  Target,
  FileBarChart2,
  Settings,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
} from 'lucide-react';
import { useThemeStore } from '@/stores';
import { cn } from '@/utils';

const navItems = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Carteira', path: '/carteira', icon: Briefcase },
  { label: 'Simulador', path: '/simulador', icon: TrendingUp },
  { label: 'Metas', path: '/metas', icon: Target },
  { label: 'Relatórios', path: '/relatorios', icon: FileBarChart2 },
  { label: 'Configurações', path: '/configuracoes', icon: Settings },
];

export function Sidebar() {
  const { mode, toggleMode, sidebarCollapsed, toggleSidebar } = useThemeStore();

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 flex h-screen flex-col border-r transition-all duration-200 ease-out',
        'bg-sidebar-light border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]-light',
        'dark:bg-sidebar-dark dark:border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]-dark',
        sidebarCollapsed ? 'w-[4.5rem]' : 'w-64'
      )}
    >
      {/* Logo / Header */}
      <div
        className={cn(
          'flex h-16 items-center border-b px-4',
          'border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]-light dark:border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]-dark'
        )}
      >
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-white font-bold text-sm">
            PI
          </div>
          {!sidebarCollapsed && (
            <span className="whitespace-nowrap font-semibold text-sm text-primary dark:text-text-dark-primary">
              Projetor de Investimentos
            </span>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                'hover:bg-primary/5 dark:hover:bg-white/5',
                isActive
                  ? 'bg-secondary/10 text-secondary dark:bg-secondary/20 dark:text-secondary-light'
                  : 'text-text-secondary dark:text-text-dark-secondary'
              )
            }
          >
            <item.icon className="h-5 w-5 shrink-0" />
            {!sidebarCollapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Footer actions */}
      <div
        className={cn(
          'flex flex-col gap-2 border-t p-3',
          'border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]-light dark:border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]-dark'
        )}
      >
        {/* Theme toggle */}
        <button
          onClick={toggleMode}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
            'text-text-secondary hover:bg-primary/5',
            'dark:text-text-dark-secondary dark:hover:bg-white/5'
          )}
          aria-label={mode === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}
        >
          {mode === 'light' ? (
            <Moon className="h-5 w-5 shrink-0" />
          ) : (
            <Sun className="h-5 w-5 shrink-0" />
          )}
          {!sidebarCollapsed && (
            <span>{mode === 'light' ? 'Modo Escuro' : 'Modo Claro'}</span>
          )}
        </button>

        {/* Collapse toggle */}
        <button
          onClick={toggleSidebar}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
            'text-text-secondary hover:bg-primary/5',
            'dark:text-text-dark-secondary dark:hover:bg-white/5'
          )}
          aria-label={sidebarCollapsed ? 'Expandir sidebar' : 'Colapsar sidebar'}
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-5 w-5 shrink-0" />
          ) : (
            <>
              <ChevronLeft className="h-5 w-5 shrink-0" />
              <span>Colapsar</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
