import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useThemeStore } from '@/stores/useThemeStore';
import { cn } from '@/utils/cn';

const paginas = [
  { rotulo: 'Início', caminho: '/' },
  { rotulo: 'Simulador', caminho: '/simulador' },
  { rotulo: 'Carteira', caminho: '/carteira' },
  { rotulo: 'Metas', caminho: '/metas' },
  { rotulo: 'Relatórios', caminho: '/relatorios' },
  { rotulo: 'Configurações', caminho: '/configuracoes' },
];

const botao = 'flex h-11 min-w-11 items-center justify-center gap-2 rounded-[10px] px-2 hover:bg-realce';

/** Navegação no topo; no celular, as páginas ficam atrás do botão Menu. */
export function Cabecalho() {
  const { mode, toggleMode } = useThemeStore();
  const [aberto, setAberto] = useState(false);
  const tema = mode === 'light' ? 'Usar tema escuro' : 'Usar tema claro';

  return (
    <header className="border-b-2 border-tinta">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-1 px-4 py-2 sm:px-8 lg:gap-x-6 lg:py-3">
        <Link to="/" className="mr-auto font-titulo text-lg font-bold sm:text-xl" onClick={() => setAberto(false)}>
          Simula Investimentos
        </Link>

        <button type="button" onClick={toggleMode} title={tema} aria-label={tema} className={cn(botao, 'lg:order-last')}>
          {mode === 'light' ? <Moon aria-hidden="true" className="h-5 w-5" /> : <Sun aria-hidden="true" className="h-5 w-5" />}
        </button>
        <button type="button" onClick={() => setAberto(!aberto)} aria-expanded={aberto} aria-controls="paginas" className={cn(botao, 'lg:hidden')}>
          {aberto ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />}
          Menu
        </button>

        <nav id="paginas" aria-label="Principal" className={cn('w-full lg:flex lg:w-auto lg:gap-6', aberto ? 'block py-2' : 'hidden')}>
          {paginas.map((pagina) => (
            <NavLink
              key={pagina.caminho}
              to={pagina.caminho}
              onClick={() => setAberto(false)}
              className={({ isActive }) =>
                cn(
                  'block border-b-[3px] py-2 lg:py-1',
                  isActive ? 'border-cobalto font-bold' : 'border-transparent hover:border-nevoa',
                )
              }
            >
              {pagina.rotulo}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
