import { useState, type FormEvent } from 'react';
import { type AuthUser, requestOtp, verifyOtp } from './api';

interface LoginScreenProps {
  onAuthenticated: (user: AuthUser) => void;
}

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900';

export default function LoginScreen({ onAuthenticated }: LoginScreenProps) {
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [whatsapp, setWhatsapp] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function handleRequestOtp(e: FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await requestOtp(whatsapp);
      setWhatsapp(res.whatsapp);
      setInfo(res.message);
      setStep('code');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar el código');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await verifyOtp({
        whatsapp,
        code: code.trim(),
        ...(name.trim() ? { name: name.trim() } : {}),
      });
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Código inválido o expirado');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <main className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
        <header className="space-y-1 text-center">
          <h1 className="text-3xl font-bold text-emerald-400">SpendPilot AI</h1>
          <p className="text-sm text-slate-400">
            Inicia sesión con tu WhatsApp para ver tus movimientos
          </p>
        </header>

        {error && (
          <div
            role="alert"
            className="bg-red-950 border border-red-700 text-red-200 px-4 py-3 rounded-lg text-sm"
          >
            {error}
          </div>
        )}

        {info && (
          <div className="bg-emerald-950/60 border border-emerald-700 text-emerald-200 px-4 py-3 rounded-lg text-sm">
            {info}
          </div>
        )}

        {step === 'phone' ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-whatsapp" className="text-xs text-slate-300">
                Número de WhatsApp (con indicativo de país)
              </label>
              <input
                id="login-whatsapp"
                data-testid="login-whatsapp"
                type="tel"
                required
                placeholder="Ej. 573507619094"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className={`bg-slate-800 rounded-lg px-3 py-2.5 text-slate-100 ${FOCUS_RING}`}
              />
            </div>

            <button
              data-testid="login-send-otp"
              type="submit"
              disabled={loading}
              className={`w-full bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-slate-950 font-semibold rounded-lg px-4 py-2.5 cursor-pointer ${FOCUS_RING}`}
            >
              {loading ? 'Enviando...' : 'Enviar código por WhatsApp'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-code" className="text-xs text-slate-300">
                Código de 6 dígitos enviado a +{whatsapp}
              </label>
              <input
                id="login-code"
                data-testid="login-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className={`bg-slate-800 rounded-lg px-3 py-2.5 text-center tracking-widest text-lg font-mono ${FOCUS_RING}`}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-name" className="text-xs text-slate-300">
                Tu nombre (opcional)
              </label>
              <input
                id="login-name"
                type="text"
                placeholder="Ej. Andrea"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`bg-slate-800 rounded-lg px-3 py-2 text-slate-100 ${FOCUS_RING}`}
              />
            </div>

            <button
              data-testid="login-verify-otp"
              type="submit"
              disabled={loading}
              className={`w-full bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-slate-950 font-semibold rounded-lg px-4 py-2.5 cursor-pointer ${FOCUS_RING}`}
            >
              {loading ? 'Verificando...' : 'Ingresar'}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep('phone');
                setCode('');
                setError('');
                setInfo('');
              }}
              className={`w-full text-xs text-slate-400 hover:text-slate-200 py-1 cursor-pointer ${FOCUS_RING}`}
            >
              Cambiar número o reenviar código
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
