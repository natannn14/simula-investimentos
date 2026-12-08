import type { Ativo, MarketData } from '@/types';
import { VOLATILITY_FALLBACKS } from '@/config/volatility';
import { db } from '@/services/database';

export interface AssetStatistics {
  ticker: string;
  meanMonthlyReturn: number;
  monthlyVolatility: number;
  hasInsufficientData: boolean;
  historyLength: number; // in months
  weight: number; // weight in the portfolio
  usedFallback: boolean; // sem histórico: retorno e oscilação são premissas padrão
  usesMockData: boolean; // histórico sorteado, não veio do mercado
}

export interface PortfolioStatistics {
  weightedMeanReturn: number;
  weightedVolatility: number;
  hasInsufficientData: boolean; // true if ANY asset used fallback
  assetsStats: AssetStatistics[];
  foreignCurrencyAssets: number; // ativos fora do cálculo por não estarem em reais
}

/**
 * Calculates mean and standard deviation for an array of numbers.
 */
function calculateMeanAndStdDev(values: number[]): { mean: number; stdDev: number } {
  if (values.length === 0) return { mean: 0, stdDev: 0 };
  if (values.length === 1) return { mean: values[0], stdDev: 0 };

  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  
  const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
  const variance = squaredDiffs.reduce((sum, val) => sum + val, 0) / (values.length - 1); // Sample variance
  
  return { mean, stdDev: Math.sqrt(variance) };
}

/**
 * Ordena o histórico por data e descarta os pontos fictícios quando há dados reais.
 */
export function selectHistory(history: MarketData[]): MarketData[] {
  const real = history.filter(md => md.fonte !== 'mock');
  const chosen = real.length > 0 ? real : history;
  return [...chosen].sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime());
}

/**
 * Computes historical returns for a given asset from MarketData.
 * Limit to last 60 months. 
 */
export async function getAssetStatistics(ativo: Ativo, totalPortfolioValue: number): Promise<AssetStatistics> {
  const weight = totalPortfolioValue > 0 ? (ativo.precoAtual * ativo.quantidade) / totalPortfolioValue : 0;
  
  const history = selectHistory(await db.marketData.where('ticker').equals(ativo.ticker).toArray());
  
  // Get up to the last 60 months of data
  const recentHistory = history.slice(-61); // Need 61 prices for 60 returns if we calculate from price, but DB has `variacao` which is already the return!

  // Let's use `variacao` directly from the last 60 entries
  const returns = recentHistory.slice(-60).map(md => md.variacao);
  
  const historyLength = returns.length;
  let hasInsufficientData = false;
  let meanMonthlyReturn = 0;
  let monthlyVolatility = 0;

  if (historyLength < 60) {
    hasInsufficientData = true;
  }

  if (historyLength > 1) {
    const stats = calculateMeanAndStdDev(returns);
    meanMonthlyReturn = stats.mean;
    monthlyVolatility = stats.stdDev;
    
    // If it has SOME history but < 60, we still use its history but flag it
  } else {
    // Fallback if no history or only 1 data point
    hasInsufficientData = true;
    
    // For return fallback, we can use a conservative default based on type, 
    // or just assume a base 0.5% for fixed income and 1% for variable if nothing else is known.
    if (ativo.classe === 'renda_fixa') {
      meanMonthlyReturn = 0.008; // 0.8%
    } else {
      meanMonthlyReturn = 0.01; // 1.0%
    }

    // Volatility fallback from config
    monthlyVolatility = VOLATILITY_FALLBACKS[ativo.tipo] || 0.05;
  }

  return {
    ticker: ativo.ticker,
    meanMonthlyReturn,
    monthlyVolatility,
    hasInsufficientData,
    historyLength,
    weight,
    usedFallback: historyLength <= 1,
    usesMockData: historyLength > 1 && recentHistory.some(md => md.fonte === 'mock')
  };
}

/**
 * Calculates aggregate portfolio statistics (weighted return and volatility).
 * Note: Assumes zero covariance (correlation = 0) between assets for simplicity,
 * which may under/over estimate real risk.
 */
export async function calculatePortfolioStatistics(ativos: Ativo[]): Promise<PortfolioStatistics> {
  // Filter only active assets
  const allActive = ativos.filter(a => a.ativo);
  // O simulador trabalha em reais e o app não tem câmbio para converter.
  const activeAtivos = allActive.filter(a => a.moeda === 'BRL');
  const totalValue = activeAtivos.reduce((sum, a) => sum + (a.precoAtual * a.quantidade), 0);

  const statsPromises = activeAtivos.map(a => getAssetStatistics(a, totalValue));
  const assetsStats = await Promise.all(statsPromises);

  let weightedMeanReturn = 0;
  let weightedVariance = 0; // Variance = (weight * stdDev)^2 assuming 0 correlation
  let hasInsufficientData = false;

  assetsStats.forEach(stat => {
    weightedMeanReturn += stat.meanMonthlyReturn * stat.weight;
    weightedVariance += Math.pow(stat.weight * stat.monthlyVolatility, 2);
    if (stat.hasInsufficientData) {
      hasInsufficientData = true;
    }
  });

  const weightedVolatility = Math.sqrt(weightedVariance);

  return {
    weightedMeanReturn,
    weightedVolatility,
    hasInsufficientData,
    assetsStats,
    foreignCurrencyAssets: allActive.length - activeAtivos.length
  };
}

/**
 * Generates mock historical market data for all active assets in the database.
 * Explicitly marks `fonte: 'mock'` so it can be distinguished from real data.
 */
export async function generateMockMarketData() {
  const ativos = await db.ativos.filter(a => a.ativo).toArray();
  const today = new Date();
  
  const newRecords: MarketData[] = [];

  for (const ativo of ativos) {
    const baseReturn = ativo.classe === 'renda_fixa' ? 0.008 : 0.01;
    const volatility = VOLATILITY_FALLBACKS[ativo.tipo] || 0.05;
    let currentPrice = ativo.precoMedio || 100; // Start at average price or 100

    // 60 months of history
    for (let i = 60; i >= 0; i--) {
      const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
      
      // Box-Muller for random mock variations
      let u = 0, v = 0;
      while(u === 0) u = Math.random(); 
      while(v === 0) v = Math.random();
      const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
      
      const variation = baseReturn + z * volatility;
      currentPrice = currentPrice * (1 + variation);

      newRecords.push({
        ticker: ativo.ticker,
        data: date.toISOString(),
        preco: Number(currentPrice.toFixed(2)),
        variacao: variation,
        fonte: 'mock', // EXPLICITLY MARKED AS MOCK
        updatedAt: new Date().toISOString()
      });
    }
  }

  // Clear existing mock data before inserting new ones to avoid duplicates
  const existingMocks = await db.marketData.where('fonte').equals('mock').primaryKeys();
  await db.marketData.bulkDelete(existingMocks as number[]);
  
  await db.marketData.bulkAdd(newRecords);
}
