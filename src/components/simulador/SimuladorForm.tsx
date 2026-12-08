import { useEffect } from 'react';
import { useForm, useWatch, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { formatYears } from '@/utils/format';
import { useSimulatorStore, type Cenario, type MetodoSimulacao } from '@/stores';
import { Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui';

// Com `valueAsNumber`, um campo vazio chega como NaN e é recusado com este aviso.
const numero = () => z.coerce.number<number>({ error: 'Preencha um número' });

const formSchema = z.object({
  metodo: z.enum(['deterministico', 'monte_carlo']),
  valorInicial: numero().min(0, 'Valor deve ser positivo'),
  aporteMensal: numero().min(0, 'Aporte deve ser positivo'),
  taxaCrescimentoAporte: numero().min(0, 'Taxa não pode ser negativa'),
  horizonte: numero().int('Use meses inteiros').min(1, 'Mínimo de 1 mês').max(600, 'Máximo 50 anos (600 meses)'),
  taxaRetornoAnual: numero(),
  taxaInflacao: numero(),
  cenario: z.enum(['pessimista', 'medio', 'otimista', 'personalizado']),
});

export type SimuladorFormValues = z.infer<typeof formSchema>;

const parametrosSchema = formSchema.omit({ metodo: true, cenario: true });

export function SimuladorForm() {
  const { parametros, cenario, metodo, setParametros, setCenario, setMetodo } = useSimulatorStore();

  const { register, control, setValue, formState: { errors } } = useForm<SimuladorFormValues>({
    resolver: zodResolver(formSchema),
    mode: 'onChange',
    defaultValues: {
      ...parametros,
      cenario,
      metodo,
    },
  });

  const watchAllFields = useWatch({ control }) as SimuladorFormValues;
  const { valorInicial, aporteMensal, taxaCrescimentoAporte, horizonte, taxaRetornoAnual, taxaInflacao } = watchAllFields;
  
  // O formulário nunca é enviado, então a validação é feita aqui: só valores
  // válidos, já convertidos para número, chegam ao store e aos cálculos.
  useEffect(() => {
    const resultado = parametrosSchema.safeParse({
      valorInicial, aporteMensal, taxaCrescimentoAporte, horizonte, taxaRetornoAnual, taxaInflacao,
    });
    if (resultado.success) setParametros(resultado.data);
  }, [valorInicial, aporteMensal, taxaCrescimentoAporte, horizonte, taxaRetornoAnual, taxaInflacao, setParametros]);

  return (
    <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="valorInicial">Já tenho (R$)</Label>
          <Input id="valorInicial" type="number" step="0.01" {...register('valorInicial', { valueAsNumber: true })} />
          {errors.valorInicial && <p className="text-sm text-negativo">{errors.valorInicial.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="aporteMensal">Guardo por mês (R$)</Label>
          <Input id="aporteMensal" type="number" step="0.01" {...register('aporteMensal', { valueAsNumber: true })} />
          {errors.aporteMensal && <p className="text-sm text-negativo">{errors.aporteMensal.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="horizonte">Durante (meses)</Label>
          <Input id="horizonte" type="number" {...register('horizonte', { valueAsNumber: true })} />
          <p className="text-sm text-ardosia">
            {Number.isFinite(watchAllFields.horizonte) ? formatYears(watchAllFields.horizonte) : ''}
          </p>
          {errors.horizonte && <p className="text-sm text-negativo">{errors.horizonte.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="taxaCrescimentoAporte">Aumento do aporte por ano (%)</Label>
          <Input id="taxaCrescimentoAporte" type="number" step="0.1" {...register('taxaCrescimentoAporte', { valueAsNumber: true })} />
          {errors.taxaCrescimentoAporte && <p className="text-sm text-negativo">{errors.taxaCrescimentoAporte.message}</p>}
        </div>
      </div>

      {watchAllFields.metodo === 'monte_carlo' && (
        <div className="space-y-2 pt-4 border-t border-nevoa">
          <Label htmlFor="taxaInflacao">Inflação Anual (%)</Label>
          <Input
            id="taxaInflacao"
            type="number"
            step="0.1"
            {...register('taxaInflacao', {
              valueAsNumber: true,
              // Mexer aqui deixa de ser um dos cenários prontos.
              onChange: () => {
                setValue('cenario', 'personalizado');
                setCenario('personalizado');
              },
            })}
          />
          <p className="text-xs text-ardosia">
            Usada para mostrar o resultado em dinheiro de hoje.
          </p>
          {errors.taxaInflacao && <p className="text-xs text-negativo">{errors.taxaInflacao.message}</p>}
        </div>
      )}

      {watchAllFields.metodo === 'deterministico' && (
        <div className="space-y-4 pt-4 border-t border-nevoa">
                    <div className="space-y-2">
            <Label htmlFor="cenario">Cenário</Label>
            <Controller
              control={control}
              name="cenario"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(val) => {
                    field.onChange(val);
                    setCenario(val as Cenario);
                    setTimeout(() => {
                      const newParams = useSimulatorStore.getState().parametros;
                      setValue('taxaRetornoAnual', newParams.taxaRetornoAnual);
                      setValue('taxaInflacao', newParams.taxaInflacao);
                    }, 0);
                  }}
                >
                  <SelectTrigger id="cenario">
                    <SelectValue placeholder="Selecione um cenário" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pessimista">Pessimista: 6%, inflação 8%</SelectItem>
                    <SelectItem value="medio">Médio: 10%, inflação 4,5%</SelectItem>
                    <SelectItem value="otimista">Otimista: 15%, inflação 3%</SelectItem>
                    <SelectItem value="personalizado">Personalizado</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            <div className="space-y-2">
              <Label htmlFor="taxaRetornoAnual">Retorno Anual (%)</Label>
              <Input 
                id="taxaRetornoAnual" 
                type="number" 
                step="0.1" 
                disabled={watchAllFields.cenario !== 'personalizado'}
                {...register('taxaRetornoAnual', { valueAsNumber: true })} 
              />
              {errors.taxaRetornoAnual && <p className="text-xs text-negativo">{errors.taxaRetornoAnual.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="taxaInflacao">Inflação Anual (%)</Label>
              <Input 
                id="taxaInflacao" 
                type="number" 
                step="0.1" 
                disabled={watchAllFields.cenario !== 'personalizado'}
                {...register('taxaInflacao', { valueAsNumber: true })} 
              />
              {errors.taxaInflacao && <p className="text-xs text-negativo">{errors.taxaInflacao.message}</p>}
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2 border-t border-nevoa pt-4">
        <p id="titulo-metodo" className="text-sm font-bold">Método de Simulação</p>
        
        <div className="space-y-2">
          <Controller
            control={control}
            name="metodo"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(val) => {
                  field.onChange(val);
                  setMetodo(val as MetodoSimulacao);
                }}
              >
                <SelectTrigger id="metodo" aria-labelledby="titulo-metodo">
                  <SelectValue placeholder="Selecione o método" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="deterministico">Retorno fixo</SelectItem>
                  <SelectItem value="monte_carlo">Monte Carlo (sorteio)</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>

        {watchAllFields.metodo === 'monte_carlo' && (
          <div className="text-sm text-ardosia">
            O Monte Carlo sorteia 10.000 futuros possíveis a partir do histórico de preços dos seus ativos em reais.
            Cada ativo é sorteado sem olhar para os outros, então o risco real pode ser maior ou menor.
          </div>
        )}
      </div>

    </form>
  );
}

