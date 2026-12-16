const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1';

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
    signal: params?.signal,
  });
  if (!res.ok) throw new Error('Error cargando transacciones');
  return res.json();
}

export async function createTransaction(
  payload: {
    userId: string;
    type: 'EXPENSE' | 'INCOME';
    amount: number;
    category: string;
    description: string;
  },
  options?: { simulateError?: boolean },
): Promise<Transaction> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (options?.simulateError) {
    headers['x-simulate-error'] = 'true';
  }

  const res = await fetch(`${API_URL}/transactions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    let detail = `Error creando transacción (${res.status})`;
    try {
      const body = (await res.json()) as { message?: string | string[] };
      if (Array.isArray(body.message)) {
        detail = body.message.join(' · ');
      } else if (typeof body.message === 'string') {
        detail = body.message;
      }
    } catch {
      // mantiene el mensaje por defecto
    }
    throw new Error(detail);
  }

  return res.json();
}

export async function getUpcomingBills(): Promise<Bill[]> {
  const res = await fetch(`${API_URL}/bills/upcoming`);
  if (!res.ok) throw new Error('Error cargando recibos');
  return res.json();
}

export async function payBill(id: string): Promise<Bill> {
  const res = await fetch(`${API_URL}/bills/${id}/pay`, {
    method: 'PATCH',
  });
  if (!res.ok) throw new Error('Error marcando recibo como pagado');
  return res.json();
}
