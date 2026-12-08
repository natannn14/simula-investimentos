import * as XLSX from 'xlsx';
import { db } from '@/services/database';
import { formatDate, formatDateTime } from '@/utils/format';

export async function exportToExcel() {
  const wb = XLSX.utils.book_new();

  // 1. Carteira (Ativos)
  const ativos = await db.ativos.toArray();
  const carteiraData = ativos.map(a => ({
    Ticker: a.ticker,
    Nome: a.nome,
    'Tipo': a.tipo,
    'Classe': a.classe,
    'Status': a.ativo ? 'Ativo' : 'Inativo',
    'Moeda': a.moeda,
    'Quantidade': a.quantidade,
    'Preço Médio': a.precoMedio,
    'Preço Atual': a.precoAtual,
    'Total Investido': a.quantidade * a.precoMedio,
    'Valor Atual': a.quantidade * a.precoAtual,
    'Rentabilidade (%)': ((a.precoAtual / a.precoMedio) - 1) * 100,
    'Data Compra': formatDate(a.dataCompra),
    'Corretora': a.corretora
  }));
  const wsCarteira = XLSX.utils.json_to_sheet(carteiraData);
  XLSX.utils.book_append_sheet(wb, wsCarteira, "Carteira");

  // 2. Aportes (Regras)
  const aportes = await db.aportesRegras.toArray();
  const aportesData = aportes.map(a => ({
    Nome: a.nome,
    'Valor Base': a.valorBase,
    Frequencia: a.frequencia,
    'Dia Execução': a.diaExecucao,
    'Crescimento Anual (%)': a.taxaCrescimento,
    'Data Início': formatDate(a.dataInicio),
    'Data Fim': a.dataFim ? formatDate(a.dataFim) : '-',
    'Status': a.ativo ? 'Ativo' : 'Inativo'
  }));
  const wsAportes = XLSX.utils.json_to_sheet(aportesData);
  XLSX.utils.book_append_sheet(wb, wsAportes, "Aportes");

  // 3. Simulações Salvas
  const simulacoes = await db.simulacoes.toArray();
  const simulacoesData = simulacoes.map(s => ({
    Nome: s.nome,
    'Método': s.tipo,
    'Horizonte (meses)': s.parametros.horizonte,
    'Retorno A.A (%)': s.parametros.taxaRetornoAnual,
    'Inflação A.A (%)': s.parametros.taxaInflacao,
    'Aporte Mensal': s.parametros.aporteMensal,
    'Patrimônio Final Nominal': s.resultados?.finalValueNominal || 0,
    'Patrimônio Final Real': s.resultados?.finalValueReal || 0,
    'Data Simulação': formatDateTime(s.dataCriacao)
  }));
  const wsSimulacoes = XLSX.utils.json_to_sheet(simulacoesData);
  XLSX.utils.book_append_sheet(wb, wsSimulacoes, "Simulações");

  // 4. Metas
  const metas = await db.metas.toArray();
  const metasData = metas.map(m => ({
    Nome: m.nome,
    'Descrição': m.descricao || '',
    'Valor Alvo': m.valorAlvo,
    'Valor Atual': m.valorAtual,
    'Progresso (%)': (m.valorAtual / m.valorAlvo) * 100,
    Prazo: formatDate(m.prazo),
    Status: m.status,
    'Retorno Esperado A.A (%)': m.taxaRetornoAnual,
    'Inflação A.A (%)': m.taxaInflacaoAnual
  }));
  const wsMetas = XLSX.utils.json_to_sheet(metasData);
  XLSX.utils.book_append_sheet(wb, wsMetas, "Metas");

  // 5. Evolução Mensal (Tabela de evolução da última simulação ou simulação selecionada)
  // Se houver pelo menos uma simulação com resultados
  if (simulacoes.length > 0) {
    const lastSim = simulacoes[simulacoes.length - 1];
    if (lastSim.resultados && lastSim.resultados.serie) {
      const cenariosData = lastSim.resultados.serie.map(ponto => ({
        Mês: ponto.mes,
        'Aportes Acumulados': ponto.aportesAcumulados,
        'Valor Nominal': ponto.valorNominal,
        'Valor Real': ponto.valorReal
      }));
      const wsCenarios = XLSX.utils.json_to_sheet(cenariosData);
      XLSX.utils.book_append_sheet(wb, wsCenarios, "Evolução Mensal");
    }
  }

  const wsAviso = XLSX.utils.aoa_to_sheet([
    ['Isto é uma simulação, não é recomendação de investimento.'],
    ['Os valores são estimativas e não há garantia de rentabilidade.'],
  ]);
  XLSX.utils.book_append_sheet(wb, wsAviso, "Aviso");

  // Export
  XLSX.writeFile(wb, "simula_investimentos_relatorio.xlsx");
}
