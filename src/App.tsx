import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { MainLayout } from '@/components/layout';
import {
  DashboardPage,
  CarteiraPage,
  SimuladorPage,
  MetasPage,
  RelatoriosPage,
  ConfiguracoesPage,
} from '@/pages';

import { Toaster } from '@/components/ui';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/carteira" element={<CarteiraPage />} />
          <Route path="/simulador" element={<SimuladorPage />} />
          <Route path="/metas" element={<MetasPage />} />
          <Route path="/relatorios" element={<RelatoriosPage />} />
          <Route path="/configuracoes" element={<ConfiguracoesPage />} />
        </Route>
      </Routes>
      <Toaster />
    </BrowserRouter>
  );
}

export default App;
