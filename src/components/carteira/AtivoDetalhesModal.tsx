import { useEffect, useState } from "react";
import { db } from "@/services/database";
import type { Ativo } from "@/types";
import { usePortfolioStore } from "@/stores/portfolioStore";
import { Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription, Button } from "@/components/ui";
import { formatCurrency, formatPercent } from "@/utils/format";

export function AtivoDetalhesModal() {
  const { isDetalhesModalOpen, viewingAtivoId, closeDetalhesModal } = usePortfolioStore();
  const [ativo, setAtivo] = useState<Ativo | null>(null);

  useEffect(() => {
    async function loadAtivo() {
      if (viewingAtivoId) {
        const data = await db.ativos.get(viewingAtivoId);
        setAtivo(data || null);
      }
    }
    if (isDetalhesModalOpen) {
      loadAtivo();
    } else {
      setAtivo(null);
    }
  }, [viewingAtivoId, isDetalhesModalOpen]);

  return (
    <Modal open={isDetalhesModalOpen} onOpenChange={(open) => !open && closeDetalhesModal()}>
      <ModalContent className="max-w-2xl">
        <ModalHeader>
          <ModalTitle>Detalhes do Ativo</ModalTitle>
          <ModalDescription>Informações completas cadastradas</ModalDescription>
        </ModalHeader>
        
        {ativo ? (
          <div className="grid grid-cols-2 gap-4 text-sm mt-4">
            <div>
              <span className="font-semibold text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">Ticker:</span>
              <p className="text-base font-medium">{ativo.ticker}</p>
            </div>
            <div>
              <span className="font-semibold text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">Nome:</span>
              <p className="text-base font-medium">{ativo.nome}</p>
            </div>
            <div>
              <span className="font-semibold text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">Tipo / Classe:</span>
              <p>{ativo.tipo.toUpperCase()} / {ativo.classe.toUpperCase()}</p>
            </div>
            <div>
              <span className="font-semibold text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">Status:</span>
              <p>{ativo.ativo ? "Ativo" : "Inativo"}</p>
            </div>
            <div>
              <span className="font-semibold text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">Quantidade:</span>
              <p>{ativo.quantidade.toLocaleString()}</p>
            </div>
            <div>
              <span className="font-semibold text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">Preço Médio / Preço Atual:</span>
              <p>{formatCurrency(ativo.precoMedio)} / {formatCurrency(ativo.precoAtual)}</p>
            </div>
            <div>
              <span className="font-semibold text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">Data da Compra:</span>
              <p>{new Date(ativo.dataCompra).toLocaleDateString()}</p>
            </div>
            <div>
              <span className="font-semibold text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">Corretora:</span>
              <p>{ativo.corretora}</p>
            </div>

            {ativo.tipo.startsWith('renda_fixa') && (
              <div className="col-span-2 mt-2 pt-2 border-t">
                <h4 className="font-semibold mb-2">Parâmetros de Renda Fixa</h4>
                <div className="grid grid-cols-2 gap-4">
                  {ativo.rentabilidadeTipo && (
                    <div>
                      <span className="font-semibold text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">Tipo de Rentabilidade:</span>
                      <p className="capitalize">{ativo.rentabilidadeTipo.replace('_', ' ')}</p>
                    </div>
                  )}
                  {ativo.indexador && (
                    <div>
                      <span className="font-semibold text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">Indexador:</span>
                      <p>{ativo.indexador}</p>
                    </div>
                  )}
                  {ativo.taxaPercentual && (
                    <div>
                      <span className="font-semibold text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">Taxa Percentual:</span>
                      <p>{formatPercent(ativo.taxaPercentual / 100)}</p>
                    </div>
                  )}
                  {ativo.spread && (
                    <div>
                      <span className="font-semibold text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">Spread:</span>
                      <p>+{formatPercent(ativo.spread / 100)}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {ativo.notas && (
              <div className="col-span-2 mt-2 pt-2 border-t">
                <span className="font-semibold text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">Notas:</span>
                <p className="mt-1">{ativo.notas}</p>
              </div>
            )}
          </div>
        ) : (
          <div className="py-8 text-center text-[var(--color-text-secondary)] dark:text-[var(--color-text-dark-secondary)]">Carregando...</div>
        )}

        <div className="flex justify-end pt-4 border-t mt-4">
          <Button onClick={closeDetalhesModal}>Fechar</Button>
        </div>
      </ModalContent>
    </Modal>
  );
}
