import { CHEGA, SEU } from '@/components/Origem';
import type { ProjectionResult } from '@/domain/finance/types';
import { useSimulatorStore } from '@/stores';
import { prazoPorExtenso, reais } from '@/utils/projecao';
import { resumoMonteCarlo } from './resumoMonteCarlo';

const frase = 'max-w-[24em] font-titulo text-2xl font-medium leading-snug sm:text-[2.1rem] sm:leading-snug';

/** A resposta em uma frase. No celular ela aparece antes do formulário. */
export function RespostaSimulacao({ resultado }: { resultado: ProjectionResult | null }) {
  const { metodo, parametros, isSimulating, monteCarloResultados } = useSimulatorStore();
  const inflacao = parametros.taxaInflacao.toLocaleString('pt-BR');

  if (metodo === 'monte_carlo') {
    if (isSimulating) return <p className={frase}>Calculando 10.000 futuros possíveis...</p>;
    if (!monteCarloResultados || monteCarloResultados.portfolioStats.assetsStats.length === 0) return null;
    const resumo = resumoMonteCarlo(parametros, monteCarloResultados.percentiles);
    return (
      <div className="space-y-2">
        <p className={frase}>
          Em {prazoPorExtenso(resumo.meses)}, metade das simulações passa de{' '}
          <span className={CHEGA}>{reais(resumo.finalValueNominal)}</span>. Do seu bolso saem{' '}
          <span className={SEU}>{reais(resumo.totalContributed)}</span>.
        </p>
        <p className="text-ardosia">
          Esse valor do meio, em dinheiro de hoje (inflação de {inflacao}% ao ano): {reais(resumo.finalValueReal)}.
        </p>
      </div>
    );
  }

  if (!resultado) return null;
  const { finalValueNominal, finalValueReal, totalContributed } = resultado.summary;
  return (
    <div className="space-y-2">
      <p className={frase}>
        Em {prazoPorExtenso(parametros.horizonte)} você pode ter <span className={CHEGA}>{reais(finalValueNominal)}</span>
        {finalValueNominal >= totalContributed ? ', dos quais ' : ', menos que os '}
        <span className={SEU}>{reais(totalContributed)}</span>
        {finalValueNominal >= totalContributed ? ' saíram do seu bolso.' : ' que saíram do seu bolso.'}
      </p>
      <p className="text-ardosia">
        Em dinheiro de hoje (inflação de {inflacao}% ao ano): {reais(finalValueReal)}.
      </p>
    </div>
  );
}
