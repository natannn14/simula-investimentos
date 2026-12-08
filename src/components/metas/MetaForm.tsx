import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useGoalsStore, useToastStore } from '@/stores';
import { Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription, Button, Input, Label } from '@/components/ui';
import { db } from '@/services/database';
import { addMonths, monthsUntil } from '@/domain/goals';

// Campo apagado chega como NaN e é recusado, em vez de virar zero.
const numero = () => z.coerce.number<number>({ error: 'Preencha um número' });

const metaSchema = z.object({
  nome: z.string().min(1, 'Nome é obrigatório'),
  valorAlvo: numero().min(0.01, 'Valor alvo deve ser maior que 0'),
  valorAtual: numero().min(0, 'Valor atual não pode ser negativo'),
  prazoMeses: numero().min(1, 'Mínimo de 1 mês'),
  taxaRetornoAnual: numero(),
  taxaInflacaoAnual: numero(),
});

type MetaFormValues = z.infer<typeof metaSchema>;

export function MetaForm() {
  const { isMetaModalOpen, closeMetaModal, editingMeta } = useGoalsStore();
  const { addToast, showError } = useToastStore();

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<MetaFormValues>({
    resolver: zodResolver(metaSchema),
    defaultValues: {
      nome: '',
      valorAlvo: 0,
      valorAtual: 0,
      prazoMeses: 120,
      taxaRetornoAnual: 10,
      taxaInflacaoAnual: 4.5,
    }
  });

  useEffect(() => {
    if (editingMeta) {
      reset({
        nome: editingMeta.nome,
        valorAlvo: editingMeta.valorAlvo,
        valorAtual: editingMeta.valorAtual,
        prazoMeses: monthsUntil(new Date(editingMeta.prazo), new Date()),
        taxaRetornoAnual: editingMeta.taxaRetornoAnual ?? 10,
        taxaInflacaoAnual: editingMeta.taxaInflacaoAnual ?? 4.5,
      });
    } else {
      reset({
        nome: '',
        valorAlvo: 0,
        valorAtual: 0,
        prazoMeses: 120,
        taxaRetornoAnual: 10,
        taxaInflacaoAnual: 4.5,
      });
    }
  }, [editingMeta, reset, isMetaModalOpen]);

  const onSubmit = async (data: MetaFormValues) => {
    try {
      const agora = new Date();
      // Prazo não alterado na edição: mantém a data original.
      const mesmoPrazo = editingMeta && data.prazoMeses === monthsUntil(new Date(editingMeta.prazo), agora);
      const prazo = mesmoPrazo ? editingMeta.prazo : addMonths(agora, data.prazoMeses).toISOString();

      const metaData = {
        nome: data.nome,
        valorAlvo: data.valorAlvo,
        valorAtual: data.valorAtual,
        prazo,
        status: 'ativa' as const,
        prioridade: 1,
        cor: '#3b82f6', // Default blue
        taxaRetornoAnual: data.taxaRetornoAnual,
        taxaInflacaoAnual: data.taxaInflacaoAnual,
        updatedAt: new Date().toISOString(),
      };

      if (editingMeta?.id) {
        await db.metas.update(editingMeta.id, metaData);
        addToast('Sua meta foi atualizada com sucesso.', 'success');
      } else {
        await db.metas.add({
          ...metaData,
          createdAt: new Date().toISOString(),
        });
        addToast('Sua nova meta foi criada com sucesso.', 'success');
      }
      closeMetaModal();
    } catch (error) {
      console.error(error);
      showError('Criação/Atualização', 'Erro ao salvar meta');
    }
  };

  return (
    <Modal open={isMetaModalOpen} onOpenChange={closeMetaModal}>
      <ModalContent className="sm:max-w-[500px] bg-card-light dark:bg-card-dark">
        <ModalHeader>
          <ModalTitle>{editingMeta ? 'Editar Meta' : 'Nova Meta'}</ModalTitle>
          <ModalDescription>
            Defina o objetivo, prazo e premissas para calcular o aporte necessário.
          </ModalDescription>
        </ModalHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="nome">Nome da Meta</Label>
            <Input id="nome" placeholder="Ex: Aposentadoria, Casa Própria" {...register('nome')} />
            {errors.nome && <p className="text-xs text-red-500">{errors.nome.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="valorAlvo">Valor Alvo (R$)</Label>
              <Input id="valorAlvo" type="number" step="0.01" {...register('valorAlvo', { valueAsNumber: true })} />
              {errors.valorAlvo && <p className="text-xs text-red-500">{errors.valorAlvo.message}</p>}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="valorAtual">Capital Atual (R$)</Label>
              <Input id="valorAtual" type="number" step="0.01" {...register('valorAtual', { valueAsNumber: true })} />
              {errors.valorAtual && <p className="text-xs text-red-500">{errors.valorAtual.message}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="prazoMeses">Prazo (Meses)</Label>
            <Input id="prazoMeses" type="number" {...register('prazoMeses', { valueAsNumber: true })} />
            {errors.prazoMeses && <p className="text-xs text-red-500">{errors.prazoMeses.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-[var(--color-border-light)] dark:border-[var(--color-border-dark)]">
            <div className="space-y-2">
              <Label htmlFor="taxaRetornoAnual">Premissa: Retorno (% a.a.)</Label>
              <Input id="taxaRetornoAnual" type="number" step="0.1" {...register('taxaRetornoAnual', { valueAsNumber: true })} />
              {errors.taxaRetornoAnual && <p className="text-xs text-red-500">{errors.taxaRetornoAnual.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="taxaInflacaoAnual">Premissa: Inflação (% a.a.)</Label>
              <Input id="taxaInflacaoAnual" type="number" step="0.1" {...register('taxaInflacaoAnual', { valueAsNumber: true })} />
              {errors.taxaInflacaoAnual && <p className="text-xs text-red-500">{errors.taxaInflacaoAnual.message}</p>}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={closeMetaModal}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {editingMeta ? 'Salvar Alterações' : 'Criar Meta'}
            </Button>
          </div>
        </form>
      </ModalContent>
    </Modal>
  );
}
