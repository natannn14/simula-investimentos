export function formatCurrency(value: number, currency: "BRL" | "USD" | "EUR" = "BRL"): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency,
  }).format(value);
}

export function formatPercent(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "percent",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Data em pt-BR. Uma data sem hora ("2024-01-01") é um dia de calendário:
 * passar por `new Date` a leria como UTC e mostraria o dia anterior no Brasil.
 */
export function formatDate(iso: string): string {
  const diaPuro = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (diaPuro) return `${diaPuro[3]}/${diaPuro[2]}/${diaPuro[1]}`;
  return new Date(iso).toLocaleDateString("pt-BR");
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR");
}

/** O dia de hoje no fuso do usuário, no formato de um input de data. */
export function todayISO(now = new Date()): string {
  const mes = String(now.getMonth() + 1).padStart(2, "0");
  const dia = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${mes}-${dia}`;
}

/** Meses expressos em anos, com uma casa: 18 -> "1,5 anos". */
export function formatYears(months: number): string {
  const anos = (months / 12).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return `${anos} anos`;
}
