import { lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { Toaster } from '@/components/ui/Toast';
import { ErrorBoundary } from '@/components/ErrorBoundary';

// Cada página é baixada só quando é aberta.
const DashboardPage = lazy(() => import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const CarteiraPage = lazy(() => import('@/pages/CarteiraPage').then((m) => ({ default: m.CarteiraPage })));
const SimuladorPage = lazy(() => import('@/pages/SimuladorPage').then((m) => ({ default: m.SimuladorPage })));
const MetasPage = lazy(() => import('@/pages/MetasPage').then((m) => ({ default: m.MetasPage })));
const RelatoriosPage = lazy(() => import('@/pages/RelatoriosPage').then((m) => ({ default: m.RelatoriosPage })));
const ConfiguracoesPage = lazy(() => import('@/pages/ConfiguracoesPage').then((m) => ({ default: m.ConfiguracoesPage })));
const NaoEncontradaPage = lazy(() => import('@/pages/NaoEncontradaPage').then((m) => ({ default: m.NaoEncontradaPage })));

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/carteira" element={<CarteiraPage />} />
            <Route path="/simulador" element={<SimuladorPage />} />
            <Route path="/metas" element={<MetasPage />} />
            <Route path="/relatorios" element={<RelatoriosPage />} />
            <Route path="/configuracoes" element={<ConfiguracoesPage />} />
            <Route path="*" element={<NaoEncontradaPage />} />
          </Route>
        </Routes>
        <Toaster />
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
