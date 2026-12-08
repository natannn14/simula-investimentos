import { useEffect } from "react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { db } from "@/services/database";
import { useToastStore } from "@/stores/toastStore";
import { usePortfolioStore } from "@/stores/portfolioStore";
import { Button, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Label } from "@/components/ui";
import { HelpCircle } from "lucide-react";
import { todayISO } from "@/utils/format";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/Tooltip";

// Campo apagado chega como NaN e é recusado, em vez de virar zero.
const numero = () => z.coerce.number<number>({ error: "Preencha um número" });
const opcional = { setValueAs: (v: unknown) => (v === "" || v == null ? undefined : Number(v)) };

const ativoSchema = z.object({
  ticker: z.string().min(1, "Ticker obrigatório"),
  nome: z.string().min(1, "Nome obrigatório"),
  tipo: z.enum([
    "acao_br", "fii", "etf_br", "etf_eua", 
    "renda_fixa_pre", "renda_fixa_pos", "renda_fixa_ipca", 
    "cripto", "fundo", "outro"
  ]),
  classe: z.enum(["renda_variavel", "renda_fixa", "multimercado", "cambial", "cripto", "alternativo"]),
  moeda: z.enum(["BRL", "USD", "EUR"]),
  quantidade: numero().min(0, "Quantidade inválida"),
  precoMedio: numero().min(0, "Preço médio inválido"),
  precoAtual: numero().min(0, "Preço atual inválido"),
  dataCompra: z.string().min(1, "Data obrigatória"),
  corretora: z.string().min(1, "Corretora obrigatória"),
  ativo: z.boolean(),
  dyAnual: z.coerce.number<number>().optional(),
  
  // Renda Fixa fields (optional but conditionally required in UI)
  rentabilidadeTipo: z.enum(['prefixado', 'pos_fixado', 'indexado']).optional(),
  indexador: z.enum(['CDI', 'IPCA', 'SELIC', 'outro']).optional(),
  taxaPercentual: z.coerce.number<number>().optional(),
  spread: z.coerce.number<number>().optional(),
});

type AtivoFormData = z.infer<typeof ativoSchema>;

export function AtivoForm() {
  const { editingAtivoId, closeAtivoModal } = usePortfolioStore();
  const { addToast, showError } = useToastStore();

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AtivoFormData>({
    resolver: zodResolver(ativoSchema),
    defaultValues: {
      moeda: "BRL",
      ativo: true,
      quantidade: 0,
      precoMedio: 0,
      precoAtual: 0,
      dataCompra: todayISO(),
      classe: "renda_variavel",
      tipo: "acao_br",
    },
  });

  const tipoAtual = useWatch({ control, name: "tipo" });
  const isRendaFixa = tipoAtual.startsWith("renda_fixa");
  const precoMedio = useWatch({ control, name: "precoMedio" });

  // Pre-fill precoAtual with precoMedio on creation
  useEffect(() => {
    if (!editingAtivoId && precoMedio > 0) {
      setValue("precoAtual", precoMedio, { shouldValidate: true });
    }
  }, [precoMedio, editingAtivoId, setValue]);

  useEffect(() => {
    async function loadData() {
      if (editingAtivoId) {
        try {
          const ativo = await db.ativos.get(editingAtivoId);
          if (ativo) {
            reset({
              ...ativo,
              dataCompra: ativo.dataCompra.split('T')[0], // ensure date format for input type="date"
            });
          }
        } catch {
          showError("Carregar ativo", "Erro no banco de dados");
        }
      }
    }
    loadData();
  }, [editingAtivoId, reset, showError]);

  const onSubmit = async (data: AtivoFormData) => {
    try {
      const now = new Date().toISOString();
      const payload = {
        ...data,
        updatedAt: now,
        // Only include specific fields if it is Renda Fixa
        ...(isRendaFixa ? {} : {
          rentabilidadeTipo: undefined,
          indexador: undefined,
          taxaPercentual: undefined,
          spread: undefined,
        })
      };

      if (editingAtivoId) {
        await db.ativos.update(editingAtivoId, payload);
        addToast("Ativo atualizado com sucesso", "success");
      } else {
        await db.ativos.add({
          ...payload,
          createdAt: now,
        });
        addToast("Ativo criado com sucesso", "success");
      }
      closeAtivoModal();
    } catch {
      showError("Salvar ativo", "Erro de gravação no banco local");
    }
  };

  const labelWithTooltip = (id: string, text: string, tooltip: string) => (
    <div className="flex items-center gap-1 mb-2">
      <Label htmlFor={id}>{text}</Label>
      <Tooltip>
        <TooltipTrigger type="button" aria-label={`Ajuda sobre ${text}`} onClick={(e) => e.preventDefault()}>
          <HelpCircle className="h-4 w-4 text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] hover:text-[var(--color-text-primary)] dark:hover:text-[var(--color-text-dark-primary)] transition-colors" />
        </TooltipTrigger>
        <TooltipContent side="top">
          <p className="max-w-[200px] text-center">{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </div>
  );

  return (
    <TooltipProvider delayDuration={100}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label htmlFor="ticker">Ticker</Label>
            <Input id="ticker" {...register("ticker")} placeholder="PETR4" />
            {errors.ticker && <span className="text-xs text-red-500">{errors.ticker.message}</span>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="nome">Nome</Label>
            <Input id="nome" {...register("nome")} placeholder="Petrobras PN" />
            {errors.nome && <span className="text-xs text-red-500">{errors.nome.message}</span>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <Label htmlFor="tipo">Tipo</Label>
            <Controller
              control={control}
              name="tipo"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="tipo"><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="acao_br">Ação (BR)</SelectItem>
                    <SelectItem value="fii">FII</SelectItem>
                    <SelectItem value="etf_br">ETF (BR)</SelectItem>
                    <SelectItem value="etf_eua">ETF (EUA)</SelectItem>
                    <SelectItem value="renda_fixa_pre">RF Prefixada</SelectItem>
                    <SelectItem value="renda_fixa_pos">RF Pós-fixada</SelectItem>
                    <SelectItem value="renda_fixa_ipca">RF IPCA+</SelectItem>
                    <SelectItem value="cripto">Criptomoeda</SelectItem>
                    <SelectItem value="fundo">Fundo de Investimento</SelectItem>
                    <SelectItem value="outro">Outro</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="classe">Classe</Label>
            <Controller
              control={control}
              name="classe"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="classe"><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="renda_variavel">Renda Variável</SelectItem>
                    <SelectItem value="renda_fixa">Renda Fixa</SelectItem>
                    <SelectItem value="multimercado">Multimercado</SelectItem>
                    <SelectItem value="cambial">Cambial</SelectItem>
                    <SelectItem value="cripto">Cripto</SelectItem>
                    <SelectItem value="alternativo">Alternativo</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="moeda">Moeda</Label>
            <Controller
              control={control}
              name="moeda"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="moeda"><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BRL">BRL</SelectItem>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="EUR">EUR</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <Label htmlFor="quantidade">Quantidade</Label>
            <Input id="quantidade" type="number" step="0.0001" {...register("quantidade", { valueAsNumber: true })} />
            {errors.quantidade && <span className="text-xs text-red-500">{errors.quantidade.message}</span>}
          </div>
          <div className="space-y-1">
            {labelWithTooltip("precoMedio", "Preço Médio", "O quanto você pagou em média por unidade deste ativo.")}
            <Input id="precoMedio" type="number" step="0.01" {...register("precoMedio", { valueAsNumber: true })} />
            {errors.precoMedio && <span className="text-xs text-red-500">{errors.precoMedio.message}</span>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="precoAtual">Preço Atual</Label>
            <Input id="precoAtual" type="number" step="0.01" {...register("precoAtual", { valueAsNumber: true })} />
            <p className="text-[10px] text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] leading-tight mt-1">Não é atualizado sozinho. Edite aqui ou use Sincronizar Cotações.</p>
            {errors.precoAtual && <span className="text-xs text-red-500">{errors.precoAtual.message}</span>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <Label htmlFor="dataCompra">Data da Compra</Label>
            <Input id="dataCompra" type="date" {...register("dataCompra")} />
            {errors.dataCompra && <span className="text-xs text-red-500">{errors.dataCompra.message}</span>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="corretora">Corretora</Label>
            <Input id="corretora" {...register("corretora")} />
            {errors.corretora && <span className="text-xs text-red-500">{errors.corretora.message}</span>}
          </div>
          <div className="space-y-1">
            {labelWithTooltip("dyAnual", "DY Anual (%)", "Dividend yield anual esperado. Insira o valor em % (ex: 8.5).")}
            <Input id="dyAnual" type="number" step="0.01" {...register("dyAnual", opcional)} placeholder="ex: 8.5" />
            {errors.dyAnual && <span className="text-xs text-red-500">{errors.dyAnual.message}</span>}
          </div>
        </div>

        {isRendaFixa && (
          <div className="rounded-md border border-[var(--color-border-light)] dark:border-[var(--color-border-dark)] p-4 space-y-4 bg-muted/20">
            <h4 className="text-sm font-semibold">Parâmetros de Renda Fixa</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="rentabilidadeTipo">Tipo de Rentabilidade</Label>
                <Controller
                  control={control}
                  name="rentabilidadeTipo"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="rentabilidadeTipo"><SelectValue placeholder="Opcional" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="prefixado">Prefixado</SelectItem>
                        <SelectItem value="pos_fixado">Pós-fixado</SelectItem>
                        <SelectItem value="indexado">Indexado (Híbrido)</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="space-y-1">
                {labelWithTooltip("indexador", "Indexador", "Taxa de referência para o rendimento, como CDI, IPCA ou SELIC.")}
                <Controller
                  control={control}
                  name="indexador"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="indexador"><SelectValue placeholder="Opcional" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CDI">CDI</SelectItem>
                        <SelectItem value="IPCA">IPCA</SelectItem>
                        <SelectItem value="SELIC">SELIC</SelectItem>
                        <SelectItem value="outro">Outro</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="taxaPercentual">Taxa Percentual (% do CDI ou Pré)</Label>
                <Input id="taxaPercentual" type="number" step="0.01" {...register("taxaPercentual", opcional)} placeholder="ex: 100 ou 10.5" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="spread">Spread (ex: +2% no IPCA+)</Label>
                <Input id="spread" type="number" step="0.01" {...register("spread", opcional)} placeholder="ex: 2" />
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center space-x-2 pt-2">
          <input type="checkbox" id="ativo" className="h-4 w-4 rounded border-gray-300" {...register("ativo")} />
          <Label htmlFor="ativo">Ativo na carteira (Em aberto)</Label>
        </div>

        <div className="flex justify-end space-x-2 pt-4">
          <Button variant="outline" type="button" onClick={closeAtivoModal}>Cancelar</Button>
          <Button type="submit" disabled={isSubmitting}>
            {editingAtivoId ? "Salvar Alterações" : "Adicionar Ativo"}
          </Button>
        </div>
      </form>
    </TooltipProvider>
  );
}
