import { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import type { ProjectionResult } from '@/domain/finance/types';
import { formatCurrency } from '@/utils/format';

interface SimuladorGraficoProps {
  resultado: ProjectionResult | null;
}

export function SimuladorGrafico({ resultado }: SimuladorGraficoProps) {
  const data = useMemo(() => {
    if (!resultado) return [];
    
    // Para otimização de performance, se o horizonte for muito grande (>120 meses),
    // podemos mostrar apenas dados anuais ou semestrais, mas vamos usar tudo por enquanto.
    return resultado.months.map(m => ({
      mes: `Mês ${m.month}`,
      'Patrimônio Nominal': m.endingValue,
      'Patrimônio Real': m.endingValueReal,
      'Total Aportado': m.capitalContributed,
    }));
  }, [resultado]);

  if (!resultado || data.length === 0) {
    return (
      <div className="flex h-[300px] items-center justify-center rounded-lg border border-dashed border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
        <p className="text-sm text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
          Preencha os parâmetros para ver a projeção.
        </p>
      </div>
    );
  }

  return (
    <div className="h-[400px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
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
              backgroundColor: 'var(--color-card-light)',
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
            stroke="var(--color-primary)"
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
