import { create } from 'zustand';

interface PortfolioState {
  // Add/Edit Modal
  isAtivoModalOpen: boolean;
  editingAtivoId: number | null;
  openAtivoModal: (ativoId?: number) => void;
  closeAtivoModal: () => void;

  // Details Modal
  isDetalhesModalOpen: boolean;
  viewingAtivoId: number | null;
  openDetalhesModal: (ativoId: number) => void;
  closeDetalhesModal: () => void;

  // Allocation Modal
  isAlocacaoModalOpen: boolean;
  openAlocacaoModal: () => void;
  closeAlocacaoModal: () => void;
}

export const usePortfolioStore = create<PortfolioState>((set) => ({
  isAtivoModalOpen: false,
  editingAtivoId: null,
  openAtivoModal: (ativoId?: number) => set({ isAtivoModalOpen: true, editingAtivoId: ativoId || null }),
  closeAtivoModal: () => set({ isAtivoModalOpen: false, editingAtivoId: null }),

  isDetalhesModalOpen: false,
  viewingAtivoId: null,
  openDetalhesModal: (ativoId: number) => set({ isDetalhesModalOpen: true, viewingAtivoId: ativoId }),
  closeDetalhesModal: () => set({ isDetalhesModalOpen: false, viewingAtivoId: null }),

  isAlocacaoModalOpen: false,
  openAlocacaoModal: () => set({ isAlocacaoModalOpen: true }),
  closeAlocacaoModal: () => set({ isAlocacaoModalOpen: false }),
}));
