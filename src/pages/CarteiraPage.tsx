import { usePortfolioStore } from "@/stores/portfolioStore";
import { Button } from "@/components/ui";
import { Plus, Target } from "lucide-react";
import { AtivosTable } from "@/components/carteira/AtivosTable";
import { AtivoForm } from "@/components/carteira/AtivoForm";
import { AtivoDetalhesModal } from "@/components/carteira/AtivoDetalhesModal";
import { CarteiraResumo } from "@/components/carteira/CarteiraResumo";
import { CarteiraGrafico } from "@/components/carteira/CarteiraGrafico";
import { AlocacaoModal } from "@/components/carteira/AlocacaoModal";
import { Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription } from "@/components/ui/Modal";

export function CarteiraPage() {
  const { isAtivoModalOpen, closeAtivoModal, editingAtivoId, openAtivoModal, openAlocacaoModal } = usePortfolioStore();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Carteira</h2>
          <p className="text-muted-foreground mt-1">
            Gerencie seus ativos, visualize sua alocação e retornos.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 xl:justify-end">
          <Button variant="outline" onClick={async () => {
            const { exportToExcel } = await import('@/services/reports/excel');
            await exportToExcel();
          }}>
            Excel
          </Button>
          <Button variant="outline" onClick={async () => {
            const { exportPortfolioToPDF } = await import('@/services/reports/pdf');
            await exportPortfolioToPDF();
          }}>
            PDF
          </Button>
          <Button variant="outline" onClick={openAlocacaoModal}>
            <Target className="mr-2 h-4 w-4" />
            Metas de Alocação
          </Button>
          <Button onClick={() => openAtivoModal()}>
            <Plus className="mr-2 h-4 w-4" />
            Adicionar Ativo
          </Button>
        </div>
      </div>

      <CarteiraResumo />

      <div className="grid grid-cols-1 2xl:grid-cols-12 gap-6">
        <div className="min-w-0 2xl:col-span-9">
          <AtivosTable />
        </div>
        <div className="min-w-0 2xl:col-span-3">
          <CarteiraGrafico />
        </div>
      </div>

      {/* Modais Independentes */}
      <Modal open={isAtivoModalOpen} onOpenChange={(open) => !open && closeAtivoModal()}>
        <ModalContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <ModalHeader>
            <ModalTitle>{editingAtivoId ? "Editar Ativo" : "Novo Ativo"}</ModalTitle>
            <ModalDescription>
              Preencha os detalhes do ativo. Os cálculos de retorno serão automáticos.
            </ModalDescription>
          </ModalHeader>
          <div className="py-4">
            <AtivoForm />
          </div>
        </ModalContent>
      </Modal>

      <AtivoDetalhesModal />
      <AlocacaoModal />
    </div>
  );
}
