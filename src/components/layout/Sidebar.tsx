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
import { useThemeStore } from '@/stores/useThemeStore';
import { cn } from '@/utils/cn';

const navItems = [
  { label: 'Início', path: '/', icon: LayoutDashboard },
  { label: 'Carteira', path: '/carteira', icon: Briefcase },
  { label: 'Simulador', path: '/simulador', icon: TrendingUp },
  { label: 'Metas', path: '/metas', icon: Target },
  { label: 'Relatórios', path: '/relatorios', icon: FileBarChart2 },
  { label: 'Configurações', path: '/configuracoes', icon: Settings },
];

const item = 'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-primary/5 dark:hover:bg-white/5';
const muted = 'text-text-secondary dark:text-text-dark-secondary';

/** Barra lateral no computador; barra inferior só com ícones no celular. */
export function Sidebar() {
  const { mode, toggleMode, sidebarCollapsed, toggleSidebar } = useThemeStore();
  const label = sidebarCollapsed ? 'sr-only' : 'sr-only md:not-sr-only';
  const themeLabel = mode === 'light' ? 'Modo Escuro' : 'Modo Claro';

  return (
    <aside
      className={cn(
        'fixed inset-x-0 bottom-0 z-40 flex h-16 items-center border-t bg-sidebar-light dark:bg-sidebar-dark',
        'md:inset-y-0 md:right-auto md:h-screen md:flex-col md:items-stretch md:border-t-0 md:border-r',
        sidebarCollapsed ? 'md:w-[4.5rem]' : 'md:w-64'
      )}
    >
      <div className="hidden h-16 items-center border-b px-4 md:flex">
        <div className="flex items-center gap-3 overflow-hidden">
          <div aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-white font-bold text-sm">
            SI
          </div>
          {!sidebarCollapsed && (
            <span className="whitespace-nowrap font-semibold text-sm text-primary dark:text-text-dark-primary">
              Simula Investimentos
            </span>
          )}
        </div>
      </div>

      <nav aria-label="Principal" className="flex flex-1 justify-around md:block md:space-y-1 md:overflow-y-auto md:px-3 md:py-4">
        {navItems.map((nav) => (
          <NavLink
            key={nav.path}
            to={nav.path}
            title={nav.label}
            className={({ isActive }) =>
              cn(item, isActive ? 'bg-secondary/10 text-secondary dark:bg-secondary/20 dark:text-secondary-light' : muted)
            }
          >
            <nav.icon aria-hidden="true" className="h-5 w-5 shrink-0" />
            <span className={label}>{nav.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="flex gap-2 md:flex-col md:border-t md:p-3">
        <button type="button" onClick={toggleMode} title={themeLabel} className={cn(item, muted)}>
          {mode === 'light' ? <Moon aria-hidden="true" className="h-5 w-5 shrink-0" /> : <Sun aria-hidden="true" className="h-5 w-5 shrink-0" />}
          <span className={label}>{themeLabel}</span>
        </button>
        <button type="button" onClick={toggleSidebar} className={cn(item, muted, 'hidden md:flex')}>
          {sidebarCollapsed ? <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0" /> : <ChevronLeft aria-hidden="true" className="h-5 w-5 shrink-0" />}
          <span className={sidebarCollapsed ? 'sr-only' : undefined}>{sidebarCollapsed ? 'Expandir' : 'Colapsar'}</span>
        </button>
      </div>
    </aside>
  );
}
