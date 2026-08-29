// ============================================================
// Types for: Ativos (Assets)
// ============================================================
export type TipoAtivo =
  | 'acao_br'
  | 'fii'
  | 'etf_br'
  | 'etf_eua'
  | 'renda_fixa_pre'
  | 'renda_fixa_pos'
  | 'renda_fixa_ipca'
  | 'cripto'
  | 'fundo'
  | 'outro';

export type ClasseAtivo =
  | 'renda_variavel'
  | 'renda_fixa'
  | 'multimercado'
  | 'cambial'
  | 'cripto'
  | 'alternativo';

export interface Ativo {
  id?: number;
  ticker: string;
  nome: string;
  tipo: TipoAtivo;
  classe: ClasseAtivo;
  moeda: 'BRL' | 'USD' | 'EUR';
  quantidade: number;
  precoMedio: number;
  precoAtual: number;
  dataCompra: string; // ISO date
  corretora: string;
  setor?: string;
  notas?: string;
  ativo: boolean; // se ainda está na carteira
  
  // Renda Fixa specific fields
  rentabilidadeTipo?: 'prefixado' | 'pos_fixado' | 'indexado';
  indexador?: 'CDI' | 'IPCA' | 'SELIC' | 'outro';
  taxaPercentual?: number; // ex: 100 (% do CDI) ou 10 (% prefixado)
  spread?: number; // ex: 2 (CDI + 2%)
  tributacao?: TipoTributacao; // override if needed
  
  // Projections
  dyAnual?: number; // Dividend yield anual esperado (ex: 8.5 para 8.5%)

  createdAt: string;
  updatedAt: string;
}

// ============================================================
// Types for: Aportes e Regras (Contribution Rules)
// ============================================================
export type FrequenciaAporte = 'mensal' | 'quinzenal' | 'semanal' | 'anual' | 'unico';

export interface AporteRegra {
  id?: number;
  nome: string;
  valorBase: number;
  frequencia: FrequenciaAporte;
  diaExecucao: number; // dia do mês (1-31)
  taxaCrescimento: number; // % anual de aumento no aporte
  dataInicio: string;
  dataFim?: string;
  ativo: boolean;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// Types for: Alocação Meta (Target Allocation)
// ============================================================
export interface AlocacaoMeta {
  id?: number;
  classe: ClasseAtivo;
  subclasse?: string;
  percentualMeta: number; // 0-100
  percentualAtual: number;
  tolerancia: number; // % de desvio aceito
  prioridade: number; // ordem de rebalanceamento
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// Types for: Simulações (Simulations)
// ============================================================
export type TipoSimulacao = 'deterministico' | 'monte_carlo';

export interface Simulacao {
  id?: number;
  nome: string;
  tipo: TipoSimulacao;
  parametros: SimulacaoParametros;
  resultados?: SimulacaoResultados;
  dataCriacao: string;
  dataExecucao?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SimulacaoParametros {
  horizonte: number; // meses
  taxaRetornoAnual: number;
  taxaInflacao: number;
  volatilidade?: number; // para Monte Carlo
  numSimulacoes?: number; // para Monte Carlo
  aporteMensal: number;
  taxaCrescimentoAporte: number;
  valorInicial: number;
}

export interface SimulacaoResultados {
  totalContributed: number;
  totalAppreciation: number;
  totalDividends: number;
  totalFees: number;
  totalTaxes: number;
  finalValueNominal: number;
  finalValueReal: number;
  nominalReturnPercent: number;
  realReturnPercent: number;
  totalEarnings: number;
  serie?: SerieTemporalPonto[];
  percentis?: PercentilMonteCarlo; // para Monte Carlo
}

export interface SerieTemporalPonto {
  mes: number;
  valorNominal: number;
  valorReal: number;
  aportesAcumulados: number;
}

export interface PercentilMonteCarlo {
  p5: number;
  p25: number;
  p50: number;
  p75: number;
  p95: number;
}

// ============================================================
// Types for: Metas (Goals)
// ============================================================
export type StatusMeta = 'ativa' | 'concluida' | 'pausada' | 'cancelada';

export interface Meta {
  id?: number;
  nome: string;
  descricao?: string;
  valorAlvo: number;
  valorAtual: number;
  prazo: string; // ISO date
  prioridade: number;
  status: StatusMeta;
  cor: string; // hex color for UI
  icone?: string;
  taxaRetornoAnual: number;
  taxaInflacaoAnual: number;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// Types for: Configurações (Settings)
// ============================================================
export interface Configuracao {
  id?: number;
  chave: string;
  valor: string;
  tipo: 'string' | 'number' | 'boolean' | 'json';
  categoria: 'geral' | 'aparencia' | 'notificacoes' | 'exportacao' | 'impostos';
  descricao?: string;
  updatedAt: string;
}

// ============================================================
// Types for: Market Data
// ============================================================
export interface MarketData {
  id?: number;
  ticker: string;
  data: string; // ISO date
  preco: number;
  variacao: number; // % change
  volume?: number;
  fonte: string;
  updatedAt: string;
}

// ============================================================
// Types for: Tax Rules
// ============================================================
export type TipoTributacao =
  | 'isento'
  | 'tabela_regressiva'
  | 'tabela_progressiva'
  | 'aliquota_fixa'
  | 'day_trade';

export interface TaxRule {
  id?: number;
  nome: string;
  tipoAtivo: TipoAtivo;
  tipoTributacao: TipoTributacao;
  aliquota: number; // %
  faixaInicio?: number; // valor/prazo mínimo
  faixaFim?: number;
  prazoMinimoDias?: number;
  isencaoMensal?: number; // ex: 20k para ações
  descricao?: string;
  vigenciaInicio: string;
  vigenciaFim?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// Navigation & UI Types
// ============================================================
export interface NavItem {
  label: string;
  path: string;
  icon: string;
}

export type ThemeMode = 'light' | 'dark';
