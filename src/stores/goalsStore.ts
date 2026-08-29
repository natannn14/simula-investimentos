import { create } from 'zustand';
import type { Meta } from '@/types';

interface GoalsState {
  isMetaModalOpen: boolean;
  editingMeta?: Meta;

  openMetaModal: (meta?: Meta) => void;
  closeMetaModal: () => void;
}

export const useGoalsStore = create<GoalsState>((set) => ({
  isMetaModalOpen: false,
  editingMeta: undefined,

  openMetaModal: (meta = undefined) =>
    set({ isMetaModalOpen: true, editingMeta: meta }),

  closeMetaModal: () =>
    set({ isMetaModalOpen: false, editingMeta: undefined }),
}));
