import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Button } from '@/components/ui/Button';
import { exitDemo, isDemo } from '@/services/demo';
import { useThemeStore } from '@/stores/useThemeStore';
import { cn } from '@/utils/cn';

export function MainLayout() {
  const { sidebarCollapsed } = useThemeStore();

  return (
    <div className="min-h-screen bg-surface-light dark:bg-surface-dark">
      <Sidebar />
      <main
        className={cn(
          'min-h-screen min-w-0 pb-20 md:pb-0',
          sidebarCollapsed ? 'md:ml-[4.5rem]' : 'md:ml-64'
        )}
      >
        {isDemo() && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-amber-50 px-4 py-2 text-sm text-amber-900 md:px-8 dark:bg-amber-900/30 dark:text-amber-200">
            <span>Demonstração com dados fictícios. Os seus dados não são alterados.</span>
            <Button size="sm" variant="outline" onClick={() => void exitDemo()}>
              Sair da demonstração
            </Button>
          </div>
        )}
        <div className="p-4 md:p-6 lg:p-8">
          <Suspense fallback={<p role="status">Carregando...</p>}>
            <Outlet />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
