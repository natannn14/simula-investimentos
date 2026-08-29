import type { TipoAtivo } from '@/types';

/**
 * Fallback values for monthly volatility (standard deviation) 
 * used in Monte Carlo simulations when assets lack sufficient historical data.
 * Values represent typical monthly standard deviations for each class.
 */
export const VOLATILITY_FALLBACKS: Record<TipoAtivo, number> = {
  renda_fixa_pre: 0.005, // ~0.5% per month
  renda_fixa_pos: 0.002, // ~0.2% per month
  renda_fixa_ipca: 0.008, // ~0.8% per month
  fundo: 0.020, // ~2.0% per month
  acao_br: 0.060, // ~6.0% per month
  fii: 0.035, // ~3.5% per month
  etf_br: 0.055, // ~5.5% per month
  etf_eua: 0.040, // ~4.0% per month
  cripto: 0.150, // ~15.0% per month
  outro: 0.050, // ~5.0% per month
};
