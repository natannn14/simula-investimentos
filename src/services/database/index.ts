import Dexie, { type Table } from 'dexie';
import type {
  Ativo,
  AporteRegra,
  AlocacaoMeta,
  Simulacao,
  Meta,
  Configuracao,
  MarketData,
  TaxRule,
} from '@/types';
import { databaseName, isDemo, seedDemo } from '@/services/demo';

export class InvestimentosDB extends Dexie {
  ativos!: Table<Ativo, number>;
  aportesRegras!: Table<AporteRegra, number>;
  alocacaoMeta!: Table<AlocacaoMeta, number>;
  simulacoes!: Table<Simulacao, number>;
  metas!: Table<Meta, number>;
  configuracoes!: Table<Configuracao, number>;
  marketData!: Table<MarketData, number>;
  taxRules!: Table<TaxRule, number>;

  constructor(name: string) {
    super(name);

    this.version(1).stores({
      // Primary key auto-increment + indexed fields
      ativos:
        '++id, ticker, tipo, classe, moeda, corretora, ativo, createdAt',
      aportesRegras:
        '++id, nome, frequencia, ativo, dataInicio, createdAt',
      alocacaoMeta:
        '++id, classe, prioridade, createdAt',
      simulacoes:
        '++id, nome, tipo, dataCriacao, createdAt',
      metas:
        '++id, nome, status, prioridade, prazo, createdAt',
      configuracoes:
        '++id, chave, categoria, updatedAt',
      marketData:
        '++id, ticker, data, fonte, [ticker+data], updatedAt',
      taxRules:
        '++id, nome, tipoAtivo, tipoTributacao, vigenciaInicio, createdAt',
    });
  }
}

export const db = new InvestimentosDB(databaseName());

// Roda só na criação do banco, e só preenche o banco de demonstração.
if (isDemo()) {
  db.on('populate', (transaction) => {
    seedDemo((name) => transaction.table(name));
  });
}
