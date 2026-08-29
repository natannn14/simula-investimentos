import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Cenario = 'pessimista' | 'medio' | 'otimista' | 'personalizado';

export interface SimulacaoParametrosUI {
  horizonte: number;
  aporteMensal: number;
  taxaCrescimentoAporte: number;
  reinvestirDividendos: boolean;
  valorInicial: number;
  taxaRetornoAnual: number;
  taxaInflacao: number;
}

interface SimulatorState {
  // Form State
  parametros: SimulacaoParametrosUI;
  cenario: Cenario;
  taxaRendaPassiva: number; // monthly rate in % (e.g. 0.5)
  
  // Comparison State
  simulacoesSelecionadas: number[]; // IDs of simulations to compare

  // Actions
  setParametros: (params: Partial<SimulacaoParametrosUI>) => void;
  setCenario: (cenario: Cenario) => void;
  setTaxaRendaPassiva: (taxa: number) => void;
  toggleSimulacaoSelecionada: (id: number) => void;
  clearSimulacoesSelecionadas: () => void;
}

const CENARIOS_PRESETS = {
  pessimista: { taxaRetornoAnual: 6, taxaInflacao: 8 },
  medio: { taxaRetornoAnual: 10, taxaInflacao: 4.5 },
  otimista: { taxaRetornoAnual: 15, taxaInflacao: 3 },
};

export const useSimulatorStore = create<SimulatorState>()(
  persist(
    (set) => ({
      parametros: {
        horizonte: 120, // 10 years
        aporteMensal: 1000,
        taxaCrescimentoAporte: 0,
        reinvestirDividendos: true,
        valorInicial: 0,
        taxaRetornoAnual: CENARIOS_PRESETS.medio.taxaRetornoAnual,
        taxaInflacao: CENARIOS_PRESETS.medio.taxaInflacao,
      },
      cenario: 'medio',
      taxaRendaPassiva: 0.5,
      simulacoesSelecionadas: [],

      setParametros: (params) =>
        set((state) => ({
          parametros: { ...state.parametros, ...params },
        })),

      setCenario: (cenario) =>
        set((state) => {
          if (cenario !== 'personalizado') {
            return {
              cenario,
              parametros: {
                ...state.parametros,
                taxaRetornoAnual: CENARIOS_PRESETS[cenario].taxaRetornoAnual,
                taxaInflacao: CENARIOS_PRESETS[cenario].taxaInflacao,
              },
            };
          }
          return { cenario };
        }),

      setTaxaRendaPassiva: (taxa) => set({ taxaRendaPassiva: taxa }),

      toggleSimulacaoSelecionada: (id) =>
        set((state) => {
          const selected = state.simulacoesSelecionadas;
          if (selected.includes(id)) {
            return { simulacoesSelecionadas: selected.filter((sId) => sId !== id) };
          }
          // Limit to max 3 comparisons
          if (selected.length >= 3) {
            return { simulacoesSelecionadas: [...selected.slice(1), id] };
          }
          return { simulacoesSelecionadas: [...selected, id] };
        }),

      clearSimulacoesSelecionadas: () => set({ simulacoesSelecionadas: [] }),
    }),
    {
      name: 'simula-investimentos-simulator-store',
      partialize: (state) => ({ 
        taxaRendaPassiva: state.taxaRendaPassiva,
        cenario: state.cenario,
        parametros: state.parametros 
      }),
    }
  )
);
