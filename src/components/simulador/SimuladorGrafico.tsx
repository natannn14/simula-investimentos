import { useMemo } from 'react';
import { Area, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useSimulatorStore } from '@/stores';
import { reais } from '@/utils/projecao';

const eixo = { fontSize: 12, fill: 'var(--ardosia)' };
const curto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });

/** Faixa do Monte Carlo: 90% das simulações e o resultado do meio. */
export function SimuladorGrafico() {
  const { metodo, monteCarloResultados, isSimulating } = useSimulatorStore();

  const dados = useMemo(() => {
    const p = monteCarloResultados?.percentiles;
    if (!p) return [];
    return p.p50.map((mediana: number, i: number) => ({
      mes: `Mês ${i}`,
      'Resultado do meio': mediana,
      '90% das simulações': [p.p5[i], p.p95[i]],
    }));
  }, [monteCarloResultados]);

  if (metodo !== 'monte_carlo' || isSimulating || dados.length === 0) return null;
  if (monteCarloResultados.portfolioStats.assetsStats.length === 0) return null;

  return (
    <div className="h-72 w-full sm:h-96">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={dados} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--nevoa)" />
          <XAxis dataKey="mes" tick={eixo} tickLine={false} minTickGap={30} stroke="var(--tinta)" />
          <YAxis tickFormatter={(v) => `R$ ${curto.format(v)}`.replace(/\s/g, '\u00a0')} tick={eixo} tickLine={false} axisLine={false} width={72} />
          <Tooltip
            formatter={(valor) => (Array.isArray(valor) ? valor.map((v) => reais(Number(v))).join(' a ') : reais(Number(valor)))}
            contentStyle={{ backgroundColor: 'var(--superficie)', borderColor: 'var(--nevoa)', borderRadius: 10 }}
            labelStyle={{ color: 'var(--ardosia)' }}
          />
          <Legend formatter={(nome) => <span className="text-tinta">{nome}</span>} />
          <Area type="monotone" dataKey="90% das simulações" stroke="var(--contorno)" fill="var(--contorno)" fillOpacity={0.25} />
          <Line type="monotone" dataKey="Resultado do meio" stroke="var(--tinta)" strokeWidth={3} dot={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
