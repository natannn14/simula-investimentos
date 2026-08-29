import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastState {
  toasts: ToastMessage[];
  addToast: (message: string, type?: ToastType) => void;
  removeToast: (id: string) => void;
  
  // Helper for the required standard error message
  showError: (action: string, reason: string) => void;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  
  addToast: (message: string, type: ToastType = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    set((state) => ({
      toasts: [...state.toasts, { id, type, message }]
    }));
    
    // Auto remove after 5 seconds
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id)
      }));
    }, 5000);
  },
  
  removeToast: (id: string) => 
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id)
    })),
    
  showError: (action: string, reason: string) => {
    const message = `${action} não pôde ser concluída: ${reason}. Tente novamente.`;
    set((state) => {
      const id = Math.random().toString(36).substring(2, 9);
      // Auto remove error after 6 seconds
      setTimeout(() => {
        set((s) => ({
          toasts: s.toasts.filter((t) => t.id !== id)
        }));
      }, 6000);
      
      return {
        toasts: [...state.toasts, { id, type: 'error', message }]
      };
    });
  }
}));
