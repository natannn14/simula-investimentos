import { useMemo } from 'react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import type { ProjectionResult } from '@/domain/finance/types';
import { formatCurrency } from '@/utils/format';
import { useSimulatorStore } from '@/stores';

interface SimuladorGraficoProps {
  resultado: ProjectionResult | null;
}

export function SimuladorGrafico({ resultado }: SimuladorGraficoProps) {
  const { metodo, monteCarloResultados, isSimulating } = useSimulatorStore();

  const dataDeterministico = useMemo(() => {
    if (metodo !== 'deterministico' || !resultado) return [];
    return resultado.months.map(m => ({
      mes: `Mês ${m.month}`,
      'Patrimônio Nominal': m.endingValue,
      'Patrimônio Real': m.endingValueReal,
      'Total Aportado': m.capitalContributed,
    }));
  }, [resultado, metodo]);

  const dataMonteCarlo = useMemo(() => {
    if (metodo !== 'monte_carlo' || !monteCarloResultados) return [];
    const p = monteCarloResultados.percentiles;
    return p.p50.map((val: number, i: number) => ({
      mes: `Mês ${i}`,
      'Mediana (P50)': val,
      'Cenário desfavorável (P5)': p.p5[i],
      'Cenário favorável (P95)': p.p95[i],
      // Banda para o AreaChart
      '90% das simulações': [p.p5[i], p.p95[i]]
    }));
  }, [monteCarloResultados, metodo]);

  if (metodo === 'monte_carlo' && isSimulating) {
    return (
      <div className="flex h-[300px] items-center justify-center rounded-lg border border-dashed border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
        <p className="text-sm text-primary dark:text-text-dark-primary animate-pulse">
          Calculando 10.000 futuros possíveis...
        </p>
      </div>
    );
  }

  if (metodo === 'monte_carlo' && dataMonteCarlo.length > 0) {
    return (
      <div className="h-[400px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={dataMonteCarlo}
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
            <XAxis 
              dataKey="mes" 
              tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }}
              tickLine={false}
              axisLine={false}
              minTickGap={30}
            />
            <YAxis 
              tickFormatter={(value) => formatCurrency(value)}
              tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }}
              tickLine={false}
              axisLine={false}
              width={80}
            />
            <Tooltip
              formatter={(value: any) => formatCurrency(Number(value))}
              contentStyle={{ 
                backgroundColor: 'var(--color-card)',
                borderColor: 'var(--color-border-light)',
                borderRadius: '8px'
              }}
              itemStyle={{ fontSize: '14px' }}
              labelStyle={{ color: 'var(--color-text-secondary)', marginBottom: '8px' }}
            />
            <Legend wrapperStyle={{ paddingTop: '20px' }} />
            
            <Area
              type="monotone"
              dataKey="90% das simulações"
              stroke="none"
              fill="var(--color-chart-primary)"
              fillOpacity={0.15}
              activeDot={false}
            />
            <Line
              type="monotone"
              dataKey="Mediana (P50)"
              stroke="var(--color-chart-primary)"
              strokeWidth={3}
              dot={false}
              activeDot={{ r: 6 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (metodo === 'deterministico' && dataDeterministico.length > 0) {
    return (
      <div className="h-[400px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={dataDeterministico}
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
            <XAxis 
              dataKey="mes" 
              tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }}
              tickLine={false}
              axisLine={false}
              minTickGap={30}
            />
            <YAxis 
              tickFormatter={(value) => formatCurrency(value)}
              tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }}
              tickLine={false}
              axisLine={false}
              width={80}
            />
            <Tooltip
              formatter={(value: any) => formatCurrency(Number(value))}
              contentStyle={{ 
                backgroundColor: 'var(--color-card)',
                borderColor: 'var(--color-border-light)',
                borderRadius: '8px'
              }}
              itemStyle={{ fontSize: '14px' }}
              labelStyle={{ color: 'var(--color-text-secondary)', marginBottom: '8px' }}
            />
            <Legend wrapperStyle={{ paddingTop: '20px' }} />
            
            <Line
              type="monotone"
              dataKey="Patrimônio Nominal"
              stroke="var(--color-chart-primary)"
              strokeWidth={3}
              dot={false}
              activeDot={{ r: 6 }}
            />
            <Line
              type="monotone"
              dataKey="Patrimônio Real"
              stroke="var(--color-secondary)"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={false}
              activeDot={{ r: 4 }}
            />
            <Line
              type="monotone"
              dataKey="Total Aportado"
              stroke="#94a3b8"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="flex h-[300px] items-center justify-center rounded-lg border border-dashed border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
      <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
        Preencha os parâmetros para ver a projeção.
      </p>
    </div>
  );
}
