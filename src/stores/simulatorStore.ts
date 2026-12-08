import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { SIMULATOR_KEY, DEMO_SIMULATOR_KEY, isDemo } from '@/services/demo';
export type Cenario = 'pessimista' | 'medio' | 'otimista' | 'personalizado';
export type MetodoSimulacao = 'deterministico' | 'monte_carlo';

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
  metodo: MetodoSimulacao;
  parametros: SimulacaoParametrosUI;
  cenario: Cenario;
  taxaRendaPassiva: number; // monthly rate in % (e.g. 0.5)
  
  // Monte Carlo State
  isSimulating: boolean;
  simulationProgress: number;
  monteCarloResultados: any | null; // We can use the worker type
  
  // Comparison State
  simulacoesSelecionadas: number[]; // IDs of simulations to compare

  // Actions
  setMetodo: (metodo: MetodoSimulacao) => void;
  setParametros: (params: Partial<SimulacaoParametrosUI>) => void;
  setCenario: (cenario: Cenario) => void;
  setTaxaRendaPassiva: (taxa: number) => void;
  setSimulating: (isSimulating: boolean, progress?: number) => void;
  setMonteCarloResultados: (resultados: any | null) => void;
  toggleSimulacaoSelecionada: (id: number) => void;
  clearSimulacoesSelecionadas: () => void;
}

export const CENARIOS_PRESETS = {
  pessimista: { taxaRetornoAnual: 6, taxaInflacao: 8 },
  medio: { taxaRetornoAnual: 10, taxaInflacao: 4.5 },
  otimista: { taxaRetornoAnual: 15, taxaInflacao: 3 },
};

/** Versões antigas salvavam texto no navegador: converte e descarta o que não for número. */
function lerParametros(salvos: Record<string, unknown> | undefined, padrao: SimulacaoParametrosUI) {
  const parametros = { ...padrao, ...salvos } as Record<string, unknown>;
  for (const [campo, valorPadrao] of Object.entries(padrao)) {
    if (typeof valorPadrao !== 'number') continue;
    const valor = parametros[campo];
    const numero = valor === '' || valor === null ? NaN : Number(valor);
    parametros[campo] = Number.isFinite(numero) ? numero : valorPadrao;
  }
  return parametros as unknown as SimulacaoParametrosUI;
}

export const useSimulatorStore = create<SimulatorState>()(
  persist(
    (set) => ({
      metodo: 'deterministico',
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
      isSimulating: false,
      simulationProgress: 0,
      monteCarloResultados: null,
      simulacoesSelecionadas: [],

      setMetodo: (metodo) => set({ metodo }),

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

      setSimulating: (isSimulating, progress = 0) => 
        set({ isSimulating, simulationProgress: progress }),
        
      setMonteCarloResultados: (resultados) => 
        set({ monteCarloResultados: resultados }),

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
      // A demonstração guarda os parâmetros à parte, como faz com o banco.
      name: isDemo() ? DEMO_SIMULATOR_KEY : SIMULATOR_KEY,
      merge: (persisted, current) => {
        const salvo = (persisted ?? {}) as Partial<SimulatorState>;
        return {
          ...current,
          ...salvo,
          parametros: lerParametros(salvo.parametros as unknown as Record<string, unknown>, current.parametros),
        };
      },
      partialize: (state) => ({ 
        metodo: state.metodo,
        taxaRendaPassiva: state.taxaRendaPassiva,
        cenario: state.cenario,
        parametros: state.parametros 
      }),
    }
  )
);
