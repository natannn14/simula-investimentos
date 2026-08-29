import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/services/database";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658'];

export function CarteiraGrafico() {
  const ativos = useLiveQuery(() => db.ativos.filter(a => a.ativo).toArray());

  if (!ativos || ativos.length === 0) return null;

  // Group by class
  const classMap = new Map<string, number>();
  ativos.forEach(ativo => {
    const valor = ativo.quantidade * ativo.precoAtual;
    const current = classMap.get(ativo.classe) || 0;
    classMap.set(ativo.classe, current + valor);
  });

  const data = Array.from(classMap.entries())
    .map(([name, value]) => ({ name: name.replace('_', ' ').toUpperCase(), value }))
    .filter(d => d.value > 0);

  return (
    <Card className="col-span-3">
      <CardHeader>
        <CardTitle>Alocação por Classe</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
                label={({ name, percent }: { name?: string; percent?: number }) => `${name || ''} ${((percent || 0) * 100).toFixed(1)}%`}
              >
                {data.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value: any) => {
                if (typeof value === 'number') {
                  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
                }
                return value;
              }} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
