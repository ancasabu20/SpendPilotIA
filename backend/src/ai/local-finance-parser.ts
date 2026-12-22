import {
  type ParsedFinanceMessage,
  ParsedFinanceMessageSchema,
} from './schemas/parsed-message.schema.js';

const CATEGORY_RULES: Array<{ category: string; pattern: RegExp }> = [
  {
    category: 'Alimentación',
    pattern:
      /\b(almuerzo|comida|cena|desayuno|caf[eé]|restaurante|mercado|supermercado|pizza|hamburguesa|rappi|domicilio|pan|tienda)\b/i,
  },
  {
    category: 'Transporte',
    pattern:
      /\b(uber|didi|indriver|taxi|bus|transmilenio|metro|gasolina|parqueadero|peaje|pasaje|transporte)\b/i,
  },
  {
    category: 'Servicios',
    pattern:
      /\b(luz|energ[ií]a|agua|gas|internet|wifi|celular|tel[eé]fono|plan|arriendo|administraci[oó]n)\b/i,
  },
  {
    category: 'Tarjetas',
    pattern: /\b(tarjeta|nu|bancolombia|davivienda|visa|mastercard|cr[eé]dito|cuota)\b/i,
  },
  {
    category: 'Salud',
    pattern: /\b(m[eé]dico|farmacia|droguer[ií]a|medicina|eps|cita|odont[oó]logo|salud)\b/i,
  },
  {
    category: 'Entretenimiento',
    pattern: /\b(cine|netflix|spotify|juego|salida|bar|concierto|suscripci[oó]n)\b/i,
  },
  {
    category: 'Salario',
    pattern: /\b(salario|sueldo|n[oó]mina|quincena|pago|freelance|honorarios)\b/i,
  },
];

const INCOME_PATTERN =
  /\b(recib[ií]|ingres[oóe]|me pagaron|pagaron|salario|sueldo|n[oó]mina|cobr[eé]|gan[eé]|venta|abono|freelance)\b/i;

const BILL_PATTERN =
  /\b(recibo|factura|vence|vencimiento|tarjeta|cuota)\b/i;

/**
 * Extrae un monto en COP desde expresiones como:
 * "38000", "38.000", "$1.500.000", "25k", "25 mil", "1.5m".
 */
function extractAmount(text: string): number | null {
  const withoutDueDay = text.replace(/\b(?:vence(?:\s+el)?|d[ií]a)\s+\d{1,2}\b/gi, ' ');
  const match = withoutDueDay.match(
    /\$?\s*(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(k|mil|m|millones?)?\b/i,
  );
  if (!match) return null;

  const rawNum = match[1];
  const suffix = (match[2] ?? '').toLowerCase();

  let value: number;
  if (/^\d{1,3}([.,]\d{3})+$/.test(rawNum)) {
    value = Number(rawNum.replace(/[.,]/g, ''));
  } else {
    value = Number(rawNum.replace(',', '.'));
  }

  if (!Number.isFinite(value) || value <= 0) return null;

  if (suffix === 'k' || suffix === 'mil') value *= 1_000;
  else if (suffix.startsWith('m')) value *= 1_000_000;

  return Math.round(value);
}

function extractDueDay(text: string): number | null {
  const match = text.match(
    /\b(?:vence(?:\s+el)?(?:\s+d[ií]a)?|d[ií]a|para\s+el)\s+(\d{1,2})\b/i,
  );
  if (!match) return null;
  const day = Number(match[1]);
  return day >= 1 && day <= 31 ? day : null;
}

function inferCategory(text: string): string {
  for (const rule of CATEGORY_RULES) {
    if (rule.pattern.test(text)) return rule.category;
  }
  return 'General';
}

function extractDescription(text: string): string {
  const cleaned = text
    .replace(/\b(?:vence(?:\s+el)?(?:\s+d[ií]a)?|para\s+el)\s+\d{1,2}(?=\s|$)/gi, ' ')
    .replace(/\$?\s*(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(k|mil|m|millones?)?(?=\s|$)/gi, ' ')
    .replace(
      /^\s*(?:me\s+)?(?:gast[eé]|pagu[eé]|compr[eé]|recib[ií]|ingres[eé]|cobr[eé]|tuve\s+un\s+gasto|tuve\s+un\s+ingreso)(?=\s|$)/i,
      ' ',
    )
    .replace(/^\s*(?:en|de|por|un|una|el|la|los|las)(?=\s|$)/i, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned.length >= 2 ? cleaned : text.trim();
}

/**
 * Parser local gratuito sin APIs externas para mensajes en español (COP).
 */
export function parseFinanceMessageLocally(text: string): ParsedFinanceMessage {
  const amount = extractAmount(text);
  const dueDay = extractDueDay(text);

  if (amount === null) {
    return ParsedFinanceMessageSchema.parse({
      intent: 'UNKNOWN',
      transactionType: null,
      amount: null,
      category: null,
      description: null,
      dueDay: null,
    });
  }

  const category = inferCategory(text);
  const description = extractDescription(text);

  if (dueDay !== null || BILL_PATTERN.test(text)) {
    return ParsedFinanceMessageSchema.parse({
      intent: 'BILL',
      transactionType: null,
      amount,
      category,
      description,
      dueDay: dueDay ?? new Date().getDate(),
    });
  }

  const transactionType = INCOME_PATTERN.test(text) ? 'INCOME' : 'EXPENSE';

  return ParsedFinanceMessageSchema.parse({
    intent: 'TRANSACTION',
    transactionType,
    amount,
    category,
    description,
    dueDay: null,
  });
}
