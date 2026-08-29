import { db } from './database';
import type { MarketData } from '@/types';

const BRAPI_BASE_URL = 'https://brapi.dev/api';

interface BrapiHistoricalData {
  date: number; // Unix timestamp in seconds
  close: number;
}

interface BrapiResult {
  symbol: string;
  regularMarketPrice: number;
  historicalDataPrice?: BrapiHistoricalData[];
}

interface BrapiResponse {
  results?: BrapiResult[];
  error?: string;
  message?: string;
}

export async function syncAssetMarketData(ticker: string, token: string): Promise<boolean> {
  try {
    const url = `${BRAPI_BASE_URL}/quote/${ticker}?range=5y&interval=1mo&token=${token}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      console.error(`Brapi error for ${ticker}: ${response.statusText}`);
      return false;
    }

    const data: BrapiResponse = await response.json();
    
    if (data.error || !data.results || data.results.length === 0) {
      console.error(`Brapi API error for ${ticker}: ${data.message || data.error}`);
      return false;
    }

    const result = data.results[0];
    const currentPrice = result.regularMarketPrice;

    // 1. Atualizar o preço atual na tabela de ativos
    const ativo = await db.ativos.where('ticker').equals(ticker).first();
    if (ativo) {
      await db.ativos.update(ativo.id!, {
        precoAtual: currentPrice,
        updatedAt: new Date().toISOString()
      });
    }

    // 2. Inserir histórico
    if (result.historicalDataPrice && result.historicalDataPrice.length > 0) {
      // Limpar histórico antigo da API para esse ticker (opcional, ou apenas dar upsert)
      const existingHistory = await db.marketData.where('ticker').equals(ticker).toArray();
      const apiIdsToDelete = existingHistory.filter(md => md.fonte === 'api').map(md => md.id!);
      if (apiIdsToDelete.length > 0) {
        await db.marketData.bulkDelete(apiIdsToDelete);
      }

      const historicalEntries: MarketData[] = result.historicalDataPrice.map((item, index, arr) => {
        const data = new Date(item.date * 1000).toISOString();
        let variacao = 0;
        if (index > 0) {
          variacao = (item.close / arr[index - 1].close) - 1;
        }

        return {
          ticker,
          data,
          preco: item.close,
          variacao,
          fonte: 'api',
          updatedAt: new Date().toISOString()
        };
      });

      await db.marketData.bulkAdd(historicalEntries);
    }

    return true;
  } catch (error) {
    console.error(`Falha ao sincronizar dados de ${ticker}`, error);
    return false;
  }
}
