import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  type Bill,
  type Transaction,
  createTransaction,
  getTransactions,
  getUpcomingBills,
  payBill,
} from './api';
import { createLatestRequestRunner } from './utils/latest-request';
import { CreateTransactionSchema } from '../../shared/schemas/transaction.schema';

const DEMO_USER_ID = '11111111-1111-4111-8111-111111111111';

type FilterType = 'ALL' | 'EXPENSE' | 'INCOME';

function readUrlFilters(): { search: string; type: FilterType; page: number } {
  const params = new URLSearchParams(window.location.search);
  const search = params.get('search') ?? '';
  const rawType = params.get('type');
  const type: FilterType =
    rawType === 'EXPENSE' || rawType === 'INCOME' ? rawType : 'ALL';
  const rawPage = Number(params.get('page') ?? '1');
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
  return { search, type, page };
}

function writeUrlFilters(next: { search: string; type: FilterType; page: number }) {
  const params = new URLSearchParams();
  if (next.search.trim()) params.set('search', next.search.trim());
  if (next.type !== 'ALL') params.set('type', next.type);
  if (next.page > 1) params.set('page', String(next.page));
  const qs = params.toString();
  const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
  window.history.pushState(null, '', nextUrl);
}

export default function App() {
  const initialFilters = readUrlFilters();
  const [search, setSearch] = useState(initialFilters.search);
  const [filterType, setFilterType] = useState<FilterType>(initialFilters.type);
  const [page, setPage] = useState(initialFilters.page);
  const [totalPages, setTotalPages] = useState(1);

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [type, setType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [simulateError, setSimulateError] = useState(false);
  const [error, setError] = useState('');

  const requestRunnerRef = useRef(createLatestRequestRunner());

  const loadTransactions = useCallback(
    async (fSearch: string, fType: FilterType, fPage: number) => {
      try {
        const result = await requestRunnerRef.current.run((signal) =>
          getTransactions({
            search: fSearch,
            type: fType,
            page: fPage,
            limit: 5,
            signal,
          }),
        );
        if (!result.isLatest) return;
        setTransactions(result.data.items);
        setTotalPages(result.data.totalPages);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError('No se pudo conectar con el backend en http://localhost:3000');
      }
    },
    [],
  );

  const loadBills = useCallback(async () => {
    try {
      const upcoming = await getUpcomingBills();
      setBills(upcoming);
    } catch {
      setError('No se pudo conectar con el backend en http://localhost:3000');
    }
  }, []);

  useEffect(() => {
    loadTransactions(search, filterType, page);
  }, [search, filterType, page, loadTransactions]);

  useEffect(() => {
    loadBills();
  }, [loadBills]);

  useEffect(() => {
    const onPopState = () => {
      const urlState = readUrlFilters();
      setSearch(urlState.search);
      setFilterType(urlState.type);
      setPage(urlState.page);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function updateFilters(next: { search?: string; type?: FilterType; page?: number }) {
    const updated = {
      search: next.search ?? search,
      type: next.type ?? filterType,
      page: next.page ?? page,
    };
    setSearch(updated.search);
    setFilterType(updated.type);
    setPage(updated.page);
    writeUrlFilters(updated);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    const parsed = CreateTransactionSchema.safeParse({
      userId: DEMO_USER_ID,
      type,
      amount: Number(amount),
      category,
      description,
    });

    if (!parsed.success) {
      setError(parsed.error.issues.map((i) => i.message).join(' · '));
      return;
    }

    const previousTransactions = transactions;
    const optimisticTx: Transaction = {
      id: `temp-${Date.now()}`,
      userId: parsed.data.userId,
      type: parsed.data.type,
      amount: parsed.data.amount,
      category: parsed.data.category,
      description: parsed.data.description,
      date: new Date().toISOString(),
      optimistic: true,
    };

    setTransactions([optimisticTx, ...previousTransactions]);
    const savedAmount = amount;
    const savedCategory = category;
    const savedDescription = description;
    setAmount('');
    setCategory('');
    setDescription('');

    try {
      const created = await createTransaction(parsed.data, { simulateError });
      setTransactions((current) =>
        current.map((tx) => (tx.id === optimisticTx.id ? created : tx)),
      );
    } catch (err) {
      setTransactions(previousTransactions);
      setAmount(savedAmount);
      setCategory(savedCategory);
      setDescription(savedDescription);
      const reason =
        err instanceof Error ? err.message : 'Error al guardar el movimiento';
      setError(`Se revirtió el cambio porque el servidor falló: ${reason}`);
    }
  }

  async function handlePayBill(id: string) {
    await payBill(id);
    await loadBills();
  }

  const totalExpenses = transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce((acc, t) => acc + Number(t.amount), 0);

  const totalIncome = transactions
    .filter((t) => t.type === 'INCOME')
    .reduce((acc, t) => acc + Number(t.amount), 0);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <header className="flex items-center justify-between border-b border-slate-800 pb-4">
          <h1 className="text-3xl font-bold text-emerald-400">SpendPilot AI</h1>
          <span className="text-sm text-slate-400">Finanzas personales</span>
        </header>

        {error && (
          <div
            role="alert"
            data-testid="error-banner"
            className="bg-red-950 border border-red-700 text-red-200 px-4 py-3 rounded-lg"
          >
            {error}
          </div>
        )}

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
            <p className="text-sm text-slate-400">Ingresos (vista actual)</p>
            <p data-testid="total-income" className="text-2xl font-bold text-emerald-400">
              ${totalIncome.toLocaleString('es-CO')}
            </p>
          </div>
          <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
            <p className="text-sm text-slate-400">Gastos (vista actual)</p>
            <p data-testid="total-expenses" className="text-2xl font-bold text-rose-400">
              ${totalExpenses.toLocaleString('es-CO')}
            </p>
          </div>
          <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
            <p className="text-sm text-slate-400">Balance (vista actual)</p>
            <p data-testid="total-balance" className="text-2xl font-bold text-sky-400">
              ${(totalIncome - totalExpenses).toLocaleString('es-CO')}
            </p>
          </div>
        </section>

        <section className="bg-slate-900 p-6 rounded-xl border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold">Registrar movimiento</h2>
            <label className="flex items-center gap-2 text-xs text-amber-300 cursor-pointer">
              <input
                data-testid="simulate-error-toggle"
                type="checkbox"
                checked={simulateError}
                onChange={(e) => setSimulateError(e.target.checked)}
                className="accent-amber-400"
              />
              Simular fallo del servidor (probar reversión)
            </label>
          </div>

          <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <select
              data-testid="tx-type"
              value={type}
              onChange={(e) => setType(e.target.value as 'EXPENSE' | 'INCOME')}
              className="bg-slate-800 rounded-lg px-3 py-2"
            >
              <option value="EXPENSE">Gasto</option>
              <option value="INCOME">Ingreso</option>
            </select>
            <input
              data-testid="tx-amount"
              type="number"
              placeholder="Monto (COP)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="bg-slate-800 rounded-lg px-3 py-2"
            />
            <input
              data-testid="tx-category"
              type="text"
              placeholder="Categoría"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="bg-slate-800 rounded-lg px-3 py-2"
            />
            <input
              data-testid="tx-description"
              type="text"
              placeholder="Descripción"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-slate-800 rounded-lg px-3 py-2"
            />
            <button
              data-testid="tx-submit"
              type="submit"
              className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-semibold rounded-lg px-4 py-2 cursor-pointer"
            >
              Guardar
            </button>
          </form>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-slate-900 p-6 rounded-xl border border-slate-800 space-y-4">
            <h2 className="text-xl font-semibold">Últimos movimientos</h2>

            <div className="flex flex-wrap gap-2">
              <input
                data-testid="filter-search"
                type="search"
                placeholder="Buscar por descripción o categoría..."
                value={search}
                onChange={(e) => updateFilters({ search: e.target.value, page: 1 })}
                className="flex-1 min-w-44 bg-slate-800 rounded-lg px-3 py-2 text-sm"
              />
              <select
                data-testid="filter-type"
                value={filterType}
                onChange={(e) =>
                  updateFilters({ type: e.target.value as FilterType, page: 1 })
                }
                className="bg-slate-800 rounded-lg px-3 py-2 text-sm"
              >
                <option value="ALL">Todos</option>
                <option value="EXPENSE">Gastos</option>
                <option value="INCOME">Ingresos</option>
              </select>
            </div>

            <ul data-testid="tx-list" className="space-y-2">
              {transactions.map((tx) => (
                <li
                  key={tx.id}
                  className={`flex justify-between items-center bg-slate-800/60 px-3 py-2 rounded-lg ${
                    tx.optimistic ? 'opacity-60 border border-dashed border-emerald-500' : ''
                  }`}
                >
                  <div>
                    <p className="font-medium">
                      {tx.description}
                      {tx.optimistic && (
                        <span className="ml-2 text-xs text-emerald-400">Guardando...</span>
                      )}
                    </p>
                    <p className="text-xs text-slate-400">{tx.category}</p>
                  </div>
                  <span
                    className={
                      tx.type === 'INCOME' ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'
                    }
                  >
                    {tx.type === 'INCOME' ? '+' : '-'}${Number(tx.amount).toLocaleString('es-CO')}
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-sm">
              <button
                type="button"
                data-testid="page-prev"
                disabled={page <= 1}
                onClick={() => updateFilters({ page: page - 1 })}
                className="px-3 py-1 rounded bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                Anterior
              </button>
              <span data-testid="page-indicator" className="text-slate-400">
                Página {page} de {totalPages}
              </span>
              <button
                type="button"
                data-testid="page-next"
                disabled={page >= totalPages}
                onClick={() => updateFilters({ page: page + 1 })}
                className="px-3 py-1 rounded bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                Siguiente
              </button>
            </div>
          </section>

          <section className="bg-slate-900 p-6 rounded-xl border border-slate-800">
            <h2 className="text-xl font-semibold mb-4">Recibos pendientes</h2>
            <ul data-testid="bills-list" className="space-y-2">
              {bills.map((bill) => (
                <li
                  key={bill.id}
                  className="flex justify-between items-center bg-slate-800/60 px-3 py-2 rounded-lg"
                >
                  <div>
                    <p className="font-medium">{bill.title}</p>
                    <p className="text-xs text-slate-400">
                      Vence día {bill.dueDay} · ${Number(bill.amount).toLocaleString('es-CO')}
                    </p>
                  </div>
                  <button
                    data-testid={`pay-bill-${bill.id}`}
                    onClick={() => handlePayBill(bill.id)}
                    className="bg-sky-500 hover:bg-sky-600 text-slate-950 text-sm font-semibold px-3 py-1 rounded-lg cursor-pointer"
                  >
                    Pagar
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
