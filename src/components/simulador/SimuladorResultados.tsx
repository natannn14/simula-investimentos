import { useState } from 'react';
import { useSimulatorStore, useToastStore } from '@/stores';
import { Button } from '@/components/ui';
import type { ProjectionResult } from '@/domain/finance/types';
import { db } from '@/services/database';
import type { SimulacaoResultados } from '@/types';
import { AvisoSimulacao } from '@/components/AvisoSimulacao';
import { reais } from '@/utils/projecao';
import { EvolucaoPorAno } from './EvolucaoPorAno';
import { PremissasMonteCarlo } from './PremissasMonteCarlo';
import { RendaPassiva } from './RendaPassiva';
import { resumoMonteCarlo } from './resumoMonteCarlo';

interface SimuladorResultadosProps {
  resultado: ProjectionResult | null;
}

export function SimuladorResultados({ resultado }: SimuladorResultadosProps) {
  const { parametros, metodo, isSimulating, simulationProgress, monteCarloResultados } = useSimulatorStore();
  const { addToast, showError } = useToastStore();
  const [salvando, setSalvando] = useState(false);

  const salvar = async (resultados: SimulacaoResultados) => {
    try {
      setSalvando(true);
      const agora = new Date();
      await db.simulacoes.add({
        nome: `Simulação ${agora.toLocaleDateString('pt-BR')} ${agora.toLocaleTimeString('pt-BR')}`,
        tipo: metodo,
        parametros,
        resultados,
        dataCriacao: agora.toISOString(),
        createdAt: agora.toISOString(),
        updatedAt: agora.toISOString(),
      });
      addToast('Simulação salva.', 'success');
    } catch (error) {
      console.error(error);
      showError('Simulador', 'Erro ao salvar simulação');
    } finally {
      setSalvando(false);
    }
  };

  const botaoSalvar = (resultados: () => SimulacaoResultados) => (
    <Button onClick={() => void salvar(resultados())} disabled={salvando}>
      {salvando ? 'Salvando...' : 'Salvar Simulação'}
    </Button>
  );

  if (metodo === 'monte_carlo') {
    if (isSimulating) {
      return (
        <div className="space-y-2">
          <div
            role="progressbar"
            aria-label="Cálculo de Monte Carlo"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={simulationProgress}
            className="h-3 max-w-md overflow-hidden rounded-[3px] bg-nevoa"
          >
            <div className="h-full bg-cobalto" style={{ width: `${simulationProgress}%` }} />
          </div>
          <p className="text-sm text-ardosia">{simulationProgress}% calculado</p>
        </div>
      );
    }

    if (!monteCarloResultados) return null;

    const resumo = resumoMonteCarlo(parametros, monteCarloResultados.percentiles);
    const semAtivos = monteCarloResultados.portfolioStats.assetsStats.length === 0;
    const foraDoCalculo = monteCarloResultados.portfolioStats.foreignCurrencyAssets;

    return (
      <div className="space-y-6">
        {semAtivos && (
          <p role="alert" className="rounded-[10px] border-2 border-[var(--gema-borda)] bg-superficie p-3">
            Como não há ativos em reais na sua carteira, o Monte Carlo não tem retorno nem risco para simular.
            Cadastre ativos na Carteira para ver cenários.
          </p>
        )}
        <PremissasMonteCarlo ativos={monteCarloResultados.portfolioStats.assetsStats} />
        {foraDoCalculo > 0 && (
          <p className="text-sm text-ardosia">
            {foraDoCalculo} ativo(s) em outra moeda ficaram de fora: o app não converte câmbio.
          </p>
        )}
        {!semAtivos && (
          <>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-ardosia">Cenário desfavorável: só 5 em cada 100 ficaram abaixo</dt>
                <dd className="font-titulo text-2xl font-bold">{reais(resumo.percentis.p5)}</dd>
              </div>
              <div>
                <dt className="text-sm text-ardosia">Cenário favorável: só 5 em cada 100 ficaram acima</dt>
                <dd className="font-titulo text-2xl font-bold">{reais(resumo.percentis.p95)}</dd>
              </div>
            </dl>
            <RendaPassiva nominal={resumo.finalValueNominal} real={resumo.finalValueReal} base="sobre o resultado do meio" />
          </>
        )}
        <AvisoSimulacao>O Monte Carlo não considera impostos nem taxas.</AvisoSimulacao>
        {!semAtivos &&
          botaoSalvar(() => {
            const { meses: _meses, serie, ...numeros } = resumo;
            return { ...numeros, serie: serie() };
          })}
      </div>
    );
  }

  if (!resultado) return null;
  const { summary, months } = resultado;

  return (
    <div className="space-y-8">
      <EvolucaoPorAno months={months} />
      <RendaPassiva nominal={summary.finalValueNominal} real={summary.finalValueReal} base="sobre o total" />
      <AvisoSimulacao>O cálculo não considera impostos, taxas nem dividendos.</AvisoSimulacao>
      {botaoSalvar(() => ({
        ...summary,
        serie: months.map((m) => ({
          mes: m.month,
          aportesAcumulados: m.capitalContributed,
          valorNominal: m.endingValue,
          valorReal: m.endingValueReal,
        })),
      }))}
    </div>
  );
}
