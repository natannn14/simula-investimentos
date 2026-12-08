import { useState, useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/services/database";
import { usePortfolioStore } from "@/stores/portfolioStore";
import { useToastStore } from "@/stores/toastStore";
import { Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription, Button, Input, Label } from "@/components/ui";
import { calculateAllocation } from "@/domain/finance/allocation";
import type { ClasseAtivo, AlocacaoMeta } from "@/types";

const CLASSES_DISPONIVEIS: { value: ClasseAtivo; label: string }[] = [
  { value: "renda_variavel", label: "Renda Variável" },
  { value: "renda_fixa", label: "Renda Fixa" },
  { value: "multimercado", label: "Multimercado" },
  { value: "cambial", label: "Cambial" },
  { value: "cripto", label: "Cripto" },
  { value: "alternativo", label: "Alternativo" }
];

export function AlocacaoModal() {
  const { isAlocacaoModalOpen, closeAlocacaoModal } = usePortfolioStore();
  const { addToast, showError } = useToastStore();
  
  const alocacaoSalva = useLiveQuery(() => db.alocacaoMeta.toArray(), []);
  // Só o que o usuário editou fica em estado; o resto vem do banco.
  const [edicoes, setEdicoes] = useState<Record<string, string>>({});
  const metas = useMemo(() => {
    const salvas: Record<string, string> = {};
    CLASSES_DISPONIVEIS.forEach(c => { salvas[c.value] = "0"; });
    alocacaoSalva?.forEach(meta => { salvas[meta.classe] = meta.percentualMeta.toString(); });
    return { ...salvas, ...edicoes };
  }, [alocacaoSalva, edicoes]);

  const fechar = () => {
    setEdicoes({});
    closeAlocacaoModal();
  };

  const validation = useMemo(() => {
    const slices = CLASSES_DISPONIVEIS.map(c => ({
      label: c.label,
      targetPercent: parseFloat(metas[c.value] || "0")
    }));
    return calculateAllocation(slices);
  }, [metas]);

  const handleSave = async () => {
    if (!validation.valid) {
      showError("Salvar alocação", "A soma das metas deve ser exatamente 100%");
      return;
    }

    try {
      await db.transaction('rw', db.alocacaoMeta, async () => {
        await db.alocacaoMeta.clear();
        const now = new Date().toISOString();
        
        const payload: AlocacaoMeta[] = CLASSES_DISPONIVEIS
          .map((c, i) => ({
            classe: c.value,
            percentualMeta: parseFloat(metas[c.value] || "0"),
            percentualAtual: 0, // Should be calculated later,
            tolerancia: 5,
            prioridade: i + 1,
            createdAt: now,
            updatedAt: now,
          }))
          .filter(p => p.percentualMeta > 0);

        if (payload.length > 0) {
          await db.alocacaoMeta.bulkAdd(payload);
        }
      });
      addToast("Metas de alocação atualizadas", "success");
      fechar();
    } catch {
      showError("Salvar alocação", "Falha ao gravar metas no banco");
    }
  };

  return (
    <Modal open={isAlocacaoModalOpen} onOpenChange={(open) => !open && fechar()}>
      <ModalContent className="max-w-md">
        <ModalHeader>
          <ModalTitle>Objetivos de Alocação</ModalTitle>
          <ModalDescription>Defina a porcentagem alvo para cada classe de ativo.</ModalDescription>
        </ModalHeader>

        <div className="space-y-4 py-4">
          {CLASSES_DISPONIVEIS.map(classe => (
            <div key={classe.value} className="flex items-center justify-between">
              <Label className="w-1/2">{classe.label}</Label>
              <div className="flex items-center w-1/2 gap-2">
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={metas[classe.value]}
                  onChange={(e) => setEdicoes({ ...edicoes, [classe.value]: e.target.value })}
                  className="text-right"
                />
                <span className="text-sm font-medium text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)] w-6">%</span>
              </div>
            </div>
          ))}

          <div className="pt-4 border-t mt-4 flex items-center justify-between">
            <span className="font-semibold text-sm">Total:</span>
            <span className={`font-bold ${validation.valid ? 'text-green-500' : 'text-red-500'}`}>
              {validation.totalPercent}%
            </span>
          </div>
          {!validation.valid && (
            <p className="text-xs text-red-500 text-right">
              Desvio de {validation.deviation}% (A soma deve ser 100%)
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={fechar}>Cancelar</Button>
          <Button onClick={handleSave} disabled={!validation.valid}>Salvar</Button>
        </div>
      </ModalContent>
    </Modal>
  );
}
