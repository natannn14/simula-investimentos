import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ThemeMode } from '@/types';

interface ThemeState {
  mode: ThemeMode;
  sidebarCollapsed: boolean;
  toggleMode: () => void;
  setMode: (mode: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: 'light',
      sidebarCollapsed: false,
      toggleMode: () =>
        set((state) => {
          const newMode = state.mode === 'light' ? 'dark' : 'light';
          applyThemeToDOM(newMode);
          return { mode: newMode };
        }),
      setMode: (mode: ThemeMode) => {
        applyThemeToDOM(mode);
        set({ mode });
      },
      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed: boolean) =>
        set({ sidebarCollapsed: collapsed }),
    }),
    {
      name: 'investimentos-theme',
      onRehydrateStorage: () => {
        return (state) => {
          if (state) {
            applyThemeToDOM(state.mode);
          }
        };
      },
    }
  )
);

function applyThemeToDOM(mode: ThemeMode) {
  const root = document.documentElement;
  if (mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}
