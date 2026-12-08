import { usePortfolioStore } from "@/stores/portfolioStore";
import { Button } from "@/components/ui";
import { Plus } from "lucide-react";
import { TituloPagina } from "@/components/TituloPagina";
import { AtivosTable } from "@/components/carteira/AtivosTable";
import { AtivoForm } from "@/components/carteira/AtivoForm";
import { AtivoDetalhesModal } from "@/components/carteira/AtivoDetalhesModal";
import { CarteiraResumo } from "@/components/carteira/CarteiraResumo";
import { CarteiraGrafico } from "@/components/carteira/CarteiraGrafico";
import { Modal, ModalContent, ModalHeader, ModalTitle, ModalDescription } from "@/components/ui/Modal";

export function CarteiraPage() {
  const { isAtivoModalOpen, closeAtivoModal, editingAtivoId, openAtivoModal } = usePortfolioStore();

  return (
    <div className="space-y-8">
      <TituloPagina titulo="Carteira" descricao="O que você tem hoje, quanto pagou e quanto vale.">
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
        <Button onClick={() => openAtivoModal()}>
          <Plus />
          Adicionar Ativo
        </Button>
      </TituloPagina>

      <CarteiraResumo />

      <AtivosTable />
      <div className="max-w-xl">
        <CarteiraGrafico />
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
    </div>
  );
}
