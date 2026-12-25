import { TransactionType } from '../generated/prisma/client.js';

export interface ReportTransactionItem {
  type: TransactionType | 'EXPENSE' | 'INCOME';
  amount: unknown;
  date: Date;
}

export interface MonthlyBreakdownItem {
  month: string;
  label: string;
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  count: number;
}

const MONTH_NAMES_ES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

export function formatDateCO(date: Date): string {
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

function getMonthKeyCO(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  return `${year}-${month}`;
}

function formatMonthLabel(monthKey: string): string {
  const [year, m] = monthKey.split('-');
  const idx = Number(m) - 1;
  return `${MONTH_NAMES_ES[idx] ?? m} ${year}`;
}

export function buildMonthlyBreakdown(
  transactions: ReportTransactionItem[],
): MonthlyBreakdownItem[] {
  const byMonth = new Map<
    string,
    { totalIncome: number; totalExpenses: number; count: number }
  >();

  for (const tx of transactions) {
    const key = getMonthKeyCO(new Date(tx.date));
    const entry = byMonth.get(key) ?? {
      totalIncome: 0,
      totalExpenses: 0,
      count: 0,
    };
    const amount = Number(tx.amount);
    if (tx.type === TransactionType.INCOME) {
      entry.totalIncome += amount;
    } else {
      entry.totalExpenses += amount;
    }
    entry.count += 1;
    byMonth.set(key, entry);
  }

  return Array.from(byMonth.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([month, data]) => ({
      month,
      label: formatMonthLabel(month),
      totalIncome: data.totalIncome,
      totalExpenses: data.totalExpenses,
      balance: data.totalIncome - data.totalExpenses,
      count: data.count,
    }));
}

export function formatFinanceReportMessage(params: {
  title: string;
  referenceDate: Date;
  periodStart: Date;
  periodTransactions: ReportTransactionItem[];
  allTransactions: ReportTransactionItem[];
  unpaidBills?: Array<{ title: string; amount: unknown; dueDay: number }>;
}): string {
  const totalIncome = params.periodTransactions
    .filter((t) => t.type === TransactionType.INCOME)
    .reduce((acc, t) => acc + Number(t.amount), 0);

  const totalExpenses = params.periodTransactions
    .filter((t) => t.type === TransactionType.EXPENSE)
    .reduce((acc, t) => acc + Number(t.amount), 0);

  const balance = totalIncome - totalExpenses;
  const monthly = buildMonthlyBreakdown(params.allTransactions);

  const lines = [
    `📊 *${params.title}*`,
    `📅 Fecha: ${formatDateCO(params.referenceDate)} (${formatDateCO(params.periodStart)} – ${formatDateCO(params.referenceDate)})`,
    `💚 Ingresos (15 días): $${totalIncome.toLocaleString('es-CO')}`,
    `❤️ Gastos (15 días): $${totalExpenses.toLocaleString('es-CO')}`,
    `💰 Balance (15 días): $${balance.toLocaleString('es-CO')}`,
    `📝 Movimientos (15 días): ${params.periodTransactions.length}`,
  ];

  if (monthly.length > 0) {
    lines.push('', '📆 *Gastos discriminados por mes:*');
    for (const m of monthly.slice(0, 6)) {
      lines.push(
        `• ${m.label}: Gastos $${m.totalExpenses.toLocaleString('es-CO')} · Ingresos $${m.totalIncome.toLocaleString('es-CO')}`,
      );
    }
  }

  if (params.unpaidBills && params.unpaidBills.length > 0) {
    lines.push('', '🗓️ *Cuentas pendientes por pagar:*');
    for (const bill of params.unpaidBills.slice(0, 5)) {
      lines.push(
        `• ${bill.title}: $${Number(bill.amount).toLocaleString('es-CO')} (día ${bill.dueDay})`,
      );
    }
  }

  return lines.join('\n');
}
