const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1';

const TOKEN_KEY = 'spendpilot_token';
const USER_KEY = 'spendpilot_user';

export interface AuthUser {
  id: string;
  name: string;
  whatsapp: string;
}

export class UnauthorizedError extends Error {
  constructor(message = 'Sesión expirada') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function saveSession(token: string, user: AuthUser) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const token = getStoredToken();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

async function extractErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as { message?: string | string[] };
    if (Array.isArray(body.message)) return body.message.join(' · ');
    if (typeof body.message === 'string') return body.message;
  } catch {
    // mantiene el mensaje por defecto
  }
  return fallback;
}

export async function requestOtp(whatsapp: string): Promise<{ whatsapp: string; message: string }> {
  const res = await fetch(`${API_URL}/auth/request-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ whatsapp }),
  });
  if (!res.ok) {
    throw new Error(await extractErrorMessage(res, 'No se pudo enviar el código'));
  }
  return res.json();
}

export async function verifyOtp(payload: {
  whatsapp: string;
  code: string;
  name?: string;
}): Promise<{ accessToken: string; user: AuthUser }> {
  const res = await fetch(`${API_URL}/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await extractErrorMessage(res, 'Código inválido o expirado'));
  }
  const data = (await res.json()) as { accessToken: string; user: AuthUser };
  saveSession(data.accessToken, data.user);
  return data;
}

export interface Transaction {
  id: string;
  userId: string;
  type: 'EXPENSE' | 'INCOME';
  amount: number;
  category: string;
  description: string;
  date: string;
  optimistic?: boolean;
}

export interface PaginatedTransactions {
  items: Transaction[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface MonthlyReportItem {
  month: string;
  label: string;
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  count: number;
}

export interface MonthlyReport {
  generatedAt: string;
  months: MonthlyReportItem[];
}

export interface Bill {
  id: string;
  userId: string;
  title: string;
  amount: number;
  dueDay: number;
  isPaid: boolean;
}

export async function getTransactions(params?: {
  search?: string;
  type?: 'ALL' | 'EXPENSE' | 'INCOME';
  page?: number;
  limit?: number;
  signal?: AbortSignal;
}): Promise<PaginatedTransactions> {
  const query = new URLSearchParams();
  if (params?.search?.trim()) query.set('search', params.search.trim());
  if (params?.type && params.type !== 'ALL') query.set('type', params.type);
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));

  const qs = query.toString();
  const res = await fetch(`${API_URL}/transactions${qs ? `?${qs}` : ''}`, {
    headers: authHeaders(),
    signal: params?.signal,
  });
  if (res.status === 401) {
    clearSession();
    throw new UnauthorizedError();
  }
  if (!res.ok) throw new Error('Error cargando transacciones');
  return res.json();
}

export async function createTransaction(
  payload: {
    type: 'EXPENSE' | 'INCOME';
    amount: number;
    category: string;
    description: string;
  },
  options?: { simulateError?: boolean },
): Promise<Transaction> {
  const headers = authHeaders({
    'Content-Type': 'application/json',
    ...(options?.simulateError ? { 'x-simulate-error': 'true' } : {}),
  });

  const res = await fetch(`${API_URL}/transactions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (res.status === 401) {
    clearSession();
    throw new UnauthorizedError();
  }
  if (!res.ok) {
    throw new Error(
      await extractErrorMessage(res, `Error creando transacción (${res.status})`),
    );
  }

  return res.json();
}

export async function getUpcomingBills(): Promise<Bill[]> {
  const res = await fetch(`${API_URL}/bills/upcoming`, {
    headers: authHeaders(),
  });
  if (res.status === 401) {
    clearSession();
    throw new UnauthorizedError();
  }
  if (!res.ok) throw new Error('Error cargando recibos');
  return res.json();
}

export async function payBill(id: string): Promise<Bill> {
  const res = await fetch(`${API_URL}/bills/${id}/pay`, {
    method: 'PATCH',
    headers: authHeaders(),
  });
  if (res.status === 401) {
    clearSession();
    throw new UnauthorizedError();
  }
  if (!res.ok) throw new Error('Error marcando recibo como pagado');
  return res.json();
}

export async function getMonthlyReport(): Promise<MonthlyReport> {
  const res = await fetch(`${API_URL}/transactions/monthly-report`, {
    headers: authHeaders(),
  });
  if (res.status === 401) {
    clearSession();
    throw new UnauthorizedError();
  }
  if (!res.ok) throw new Error('Error cargando reporte mensual');
  return res.json();
}

export async function deleteAllTransactions(): Promise<{ deleted: number }> {
  const res = await fetch(`${API_URL}/transactions`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (res.status === 401) {
    clearSession();
    throw new UnauthorizedError();
  }
  if (!res.ok) throw new Error('Error borrando movimientos');
  return res.json();
}
