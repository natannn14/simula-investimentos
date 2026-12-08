import { db } from './database';
import type { MarketData } from '@/types';

const BRAPI_BASE_URL = 'https://brapi.dev/api';

interface BrapiResult {
  symbol: string;
  currency?: string;
  regularMarketPrice?: number;
  historicalDataPrice?: { date: number; close: number | null }[]; // date em segundos
}

export type SyncResult = { ok: true } | { ok: false; motivo: string };

const falha = (motivo: string): SyncResult => ({ ok: false, motivo });

const MOTIVOS: Record<number, string> = {
  401: 'token recusado pela brapi',
  403: 'token recusado pela brapi',
  404: 'código não encontrado na brapi',
  429: 'limite de consultas da brapi atingido',
};

const precoValido = (valor: unknown): valor is number => typeof valor === 'number' && valor > 0;

export async function syncAssetMarketData(ticker: string, token: string): Promise<SyncResult> {
  const url = `${BRAPI_BASE_URL}/quote/${encodeURIComponent(ticker)}?range=5y&interval=1mo&token=${encodeURIComponent(token)}`;

  let result: BrapiResult | undefined;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) return falha(MOTIVOS[response.status] ?? 'a brapi respondeu com erro');
    result = (await response.json()).results?.[0];
  } catch {
    return falha('sem resposta da brapi');
  }

  const precoAtual = result?.regularMarketPrice;
  if (!result || !precoValido(precoAtual)) return falha('a brapi não devolveu preço');

  const updatedAt = new Date().toISOString();
  const pontos = (result.historicalDataPrice ?? []).filter((p): p is { date: number; close: number } => precoValido(p.close));
  const historico: MarketData[] = pontos.map((ponto, i) => ({
    ticker,
    data: new Date(ponto.date * 1000).toISOString(),
    preco: ponto.close,
    variacao: i === 0 ? 0 : ponto.close / pontos[i - 1].close - 1,
    fonte: 'api',
    updatedAt,
  }));

  try {
    const mesmoTicker = await db.ativos.where('ticker').equals(ticker).toArray();
    const ativos = mesmoTicker.filter((a) => a.moeda === (result.currency ?? 'BRL'));
    if (ativos.length === 0) return falha('a cotação veio em outra moeda');

    // Tudo ou nada: o histórico antigo só sai se o novo entrar.
    await db.transaction('rw', db.ativos, db.marketData, async () => {
      for (const ativo of ativos) await db.ativos.update(ativo.id!, { precoAtual, updatedAt });
      if (historico.length === 0) return;
      const antigos = await db.marketData.where('ticker').equals(ticker).toArray();
      await db.marketData.bulkDelete(antigos.filter((md) => md.fonte === 'api').map((md) => md.id!));
      await db.marketData.bulkAdd(historico);
    });
    return { ok: true };
  } catch (error) {
    console.error(`Falha ao gravar a cotação de ${ticker}`, error);
    return falha('não foi possível gravar no navegador');
  }
}
