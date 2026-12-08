import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/services/database';
import { useSimulatorStore } from '@/stores';
import { Card, Button } from '@/components/ui';
import { formatCurrency, formatYears } from '@/utils/format';
import { Trash2 } from 'lucide-react';

import { calculatePassiveIncome } from '@/domain/finance/projection';

export function SimuladorComparacao() {
  const { simulacoesSelecionadas, toggleSimulacaoSelecionada, clearSimulacoesSelecionadas, taxaRendaPassiva } = useSimulatorStore();
  
  const todasSimulacoes = useLiveQuery(() => db.simulacoes.toArray(), []);
  
  if (!todasSimulacoes || todasSimulacoes.length === 0) {
    return (
      <div className="rounded-[10px] border-2 border-dashed p-6">
        <p className="mb-2 font-bold">
          Você ainda não salvou nenhuma simulação.
        </p>
        <p className="text-sm text-ardosia">
          Crie e salve simulações na aba "Nova Simulação" para compará-las aqui.
        </p>
      </div>
    );
  }

  const handleDelete = async (id: number) => {
    if (confirm('Tem certeza que deseja excluir esta simulação?')) {
      await db.simulacoes.delete(id);
      if (simulacoesSelecionadas.includes(id)) {
        toggleSimulacaoSelecionada(id);
      }
    }
  };

  const simsToCompare = todasSimulacoes.filter(s => s.id && simulacoesSelecionadas.includes(s.id));
  const baseSim = simsToCompare[0]; // Primeira selecionada atua como base

  const calculateDiffAbsolute = (current: number, base: number) => current - base;
  const calculateDiffPercent = (current: number, base: number) => {
    if (base === 0) return current > 0 ? 100 : 0;
    return ((current - base) / base) * 100;
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-tinta mb-3">
          Simulações Salvas
        </h3>
        <p className="text-sm text-ardosia mb-4">
          Selecione até 3 simulações para comparar os resultados lado a lado. A primeira selecionada será a base de comparação.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {todasSimulacoes.map((sim) => {
            const isSelected = sim.id && simulacoesSelecionadas.includes(sim.id);
            return (
              <Card 
                key={sim.id}
                className={`p-4 ${isSelected ? 'border-cobalto-texto ring-2 ring-cobalto-texto' : ''}`}
              >
                <div className="flex justify-between items-start mb-2">
                  <h4 className="min-w-0 truncate pt-2 font-bold" title={sim.nome}>
                    {sim.nome}
                    {sim.id === baseSim?.id && <span className="ml-2 text-xs bg-realce text-tinta px-1.5 py-0.5 rounded">Base</span>}
                  </h4>
                  <div className="flex gap-1">
                    <button 
                      className="rounded-md p-2.5 hover:bg-realce"
                      onClick={async () => {
                        if (sim.id) {
                          const { exportSimulationToPDF } = await import('@/services/reports/pdf');
                          await exportSimulationToPDF(sim.id);
                        }
                      }}
                      title="Exportar PDF"
                      aria-label={`Exportar ${sim.nome} em PDF`}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><path d="M12 18v-6"></path><path d="m9 15 3 3 3-3"></path></svg>
                    </button>
                    <button 
                      className="rounded-md p-2.5 text-negativo hover:bg-realce"
                      onClick={() => {
                        if (sim.id) handleDelete(sim.id);
                      }}
                      title="Excluir simulação"
                      aria-label={`Excluir ${sim.nome}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                
                {sim.resultados && (
                  <div className="space-y-1 text-sm mt-4">
                    <div className="flex justify-between">
                      <span className="text-ardosia">Patrimônio:</span>
                      <span className="font-bold">{formatCurrency(sim.resultados.finalValueNominal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ardosia">Aportado:</span>
                      <span>{formatCurrency(sim.resultados.totalContributed)}</span>
                    </div>
                  </div>
                )}
                <Button
                  variant={isSelected ? 'default' : 'outline'}
                  size="sm"
                  className="mt-4 w-full"
                  aria-pressed={Boolean(isSelected)}
                  aria-label={`Comparar ${sim.nome}`}
                  onClick={() => sim.id && toggleSimulacaoSelecionada(sim.id)}
                >
                  {isSelected ? 'Na comparação' : 'Comparar'}
                </Button>
              </Card>
            );
          })}
        </div>
      </div>

      {simsToCompare.length > 0 && (
        <div className="mt-8 pt-8 border-t border-nevoa">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-tinta">
              Comparação ({simsToCompare.length})
            </h3>
            <Button variant="outline" size="sm" onClick={clearSimulacoesSelecionadas}>
              Limpar Seleção
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-sm text-left">
              <thead className="border-b-2 border-tinta">
                <tr>
                  <th className="px-4 py-3">Medida</th>
                  {simsToCompare.map((sim, i) => (
                    <th key={sim.id} className="px-4 py-3">
                      {sim.nome} {i === 0 && '(Base)'}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-nevoa">
                {/* Parâmetros */}
                <tr className="bg-realce"><td colSpan={simsToCompare.length + 1} className="px-4 py-2 font-semibold">Parâmetros</td></tr>
                <tr>
                  <td className="px-4 py-3 font-medium">Horizonte</td>
                  {simsToCompare.map(sim => <td key={sim.id} className="px-4 py-3">{sim.parametros.horizonte} meses ({formatYears(sim.parametros.horizonte)})</td>)}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">Aporte Mensal</td>
                  {simsToCompare.map(sim => <td key={sim.id} className="px-4 py-3">{formatCurrency(sim.parametros.aporteMensal)}</td>)}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">Retorno Anual</td>
                  {simsToCompare.map(sim => <td key={sim.id} className="px-4 py-3">{sim.tipo === 'monte_carlo' ? 'Monte Carlo' : `${sim.parametros.taxaRetornoAnual.toLocaleString('pt-BR')}%`}</td>)}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">Inflação Anual</td>
                  {simsToCompare.map(sim => <td key={sim.id} className="px-4 py-3">{sim.parametros.taxaInflacao.toLocaleString('pt-BR')}%</td>)}
                </tr>
                
                {/* Resultados */}
                <tr className="bg-realce"><td colSpan={simsToCompare.length + 1} className="px-4 py-2 font-semibold">Resultados</td></tr>
                <tr>
                  <td className="px-4 py-3 font-medium">Total Aportado</td>
                  {simsToCompare.map(sim => <td key={sim.id} className="px-4 py-3">{formatCurrency(sim.resultados?.totalContributed || 0)}</td>)}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">Patrimônio Nominal</td>
                  {simsToCompare.map(sim => <td key={sim.id} className="px-4 py-3 font-bold text-tinta">{formatCurrency(sim.resultados?.finalValueNominal || 0)}</td>)}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">Patrimônio Real</td>
                  {simsToCompare.map(sim => <td key={sim.id} className="px-4 py-3 font-bold">{formatCurrency(sim.resultados?.finalValueReal || 0)}</td>)}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">Renda Passiva Real ({taxaRendaPassiva.toLocaleString('pt-BR')}% ao mês)</td>
                  {simsToCompare.map(sim => <td key={sim.id} className="px-4 py-3 font-bold">
                    {formatCurrency(calculatePassiveIncome(sim.resultados?.finalValueReal || 0, taxaRendaPassiva / 100))}
                  </td>)}
                </tr>
                <tr>
                  <td className="px-4 py-3 font-medium">Rentabilidade Real</td>
                  {simsToCompare.map(sim => <td key={sim.id} className="px-4 py-3">{(sim.resultados?.realReturnPercent || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%</td>)}
                </tr>
                
                {/* Diferenças */}
                {simsToCompare.length > 1 && (
                  <>
                    <tr className="bg-realce"><td colSpan={simsToCompare.length + 1} className="px-4 py-2 font-semibold">Diferença vs. Base</td></tr>
                    <tr>
                      <td className="px-4 py-3 font-medium">Patrimônio Nominal</td>
                      {simsToCompare.map((sim, i) => {
                        if (i === 0) return <td key={sim.id} className="px-4 py-3">-</td>;
                        const diffAbs = calculateDiffAbsolute(sim.resultados?.finalValueNominal || 0, baseSim.resultados?.finalValueNominal || 0);
                        const diffPct = calculateDiffPercent(sim.resultados?.finalValueNominal || 0, baseSim.resultados?.finalValueNominal || 0);
                        return (
                          <td key={sim.id} className={`px-4 py-3 ${diffAbs >= 0 ? 'text-positivo' : 'text-negativo'}`}>
                            {diffAbs > 0 ? '+' : ''}{formatCurrency(diffAbs)} <br/>
                            <span className="text-xs">({diffPct > 0 ? '+' : ''}{diffPct.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%)</span>
                          </td>
                        );
                      })}
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium">Patrimônio Real</td>
                      {simsToCompare.map((sim, i) => {
                        if (i === 0) return <td key={sim.id} className="px-4 py-3">-</td>;
                        const diffAbs = calculateDiffAbsolute(sim.resultados?.finalValueReal || 0, baseSim.resultados?.finalValueReal || 0);
                        const diffPct = calculateDiffPercent(sim.resultados?.finalValueReal || 0, baseSim.resultados?.finalValueReal || 0);
                        return (
                          <td key={sim.id} className={`px-4 py-3 ${diffAbs >= 0 ? 'text-positivo' : 'text-negativo'}`}>
                            {diffAbs > 0 ? '+' : ''}{formatCurrency(diffAbs)} <br/>
                            <span className="text-xs">({diffPct > 0 ? '+' : ''}{diffPct.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%)</span>
                          </td>
                        );
                      })}
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium">Renda Passiva Real</td>
                      {simsToCompare.map((sim, i) => {
                        if (i === 0) return <td key={sim.id} className="px-4 py-3">-</td>;
                        const currentIncome = calculatePassiveIncome(sim.resultados?.finalValueReal || 0, taxaRendaPassiva / 100);
                        const baseIncome = calculatePassiveIncome(baseSim.resultados?.finalValueReal || 0, taxaRendaPassiva / 100);
                        const diffAbs = calculateDiffAbsolute(currentIncome, baseIncome);
                        const diffPct = calculateDiffPercent(currentIncome, baseIncome);
                        return (
                          <td key={sim.id} className={`px-4 py-3 ${diffAbs >= 0 ? 'text-positivo' : 'text-negativo'}`}>
                            {diffAbs > 0 ? '+' : ''}{formatCurrency(diffAbs)} <br/>
                            <span className="text-xs">({diffPct > 0 ? '+' : ''}{diffPct.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%)</span>
                          </td>
                        );
                      })}
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
