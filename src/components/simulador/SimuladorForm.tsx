import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useSimulatorStore, type Cenario } from '@/stores';
import { Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui';

const formSchema = z.object({
  valorInicial: z.coerce.number().min(0, 'Valor deve ser positivo'),
  aporteMensal: z.coerce.number().min(0, 'Aporte deve ser positivo'),
  taxaCrescimentoAporte: z.coerce.number().min(0, 'Taxa não pode ser negativa'),
  horizonte: z.coerce.number().min(1, 'Mínimo de 1 mês').max(600, 'Máximo 50 anos (600 meses)'),
  taxaRetornoAnual: z.coerce.number(),
  taxaInflacao: z.coerce.number(),
  cenario: z.enum(['pessimista', 'medio', 'otimista', 'personalizado']),
});

export type SimuladorFormValues = z.infer<typeof formSchema>;

export function SimuladorForm() {
  const { parametros, cenario, setParametros, setCenario } = useSimulatorStore();

  const { register, control, watch, setValue, formState: { errors } } = useForm<SimuladorFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...parametros,
      cenario,
    },
  });

  // Watch for changes to update store in real-time
  const watchAllFields = watch();
  
  useEffect(() => {
    // Only update state if fields are valid (basic check)
    if (watchAllFields.horizonte > 0) {
      setParametros({
        valorInicial: watchAllFields.valorInicial,
        aporteMensal: watchAllFields.aporteMensal,
        taxaCrescimentoAporte: watchAllFields.taxaCrescimentoAporte,
        horizonte: watchAllFields.horizonte,
        taxaRetornoAnual: watchAllFields.taxaRetornoAnual,
        taxaInflacao: watchAllFields.taxaInflacao,
      });
    }
  }, [
    watchAllFields.valorInicial,
    watchAllFields.aporteMensal,
    watchAllFields.taxaCrescimentoAporte,
    watchAllFields.horizonte,
    watchAllFields.taxaRetornoAnual,
    watchAllFields.taxaInflacao,
    setParametros
  ]);

  return (
    <form className="space-y-6">
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-primary dark:text-text-dark-primary">Parâmetros Iniciais</h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="valorInicial">Patrimônio Inicial (R$)</Label>
            <Input id="valorInicial" type="number" step="0.01" {...register('valorInicial')} />
            {errors.valorInicial && <p className="text-xs text-red-500">{errors.valorInicial.message}</p>}
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="horizonte">Horizonte (meses)</Label>
            <Input id="horizonte" type="number" {...register('horizonte')} />
            <p className="text-xs text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">
              {(watchAllFields.horizonte / 12).toFixed(1)} anos
            </p>
            {errors.horizonte && <p className="text-xs text-red-500">{errors.horizonte.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="aporteMensal">Aporte Mensal (R$)</Label>
            <Input id="aporteMensal" type="number" step="0.01" {...register('aporteMensal')} />
            {errors.aporteMensal && <p className="text-xs text-red-500">{errors.aporteMensal.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="taxaCrescimentoAporte">Aumento Anual Aporte (%)</Label>
            <Input id="taxaCrescimentoAporte" type="number" step="0.1" {...register('taxaCrescimentoAporte')} />
            {errors.taxaCrescimentoAporte && <p className="text-xs text-red-500">{errors.taxaCrescimentoAporte.message}</p>}
          </div>
        </div>
      </div>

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
                  // Update local form values based on store update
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
              {...register('taxaRetornoAnual')} 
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
              {...register('taxaInflacao')} 
            />
            {errors.taxaInflacao && <p className="text-xs text-red-500">{errors.taxaInflacao.message}</p>}
          </div>
        </div>
      </div>
    </form>
  );
}
