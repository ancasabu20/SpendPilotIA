const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1';

export interface Transaction {
  id: string;
  userId: string;
  type: 'EXPENSE' | 'INCOME';
  amount: number;
  category: string;
  description: string;
  date: string;
}

export interface Bill {
  id: string;
  userId: string;
  title: string;
  amount: number;
  dueDay: number;
  isPaid: boolean;
}

export async function getTransactions(): Promise<Transaction[]> {
  const res = await fetch(`${API_URL}/transactions`);
  if (!res.ok) throw new Error(`Error cargando transacciones (${res.status})`);
  return res.json();
}

export async function createTransaction(payload: {
  userId: string;
  type: 'EXPENSE' | 'INCOME';
  amount: number;
  category: string;
  description: string;
}): Promise<Transaction> {
  const res = await fetch(`${API_URL}/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Error creando transacción (${res.status})${body ? `: ${body}` : ''}`);
  }
  return res.json();
}

export async function getUpcomingBills(): Promise<Bill[]> {
  const res = await fetch(`${API_URL}/bills/upcoming`);
  if (!res.ok) throw new Error(`Error cargando recibos (${res.status})`);
  return res.json();
}

export async function payBill(id: string): Promise<Bill> {
  const res = await fetch(`${API_URL}/bills/${id}/pay`, {
    method: 'PATCH',
  });
  if (!res.ok) throw new Error('Error marcando recibo como pagado');
  return res.json();
}