import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Cabecalho } from './Cabecalho';
import { Button } from '@/components/ui/Button';
import { exitDemo, isDemo } from '@/services/demo';

const REPOSITORIO = 'https://github.com/natannn14/simula-investimentos';

export function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Cabecalho />
      {isDemo() && (
        <div className="bg-gema text-[#14213d]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm sm:px-8">
            <span className="font-bold">Demonstração com dados fictícios. Os seus dados não são alterados.</span>
            <Button size="sm" variant="outline" className="border-[#14213d] hover:bg-white/40 hover:text-[#14213d]" onClick={() => void exitDemo()}>
              Sair da demonstração
            </Button>
          </div>
        </div>
      )}
      <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-8 sm:px-8 lg:py-12">
        <Suspense fallback={<p role="status">Carregando...</p>}>
          <Outlet />
        </Suspense>
      </main>
      <footer className="border-t border-nevoa">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-sm text-ardosia sm:px-8">
          <p>Os cadastros ficam salvos neste navegador, sem criar conta.</p>
          <a href={REPOSITORIO} target="_blank" rel="noopener noreferrer" className="py-2 underline underline-offset-4 hover:text-tinta">
            Ver código
          </a>
        </div>
      </footer>
    </div>
  );
}
