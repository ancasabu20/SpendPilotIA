import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  type AuthUser,
  type Bill,
  type MonthlyReport,
  type Transaction,
  UnauthorizedError,
  clearSession,
  createTransaction,
  deleteAllTransactions,
  getMonthlyReport,
  getStoredToken,
  getStoredUser,
  getTransactions,
  getUpcomingBills,
  payBill,
} from './api';
import LoginScreen from './LoginScreen';
import { createLatestRequestRunner } from './utils/latest-request';
import { CreateTransactionSchema } from '../../shared/schemas/transaction.schema';

type FilterType = 'ALL' | 'EXPENSE' | 'INCOME';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900';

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
  const [user, setUser] = useState<AuthUser | null>(() =>
    getStoredToken() ? getStoredUser() : null,
  );
  const initialFilters = readUrlFilters();
  const [search, setSearch] = useState(initialFilters.search);
  const [filterType, setFilterType] = useState<FilterType>(initialFilters.type);
  const [page, setPage] = useState(initialFilters.page);
  const [totalPages, setTotalPages] = useState(1);

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadingTx, setLoadingTx] = useState(true);
  const [txError, setTxError] = useState('');

  const [bills, setBills] = useState<Bill[]>([]);
  const [loadingBills, setLoadingBills] = useState(true);
  const [billsError, setBillsError] = useState('');

  const [monthlyReport, setMonthlyReport] = useState<MonthlyReport | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);

  const [type, setType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [simulateError, setSimulateError] = useState(false);
  const [formError, setFormError] = useState('');

  const requestRunnerRef = useRef(createLatestRequestRunner());

  const loadTransactions = useCallback(
    async (fSearch: string, fType: FilterType, fPage: number) => {
      setLoadingTx(true);
      setTxError('');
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
        setLoadingTx(false);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (err instanceof UnauthorizedError) {
          setUser(null);
          return;
        }
        setTxError('No se pudieron cargar los movimientos. Verifica que el backend esté encendido.');
        setLoadingTx(false);
      }
    },
    [],
  );

  const loadBills = useCallback(async () => {
    setLoadingBills(true);
    setBillsError('');
    try {
      const upcoming = await getUpcomingBills();
      setBills(upcoming);
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        setUser(null);
        return;
      }
      setBillsError('No se pudieron cargar los recibos pendientes.');
    } finally {
      setLoadingBills(false);
    }
  }, []);

  const loadMonthlyReport = useCallback(async () => {
    try {
      const report = await getMonthlyReport();
      setMonthlyReport(report);
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        setUser(null);
      }
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    loadTransactions(search, filterType, page);
  }, [user, search, filterType, page, loadTransactions]);

  useEffect(() => {
    if (!user) return;
    loadBills();
    loadMonthlyReport();
  }, [user, loadBills, loadMonthlyReport]);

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
    setFormError('');

    const parsed = CreateTransactionSchema.safeParse({
      type,
      amount: Number(amount),
      category,
      description,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues.map((i) => i.message).join(' · '));
      return;
    }

    const previousTransactions = transactions;
    const optimisticTx: Transaction = {
      id: `temp-${Date.now()}`,
      userId: user?.id ?? '',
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
      loadMonthlyReport();
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        setUser(null);
        return;
      }
      setTransactions(previousTransactions);
      setAmount(savedAmount);
      setCategory(savedCategory);
      setDescription(savedDescription);
      const reason =
        err instanceof Error ? err.message : 'Error al guardar el movimiento';
      setFormError(`Se revirtió el cambio porque el servidor falló: ${reason}`);
    }
  }

  async function handlePayBill(id: string) {
    try {
      await payBill(id);
      await Promise.all([
        loadBills(),
        loadTransactions(search, filterType, page),
        loadMonthlyReport(),
      ]);
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        setUser(null);
        return;
      }
      setBillsError('No se pudo marcar el recibo como pagado.');
    }
  }

  async function handleDeleteAllTransactions() {
    setClearingAll(true);
    setFormError('');
    try {
      await deleteAllTransactions();
      setConfirmClearAll(false);
      updateFilters({ page: 1 });
      await Promise.all([
        loadTransactions(search, filterType, 1),
        loadMonthlyReport(),
      ]);
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        setUser(null);
        return;
      }
      setFormError('No se pudieron borrar los movimientos.');
    } finally {
      setClearingAll(false);
    }
  }

  const totalExpenses = transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce((acc, t) => acc + Number(t.amount), 0);

  const totalIncome = transactions
    .filter((t) => t.type === 'INCOME')
    .reduce((acc, t) => acc + Number(t.amount), 0);

  if (!user) {
    return <LoginScreen onAuthenticated={(u) => setUser(u)} />;
  }

  function handleLogout() {
    clearSession();
    setUser(null);
    setTransactions([]);
    setBills([]);
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <a
        href="#main-content"
        className={`sr-only focus:not-sr-only focus:inline-block mb-4 px-3 py-2 bg-emerald-500 text-slate-950 font-semibold rounded-lg ${FOCUS_RING}`}
      >
        Ir al contenido principal
      </a>

      <main id="main-content" className="max-w-5xl mx-auto space-y-8">
        <header className="flex items-center justify-between border-b border-slate-800 pb-4">
          <h1 className="text-3xl font-bold text-emerald-400">SpendPilot AI</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-400">
              {user.name} · +{user.whatsapp}
            </span>
            <button
              data-testid="logout-button"
              type="button"
              onClick={handleLogout}
              className={`text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg cursor-pointer ${FOCUS_RING}`}
            >
              Cerrar sesión
            </button>
          </div>
        </header>

        {formError && (
          <div
            role="alert"
            data-testid="error-banner"
            className="bg-red-950 border border-red-700 text-red-200 px-4 py-3 rounded-lg"
          >
            {formError}
          </div>
        )}

        <section aria-label="Resumen financiero" className="grid grid-cols-1 md:grid-cols-3 gap-4">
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

        <section
          aria-labelledby="form-heading"
          className="bg-slate-900 p-6 rounded-xl border border-slate-800 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="form-heading" className="text-xl font-semibold">
              Registrar movimiento
            </h2>
            <label
              htmlFor="simulate-error-toggle"
              className="flex items-center gap-2 text-xs text-amber-300 cursor-pointer"
            >
              <input
                id="simulate-error-toggle"
                data-testid="simulate-error-toggle"
                type="checkbox"
                checked={simulateError}
                onChange={(e) => setSimulateError(e.target.checked)}
                className={`accent-amber-400 rounded ${FOCUS_RING}`}
              />
              Simular fallo del servidor (probar reversión)
            </label>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
          >
            <div className="flex flex-col gap-1">
              <label htmlFor="tx-type" className="text-xs text-slate-300">
                Tipo
              </label>
              <select
                id="tx-type"
                data-testid="tx-type"
                value={type}
                onChange={(e) => setType(e.target.value as 'EXPENSE' | 'INCOME')}
                className={`bg-slate-800 rounded-lg px-3 py-2 ${FOCUS_RING}`}
              >
                <option value="EXPENSE">Gasto</option>
                <option value="INCOME">Ingreso</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="tx-amount" className="text-xs text-slate-300">
                Monto (COP)
              </label>
              <input
                id="tx-amount"
                data-testid="tx-amount"
                type="number"
                placeholder="Ej. 45000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={`bg-slate-800 rounded-lg px-3 py-2 ${FOCUS_RING}`}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="tx-category" className="text-xs text-slate-300">
                Categoría
              </label>
              <input
                id="tx-category"
                data-testid="tx-category"
                type="text"
                placeholder="Ej. Comida"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={`bg-slate-800 rounded-lg px-3 py-2 ${FOCUS_RING}`}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="tx-description" className="text-xs text-slate-300">
                Descripción
              </label>
              <input
                id="tx-description"
                data-testid="tx-description"
                type="text"
                placeholder="Ej. Almuerzo"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={`bg-slate-800 rounded-lg px-3 py-2 ${FOCUS_RING}`}
              />
            </div>

            <button
              data-testid="tx-submit"
              type="submit"
              className={`bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-semibold rounded-lg px-4 py-2 cursor-pointer ${FOCUS_RING}`}
            >
              Guardar
            </button>
          </form>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section
            aria-labelledby="tx-list-heading"
            className="bg-slate-900 p-6 rounded-xl border border-slate-800 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="tx-list-heading" className="text-xl font-semibold">
                Últimos movimientos
              </h2>
              {confirmClearAll ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-rose-300">¿Borrar todos?</span>
                  <button
                    type="button"
                    data-testid="confirm-delete-all"
                    disabled={clearingAll}
                    onClick={handleDeleteAllTransactions}
                    className={`bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold px-2.5 py-1 rounded cursor-pointer ${FOCUS_RING}`}
                  >
                    {clearingAll ? 'Borrando...' : 'Sí, borrar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className={`bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-2.5 py-1 rounded cursor-pointer ${FOCUS_RING}`}
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="delete-all-tx"
                  disabled={transactions.length === 0}
                  onClick={() => setConfirmClearAll(true)}
                  className={`text-xs text-rose-300 hover:text-rose-200 border border-rose-900/70 bg-rose-950/40 hover:bg-rose-950 disabled:opacity-40 px-2.5 py-1 rounded cursor-pointer ${FOCUS_RING}`}
                >
                  Borrar todos
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
              <div className="sm:col-span-2 flex flex-col gap-1">
                <label htmlFor="filter-search" className="text-xs text-slate-300">
                  Buscar movimiento
                </label>
                <input
                  id="filter-search"
                  data-testid="filter-search"
                  type="search"
                  placeholder="Descripción o categoría..."
                  value={search}
                  onChange={(e) => updateFilters({ search: e.target.value, page: 1 })}
                  className={`bg-slate-800 rounded-lg px-3 py-2 text-sm ${FOCUS_RING}`}
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="filter-type" className="text-xs text-slate-300">
                  Filtrar por tipo
                </label>
                <select
                  id="filter-type"
                  data-testid="filter-type"
                  value={filterType}
                  onChange={(e) =>
                    updateFilters({ type: e.target.value as FilterType, page: 1 })
                  }
                  className={`bg-slate-800 rounded-lg px-3 py-2 text-sm ${FOCUS_RING}`}
                >
                  <option value="ALL">Todos</option>
                  <option value="EXPENSE">Gastos</option>
                  <option value="INCOME">Ingresos</option>
                </select>
              </div>
            </div>

            {loadingTx ? (
              <p
                role="status"
                data-testid="tx-loading"
                className="text-sm text-slate-400 py-4 text-center"
              >
                Cargando movimientos...
              </p>
            ) : txError ? (
              <div
                role="alert"
                data-testid="tx-error"
                className="bg-red-950/60 border border-red-800 text-red-200 p-3 rounded-lg text-sm flex items-center justify-between gap-2"
              >
                <span>{txError}</span>
                <button
                  type="button"
                  onClick={() => loadTransactions(search, filterType, page)}
                  className={`px-3 py-1 bg-red-800 hover:bg-red-700 rounded text-xs font-semibold cursor-pointer ${FOCUS_RING}`}
                >
                  Reintentar
                </button>
              </div>
            ) : transactions.length === 0 ? (
              <p
                data-testid="tx-empty"
                className="text-sm text-slate-400 py-6 text-center border border-dashed border-slate-800 rounded-lg"
              >
                No hay movimientos para los filtros actuales.
              </p>
            ) : (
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
                      <p className="text-xs text-slate-400">
                        {tx.category} · {new Date(tx.date).toLocaleDateString('es-CO')}
                      </p>
                    </div>
                    <span
                      className={
                        tx.type === 'INCOME'
                          ? 'text-emerald-400 font-semibold'
                          : 'text-rose-400 font-semibold'
                      }
                    >
                      {tx.type === 'INCOME' ? '+' : '-'}${Number(tx.amount).toLocaleString('es-CO')}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <nav
              aria-label="Paginación de movimientos"
              className="flex items-center justify-between pt-2 border-t border-slate-800 text-sm"
            >
              <button
                type="button"
                data-testid="page-prev"
                disabled={page <= 1}
                onClick={() => updateFilters({ page: page - 1 })}
                className={`px-3 py-1 rounded bg-slate-800 disabled:opacity-40 cursor-pointer ${FOCUS_RING}`}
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
                className={`px-3 py-1 rounded bg-slate-800 disabled:opacity-40 cursor-pointer ${FOCUS_RING}`}
              >
                Siguiente
              </button>
            </nav>
          </section>

          <section
            aria-labelledby="bills-heading"
            className="bg-slate-900 p-6 rounded-xl border border-slate-800 space-y-4"
          >
            <h2 id="bills-heading" className="text-xl font-semibold">
              Recibos pendientes
            </h2>

            {loadingBills ? (
              <p
                role="status"
                data-testid="bills-loading"
                className="text-sm text-slate-400 py-4 text-center"
              >
                Cargando recibos...
              </p>
            ) : billsError ? (
              <div
                role="alert"
                data-testid="bills-error"
                className="bg-red-950/60 border border-red-800 text-red-200 p-3 rounded-lg text-sm flex items-center justify-between gap-2"
              >
                <span>{billsError}</span>
                <button
                  type="button"
                  onClick={loadBills}
                  className={`px-3 py-1 bg-red-800 hover:bg-red-700 rounded text-xs font-semibold cursor-pointer ${FOCUS_RING}`}
                >
                  Reintentar
                </button>
              </div>
            ) : bills.length === 0 ? (
              <p
                data-testid="bills-empty"
                className="text-sm text-slate-400 py-6 text-center border border-dashed border-slate-800 rounded-lg"
              >
                No tienes recibos pendientes por pagar.
              </p>
            ) : (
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
                      type="button"
                      data-testid={`pay-bill-${bill.id}`}
                      onClick={() => handlePayBill(bill.id)}
                      className={`bg-sky-500 hover:bg-sky-600 text-slate-950 text-sm font-semibold px-3 py-1 rounded-lg cursor-pointer ${FOCUS_RING}`}
                    >
                      Pagar
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section
          aria-labelledby="monthly-report-heading"
          className="bg-slate-900 p-6 rounded-xl border border-slate-800 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="monthly-report-heading" className="text-xl font-semibold">
              Reporte mensual de gastos
            </h2>
            {monthlyReport && (
              <span className="text-xs text-slate-400">
                Fecha del reporte:{' '}
                {new Date(monthlyReport.generatedAt).toLocaleDateString('es-CO')}
              </span>
            )}
          </div>

          {!monthlyReport || monthlyReport.months.length === 0 ? (
            <p className="text-sm text-slate-400 py-4 text-center border border-dashed border-slate-800 rounded-lg">
              Aún no hay movimientos para discriminar por mes.
            </p>
          ) : (
            <ul data-testid="monthly-report-list" className="space-y-2">
              {monthlyReport.months.map((item) => (
                <li
                  key={item.month}
                  className="flex flex-wrap justify-between items-center gap-2 bg-slate-800/60 px-4 py-3 rounded-lg text-sm"
                >
                  <div>
                    <p className="font-semibold capitalize">{item.label}</p>
                    <p className="text-xs text-slate-400">
                      {item.count} movimiento{item.count === 1 ? '' : 's'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-4 text-right">
                    <span className="text-emerald-400">
                      Ingresos: ${item.totalIncome.toLocaleString('es-CO')}
                    </span>
                    <span className="text-rose-400 font-semibold">
                      Gastos: ${item.totalExpenses.toLocaleString('es-CO')}
                    </span>
                    <span className="text-sky-400 font-semibold">
                      Balance: ${item.balance.toLocaleString('es-CO')}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
