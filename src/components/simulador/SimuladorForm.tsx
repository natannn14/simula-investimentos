import { useEffect } from 'react';
import { useForm, useWatch, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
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
    <form className="space-y-6">
      <div className="space-y-4">
        <h3 id="titulo-metodo" className="text-lg font-semibold text-primary dark:text-text-dark-primary">Método de Simulação</h3>
        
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
                  <SelectItem value="deterministico">Determinístico (Retorno Fixo)</SelectItem>
                  <SelectItem value="monte_carlo">Estocástico (Monte Carlo)</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>

        {watchAllFields.metodo === 'monte_carlo' && (
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 text-sm rounded-md border border-blue-200 dark:border-blue-800">
            <strong>Nota Estatística:</strong> Esta simulação gera 10.000 trajetórias usando a volatilidade e o retorno médio ponderado dos seus ativos atuais.
            A simulação atual não considera a correlação (covariância) entre os ativos, o que pode subestimar ou superestimar o risco real da carteira combinada.
          </div>
        )}
      </div>

      <div className="space-y-4 pt-4 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
        <h3 className="text-lg font-semibold text-primary dark:text-text-dark-primary">Parâmetros Iniciais</h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="valorInicial">Patrimônio Inicial (R$)</Label>
            <Input id="valorInicial" type="number" step="0.01" {...register('valorInicial', { valueAsNumber: true })} />
            {errors.valorInicial && <p className="text-xs text-red-500">{errors.valorInicial.message}</p>}
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="horizonte">Horizonte (meses)</Label>
            <Input id="horizonte" type="number" {...register('horizonte', { valueAsNumber: true })} />
            <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
              {Number.isFinite(watchAllFields.horizonte) ? `${(watchAllFields.horizonte / 12).toFixed(1)} anos` : ''}
            </p>
            {errors.horizonte && <p className="text-xs text-red-500">{errors.horizonte.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="aporteMensal">Aporte Mensal (R$)</Label>
            <Input id="aporteMensal" type="number" step="0.01" {...register('aporteMensal', { valueAsNumber: true })} />
            {errors.aporteMensal && <p className="text-xs text-red-500">{errors.aporteMensal.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="taxaCrescimentoAporte">Aumento Anual Aporte (%)</Label>
            <Input id="taxaCrescimentoAporte" type="number" step="0.1" {...register('taxaCrescimentoAporte', { valueAsNumber: true })} />
            {errors.taxaCrescimentoAporte && <p className="text-xs text-red-500">{errors.taxaCrescimentoAporte.message}</p>}
          </div>
        </div>
      </div>

      {watchAllFields.metodo === 'monte_carlo' && (
        <div className="space-y-2 pt-4 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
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
          <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
            Usada para mostrar o resultado em dinheiro de hoje.
          </p>
          {errors.taxaInflacao && <p className="text-xs text-red-500">{errors.taxaInflacao.message}</p>}
        </div>
      )}

      {watchAllFields.metodo === 'deterministico' && (
        <div className="space-y-4 pt-4 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
          <h3 className="text-lg font-semibold text-primary dark:text-text-dark-primary">Cenário Macroeconômico</h3>
          
          <div className="space-y-2">
            <Label htmlFor="cenario">Perfil de Cenário</Label>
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
                    <SelectItem value="pessimista">Pessimista (Retorno: 6% | Inflação: 8%)</SelectItem>
                    <SelectItem value="medio">Médio (Retorno: 10% | Inflação: 4.5%)</SelectItem>
                    <SelectItem value="otimista">Otimista (Retorno: 15% | Inflação: 3%)</SelectItem>
                    <SelectItem value="personalizado">Personalizado</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="taxaRetornoAnual">Retorno Anual (%)</Label>
              <Input 
                id="taxaRetornoAnual" 
                type="number" 
                step="0.1" 
                disabled={watchAllFields.cenario !== 'personalizado'}
                {...register('taxaRetornoAnual', { valueAsNumber: true })} 
              />
              {errors.taxaRetornoAnual && <p className="text-xs text-red-500">{errors.taxaRetornoAnual.message}</p>}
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
              {errors.taxaInflacao && <p className="text-xs text-red-500">{errors.taxaInflacao.message}</p>}
            </div>
          </div>
        </div>
      )}
    </form>
  );
}

