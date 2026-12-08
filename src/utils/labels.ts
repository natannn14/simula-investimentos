import type { Ativo, ClasseAtivo, TipoAtivo } from '@/types';

export const TIPO_ATIVO_LABELS: Record<TipoAtivo, string> = {
  acao_br: 'Ação (BR)',
  fii: 'FII',
  etf_br: 'ETF (BR)',
  etf_eua: 'ETF (EUA)',
  renda_fixa_pre: 'RF Prefixada',
  renda_fixa_pos: 'RF Pós-fixada',
  renda_fixa_ipca: 'RF IPCA+',
  cripto: 'Criptomoeda',
  fundo: 'Fundo de Investimento',
  outro: 'Outro',
};

export const CLASSE_ATIVO_LABELS: Record<ClasseAtivo, string> = {
  renda_variavel: 'Renda Variável',
  renda_fixa: 'Renda Fixa',
  multimercado: 'Multimercado',
  cambial: 'Cambial',
  cripto: 'Cripto',
  alternativo: 'Alternativo',
};

export const RENTABILIDADE_LABELS: Record<NonNullable<Ativo['rentabilidadeTipo']>, string> = {
  prefixado: 'Prefixado',
  pos_fixado: 'Pós-fixado',
  indexado: 'Indexado (Híbrido)',
};

export const METODO_LABELS: Record<string, string> = {
  deterministico: 'Retorno fixo',
  monte_carlo: 'Monte Carlo',
};

export const STATUS_META_LABELS: Record<string, string> = {
  ativa: 'Ativa',
  concluida: 'Concluída',
  cancelada: 'Cancelada',
  pausada: 'Pausada',
};
