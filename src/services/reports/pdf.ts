import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { db } from '@/services/database';
import { totalsByCurrency } from '@/domain/portfolio';
import { CLASSE_ATIVO_LABELS } from '@/utils/labels';
import type { ClasseAtivo } from '@/types';
import { formatCurrency, formatDateTime, formatPercent } from '@/utils/format';

export async function exportPortfolioToPDF() {
  const doc = new jsPDF();
  const ativos = await db.ativos.toArray();
  
  // Header
  doc.setFontSize(20);
  doc.text("Relatório da Carteira", 14, 22);
  doc.setFontSize(11);
  doc.setTextColor(100);
  doc.text(`Gerado em: ${formatDateTime(new Date().toISOString())}`, 14, 30);
  
  // Patrimônio por moeda (sem conversão de câmbio)
  const totais = totalsByCurrency(ativos);
  doc.setFontSize(14);
  doc.setTextColor(0);
  const resumo = totais.map((t) => formatCurrency(t.atual, t.moeda)).join(' | ');
  doc.text(`Patrimônio Total: ${resumo || formatCurrency(0)}`, 14, 45);

  const tableData = ativos.map(a => [
    a.ticker,
    CLASSE_ATIVO_LABELS[a.classe],
    a.quantidade.toLocaleString(),
    formatCurrency(a.precoMedio, a.moeda),
    formatCurrency(a.precoAtual, a.moeda),
    formatCurrency(a.quantidade * a.precoAtual, a.moeda),
    a.precoMedio > 0 ? formatPercent((a.precoAtual / a.precoMedio) - 1) : '-'
  ]);

  autoTable(doc, {
    startY: 55,
    head: [['Ticker', 'Classe', 'Qtd', 'Preço Médio', 'Preço Atual', 'Total Atual', 'Rentab.']],
    body: tableData,
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42] }, // Slate-900
    styles: { fontSize: 9 },
  });

  // Composição por Classe
  const compY = (doc as any).lastAutoTable.finalY + 15;
  doc.setFontSize(14);
  doc.setTextColor(0);
  doc.text("Composição por Classe", 14, compY);

  const classTableData = totais.flatMap(({ moeda, atual }) => {
    const porClasse: Record<string, number> = {};
    ativos.filter(a => a.moeda === moeda).forEach(a => {
      porClasse[a.classe] = (porClasse[a.classe] || 0) + (a.quantidade * a.precoAtual);
    });
    return Object.entries(porClasse)
      .sort(([, a], [, b]) => b - a)
      .map(([classe, valor]) => [
        CLASSE_ATIVO_LABELS[classe as ClasseAtivo],
        formatCurrency(valor, moeda),
        formatPercent(atual > 0 ? (valor / atual) : 0)
      ]);
  });

  autoTable(doc, {
    startY: compY + 5,
    head: [['Classe', 'Valor', 'Participação (%)']],
    body: classTableData,
    theme: 'plain',
    styles: { fontSize: 10 },
  });

  // Disclaimer no rodapé
  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(8);
  doc.setTextColor(150);
  doc.text("As projeções são estimativas baseadas em modelos matemáticos e dados históricos. Não representam garantia de rentabilidade futura.", 14, pageHeight - 20);
  doc.text("Este aplicativo não substitui consultoria financeira profissional. Consulte um especialista para decisões de investimento.", 14, pageHeight - 15);

  doc.save("simula_investimentos_carteira.pdf");
}

export async function exportSimulationToPDF(simulacaoId: number) {
  const doc = new jsPDF();
  const sim = await db.simulacoes.get(simulacaoId);
  
  if (!sim) {
    throw new Error("Simulação não encontrada");
  }

  // Header
  doc.setFontSize(20);
  doc.text(`Relatório de Simulação: ${sim.nome}`, 14, 22);
  doc.setFontSize(11);
  doc.setTextColor(100);
  doc.text(`Data: ${formatDateTime(sim.dataCriacao)}`, 14, 30);
  doc.text(`Método: ${sim.tipo === 'deterministico' ? 'Retorno fixo' : 'Monte Carlo'}`, 14, 36);

  // Params
  doc.setFontSize(14);
  doc.setTextColor(0);
  doc.text("Premissas", 14, 50);
  
  const paramsData = [
    ['Horizonte', `${sim.parametros.horizonte} meses`],
    ['Aporte Mensal', formatCurrency(sim.parametros.aporteMensal)],
    ['Crescimento Aporte', formatPercent(sim.parametros.taxaCrescimentoAporte / 100)],
    ['Retorno Anual', sim.tipo === 'monte_carlo' ? 'Sorteado do histórico dos ativos' : formatPercent(sim.parametros.taxaRetornoAnual / 100)],
    ['Inflação Anual', formatPercent(sim.parametros.taxaInflacao / 100)]
  ];

  autoTable(doc, {
    startY: 55,
    body: paramsData,
    theme: 'plain',
    styles: { fontSize: 10 },
    columnStyles: { 0: { fontStyle: 'bold' } }
  });

  // Resultados
  const resY = (doc as any).lastAutoTable.finalY + 10;
  doc.setFontSize(14);
  doc.text("Resultados Finais", 14, resY);

  if (sim.resultados) {
    const resData = [
      ['Total Aportado', formatCurrency(sim.resultados.totalContributed)],
      ['Rendimentos Totais', formatCurrency(sim.resultados.totalAppreciation)],
      ['Patrimônio Final Nominal', formatCurrency(sim.resultados.finalValueNominal)],
      ['Patrimônio Final Real (Hoje)', formatCurrency(sim.resultados.finalValueReal)],
      ['Retorno Real Total', formatPercent(sim.resultados.realReturnPercent / 100)]
    ];

    autoTable(doc, {
      startY: resY + 5,
      body: resData,
      theme: 'plain',
      styles: { fontSize: 10 },
      columnStyles: { 0: { fontStyle: 'bold' } }
    });

    if (sim.tipo === 'monte_carlo' && sim.resultados.percentis) {
      const percY = (doc as any).lastAutoTable.finalY + 15;
      doc.setFontSize(14);
      doc.text("Resultados Probabilísticos (Percentis de Patrimônio Nominal)", 14, percY);
      
      const p = sim.resultados.percentis;
      const percData = [
        ['Cenário desfavorável (P5)', formatCurrency(p.p5)],
        ['Cenário Ruim (P25)', formatCurrency(p.p25)],
        ['Mediana (P50)', formatCurrency(p.p50)],
        ['Cenário Bom (P75)', formatCurrency(p.p75)],
        ['Cenário favorável (P95)', formatCurrency(p.p95)],
      ];

      autoTable(doc, {
        startY: percY + 5,
        body: percData,
        theme: 'plain',
        styles: { fontSize: 10 },
        columnStyles: { 0: { fontStyle: 'bold' } }
      });
    }
  }

  // Disclaimer no rodapé
  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(8);
  doc.setTextColor(150);
  doc.text("As projeções são estimativas baseadas em modelos matemáticos e dados históricos. Não representam garantia de rentabilidade futura.", 14, pageHeight - 20);
  doc.text("Este aplicativo não substitui consultoria financeira profissional. Consulte um especialista para decisões de investimento.", 14, pageHeight - 15);

  doc.save(`simulacao_${sim.id}_relatorio.pdf`);
}
