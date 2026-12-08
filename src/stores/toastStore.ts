import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
  saindo?: boolean;
}

interface ToastState {
  toasts: ToastMessage[];
  addToast: (message: string, type?: ToastType) => void;
  removeToast: (id: string) => void;
  
  // Helper for the required standard error message
  showError: (action: string, reason: string) => void;
}

const SAIDA_MS = 160;

export const useToastStore = create<ToastState>((set) => {
  // Marca o aviso como "saindo" para a transição acontecer e depois o remove.
  const removeToast = (id: string) => {
    set((state) => ({ toasts: state.toasts.map((t) => (t.id === id ? { ...t, saindo: true } : t)) }));
    setTimeout(() => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })), SAIDA_MS);
  };

  const mostrar = (message: string, type: ToastType, duracao: number) => {
    const id = Math.random().toString(36).substring(2, 9);
    set((state) => ({ toasts: [...state.toasts, { id, type, message }] }));
    setTimeout(() => removeToast(id), duracao);
  };

  return {
    toasts: [],
    addToast: (message, type = 'info') => mostrar(message, type, 5000),
    removeToast,
    showError: (_action, reason) => mostrar(`${reason}. Tente novamente.`, 'error', 6000),
  };
});
