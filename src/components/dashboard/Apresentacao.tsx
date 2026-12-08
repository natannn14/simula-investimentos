import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AvisoSimulacao } from '@/components/AvisoSimulacao';
import { CHEGA, SEU } from '@/components/Origem';
import { Button } from '@/components/ui/Button';
import { startDemo } from '@/services/demo';
import { CENARIOS_PRESETS, useSimulatorStore } from '@/stores/simulatorStore';
import { prazoPorExtenso, projetar, reais } from '@/utils/projecao';
import { MapaDeMeses } from './MapaDeMeses';

const caixa =
  'mx-[0.1em] inline-flex items-baseline gap-[0.25em] whitespace-nowrap rounded-[10px] border-2 border-cobalto-texto bg-superficie px-[0.3em] font-bold text-cobalto-texto focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-cobalto-texto';
const campo = 'min-w-0 bg-transparent text-center outline-none focus-visible:outline-none';
const soDigitos = (texto: string) => /^\d*$/.test(texto);

export function Apresentacao() {
  const navigate = useNavigate();
  const [aporte, setAporte] = useState('500');
  const [anos, setAnos] = useState('10');

  const valorAporte = Number(aporte);
  const valorAnos = Number(anos);
  const valido = aporte !== '' && valorAporte <= 1_000_000 && valorAnos >= 1 && valorAnos <= 50;

  // Os mesmos parâmetros que o botão "Usar meus números" entrega ao Simulador.
  const parametros = {
    valorInicial: 0,
    aporteMensal: valorAporte,
    horizonte: valorAnos * 12,
    taxaCrescimentoAporte: 0,
    reinvestirDividendos: true,
    ...CENARIOS_PRESETS.medio,
  };
  const resultado = valido ? projetar(parametros) : null;

  const usarMeusNumeros = () => {
    const simulador = useSimulatorStore.getState();
    simulador.setMetodo('deterministico');
    simulador.setCenario('medio');
    simulador.setParametros(parametros);
    navigate('/simulador');
  };

  return (
    <div className="space-y-12">
      <div className="space-y-6">
        <h1 className="sr-only">Veja quanto o que você guarda por mês pode virar em alguns anos</h1>
        <p className="max-w-[21em] font-titulo text-[1.75rem] font-medium leading-[1.55] tracking-tight sm:text-4xl sm:leading-[1.45] lg:text-5xl lg:leading-[1.4]">
          Guardando{' '}
          <span className={caixa}>
            R$
            <input
              aria-label="Quanto você guarda por mês, em reais"
              inputMode="numeric"
              value={aporte}
              onChange={(e) => soDigitos(e.target.value) && setAporte(e.target.value)}
              className={campo}
              style={{ width: `${Math.max(2, aporte.length) + 0.1}ch` }}
            />
          </span>{' '}
          por mês durante{' '}
          <span className={caixa}>
            <input
              aria-label="Por quantos anos"
              inputMode="numeric"
              value={anos}
              onChange={(e) => soDigitos(e.target.value) && setAnos(e.target.value)}
              className={campo}
              style={{ width: `${Math.max(2, anos.length) + 0.1}ch` }}
            />
            {valorAnos === 1 ? 'ano' : 'anos'}
          </span>
          {resultado ? (
            <span aria-live="polite">
              , você junta <span className={SEU}>{reais(resultado.summary.totalContributed)}</span> e pode chegar a{' '}
              <span className={CHEGA}>{reais(resultado.summary.finalValueNominal)}</span>.
            </span>
          ) : (
            '.'
          )}
        </p>
        {!resultado && (
          <p role="alert" className="font-bold text-negativo">
            Digite um valor por mês de até R$ 1.000.000 e um prazo de 1 a 50 anos.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Button size="lg" onClick={() => void startDemo()}>
            Ver demonstração
          </Button>
          <Button variant="link" size="lg" className="px-0 underline" disabled={!resultado} onClick={usarMeusNumeros}>
            Usar meus números
          </Button>
        </div>

        <AvisoSimulacao>
          Supõe retorno de {parametros.taxaRetornoAnual}% ao ano, sem impostos nem taxas.
          {resultado &&
            ` Em dinheiro de hoje (inflação de ${parametros.taxaInflacao.toLocaleString('pt-BR')}% ao ano), o total de ${prazoPorExtenso(parametros.horizonte)} vale cerca de ${reais(resultado.summary.finalValueReal)}.`}
        </AvisoSimulacao>
      </div>

      {resultado && <MapaDeMeses months={resultado.months} />}
    </div>
  );
}
