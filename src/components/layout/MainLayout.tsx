import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { useThemeStore } from '@/stores';
import { cn } from '@/utils';

export function MainLayout() {
  const { sidebarCollapsed } = useThemeStore();

  return (
    <div className="min-h-screen bg-surface-light dark:bg-surface-dark transition-colors duration-200">
      <Sidebar />
      <main
        className={cn(
          'min-h-screen transition-all duration-200 ease-out',
          sidebarCollapsed ? 'ml-[4.5rem]' : 'ml-64'
        )}
      >
        <div className="p-6 lg:p-8">
          <Suspense fallback={<p role="status">Carregando...</p>}>
            <Outlet />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
