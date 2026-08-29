/**
 * ============================================================
 * Taxation Engine
 * ============================================================
 *
 * Centralized, versioned tax engine for investment taxation.
 * Rules follow the structure:
 *   TaxRule { id, name, validFrom, validTo?, calculate(gain, days) }
 *
 * BR FIXED INCOME REGRESSIVE TABLE (Tabela Regressiva Renda Fixa):
 *   - Até 180 dias:          22.5% (0.225)
 *   - 181 a 360 dias:        20.0% (0.200)
 *   - 361 a 720 dias:        17.5% (0.175)
 *   - Acima de 720 dias:     15.0% (0.150)
 *
 * EXEMPTIONS:
 *   - LCI / LCA / CRI / CRA / Debêntures Incentivadas: 0% (Isento PF)
 * ============================================================
 */

import type {
  TaxRule,
  TaxCalculationInput,
  TaxCalculationResult,
} from './types';
import { roundCentavos, roundPercent } from './precision';

// ----- Built-in Rules -------------------------------------

/**
 * Tabela Regressiva da Renda Fixa Brasileira
 */
export const rendaFixaRegressivaRule: TaxRule = {
  id: 'renda_fixa_regressiva',
  name: 'Tabela Regressiva de Renda Fixa (Lei 11.033/04)',
  validFrom: '2005-01-01',
  calculate: (gain: number, holdingDays: number): number => {
    if (gain <= 0) return 0;

    let rate = 0.15;
    if (holdingDays <= 180) {
      rate = 0.225;
    } else if (holdingDays <= 360) {
      rate = 0.20;
    } else if (holdingDays <= 720) {
      rate = 0.175;
    } else {
      rate = 0.15;
    }

    return roundCentavos(gain * rate);
  },
};

/**
 * LCI/LCA Isenção Pessoa Física
 */
export const lciLcaIsentoRule: TaxRule = {
  id: 'lci_lca_isento',
  name: 'LCI / LCA / Isentos (Lei 11.033/04)',
  validFrom: '2005-01-01',
  calculate: (): number => 0,
};

/**
 * Ações - Swing Trade (15%)
 */
export const acoesSwingTradeRule: TaxRule = {
  id: 'acoes_swing_trade',
  name: 'Ações - Operações Normais (15%)',
  validFrom: '2005-01-01',
  calculate: (gain: number): number => {
    if (gain <= 0) return 0;
    return roundCentavos(gain * 0.15);
  },
};

/**
 * FII - Ganho de Capital em Venda de Cotas (20%)
 */
export const fiiGanhoCapitalRule: TaxRule = {
  id: 'fii_ganho_capital',
  name: 'FII - Ganho de Capital em Alienação (20%)',
  validFrom: '2005-01-01',
  calculate: (gain: number): number => {
    if (gain <= 0) return 0;
    return roundCentavos(gain * 0.20);
  },
};

/**
 * Ações / FIIs / ETFs - Dividendos e Rendimentos Isentos
 * Nota: JCP tem 15% retido na fonte, mas por simplificação de projeção, 
 * tratamos proventos de ações genericamente como isentos se não diferenciados.
 */
export const dividendosIsentosRule: TaxRule = {
  id: 'dividendos_isentos',
  name: 'Dividendos e Rendimentos FII (Isentos PF)',
  validFrom: '2005-01-01',
  calculate: (): number => 0,
};

/**
 * Criptomoedas - Ganho de Capital
 * Simplificação: Ignora a isenção mensal de vendas < R$35k (complexo para projeções agregadas)
 * e aplica 15% como alíquota base (para ganhos < R$ 5M).
 */
export const criptoGanhoCapitalRule: TaxRule = {
  id: 'cripto_ganho_capital',
  name: 'Criptomoedas - Ganho de Capital Base (15%)',
  validFrom: '2005-01-01',
  calculate: (gain: number): number => {
    if (gain <= 0) return 0;
    return roundCentavos(gain * 0.15);
  },
};

// ----- TaxationEngine Class -------------------------------

export class TaxationEngine {
  private rules: Map<string, TaxRule> = new Map();

  constructor(initialRules?: TaxRule[]) {
    const rulesToRegister = initialRules ?? [
      rendaFixaRegressivaRule,
      lciLcaIsentoRule,
      acoesSwingTradeRule,
      fiiGanhoCapitalRule,
      dividendosIsentosRule,
      criptoGanhoCapitalRule,
    ];
    for (const rule of rulesToRegister) {
      this.registerRule(rule);
    }
  }

  /**
   * Register or update a tax rule in the engine.
   */
  public registerRule(rule: TaxRule): void {
    this.rules.set(rule.id, rule);
  }

  /**
   * Retrieve a tax rule by its unique ID.
   */
  public getRule(id: string): TaxRule | undefined {
    return this.rules.get(id);
  }

  /**
   * List all registered tax rules.
   */
  public listRules(): TaxRule[] {
    return Array.from(this.rules.values());
  }

  /**
   * Calculate tax given an input.
   */
  public calculate(input: TaxCalculationInput): TaxCalculationResult {
    const { gain, holdingDays, isExempt = false, ruleId } = input;

    if (gain <= 0) {
      return {
        grossGain: roundCentavos(gain),
        taxAmount: 0,
        netGain: roundCentavos(gain),
        effectiveRate: 0,
        ruleApplied: 'none',
      };
    }

    if (isExempt) {
      return {
        grossGain: roundCentavos(gain),
        taxAmount: 0,
        netGain: roundCentavos(gain),
        effectiveRate: 0,
        ruleApplied: lciLcaIsentoRule.id,
      };
    }

    const rule = (ruleId ? this.rules.get(ruleId) : undefined) ?? rendaFixaRegressivaRule;
    const taxAmount = rule.calculate(gain, holdingDays);
    const netGain = gain - taxAmount;
    const effectiveRate = gain > 0 ? taxAmount / gain : 0;

    return {
      grossGain: roundCentavos(gain),
      taxAmount: roundCentavos(taxAmount),
      netGain: roundCentavos(netGain),
      effectiveRate: roundPercent(effectiveRate),
      ruleApplied: rule.id,
    };
  }
}

// Default singleton engine instance
const defaultEngine = new TaxationEngine();

/**
 * Pure function to calculate tax using default or custom rules.
 *
 * @param input - TaxCalculationInput (gain, holdingDays, isExempt, ruleId)
 * @param engine - Optional custom TaxationEngine instance
 * @returns TaxCalculationResult
 */
export function calculateTax(
  input: TaxCalculationInput,
  engine: TaxationEngine = defaultEngine
): TaxCalculationResult {
  return engine.calculate(input);
}

/**
 * Helper to determine which tax rules apply based on asset type string.
 */
export function getTaxRulesForAsset(assetType?: string): { appreciationRuleId: string; dividendRuleId: string; isAppreciationExempt: boolean; isDividendExempt: boolean } {
  let appreciationRuleId = rendaFixaRegressivaRule.id;
  let dividendRuleId = rendaFixaRegressivaRule.id;
  let isAppreciationExempt = false;
  let isDividendExempt = false;

  const type = assetType?.toLowerCase() || '';

  if (type === 'acao_br' || type === 'acao') {
    appreciationRuleId = acoesSwingTradeRule.id;
    dividendRuleId = dividendosIsentosRule.id;
    isDividendExempt = true;
  } else if (type === 'fii') {
    appreciationRuleId = fiiGanhoCapitalRule.id;
    dividendRuleId = dividendosIsentosRule.id;
    isDividendExempt = true;
  } else if (type.includes('etf')) {
    // Simplification: Generic ETFs treated as variable income
    appreciationRuleId = acoesSwingTradeRule.id;
    dividendRuleId = dividendosIsentosRule.id;
    isDividendExempt = true;
  } else if (type === 'lci_lca' || type === 'poupanca') {
    appreciationRuleId = lciLcaIsentoRule.id;
    dividendRuleId = lciLcaIsentoRule.id;
    isAppreciationExempt = true;
    isDividendExempt = true;
  } else if (type === 'cripto') {
    appreciationRuleId = criptoGanhoCapitalRule.id;
    // Assuming crypto yields (staking) are taxed as capital gains or generic exempt in this simplified model
    dividendRuleId = criptoGanhoCapitalRule.id; 
  } else {
    // Default to Renda Fixa Regressiva (cdb, tesouro_direto, debentures, etc)
    appreciationRuleId = rendaFixaRegressivaRule.id;
    dividendRuleId = rendaFixaRegressivaRule.id;
  }

  return { appreciationRuleId, dividendRuleId, isAppreciationExempt, isDividendExempt };
}
