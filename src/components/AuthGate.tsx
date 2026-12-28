import { useEffect, useState, type FormEvent } from 'react';
import App from '../App';
import type { MedicalVaultData } from '../types/medical';
import { api } from '../utils/api';
import { loadVaultData } from '../utils/storage';

const INPUT =
  'mt-1.5 w-full rounded-xl border border-[#DFDCD1] bg-white px-3.5 py-2.5 text-sm text-[#1C241E] outline-none focus:border-[#1E462F]';

/** Shows the login form, then loads the user's records and opens the app. */
export function AuthGate() {
  const [vault, setVault] = useState<MedicalVaultData | null>(null);
  const [checking, setChecking] = useState(true);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api<{ email: string | null }>('auth/me')
      .then(async (session) => {
        if (session.email) setVault(await loadVaultData());
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setChecking(false));
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(`auth/${mode}`, 'POST', { email, password });
      setVault(await loadVaultData());
      setPassword('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await api('auth/logout', 'POST', {});
    setVault(null);
    setMode('login');
  };

  if (checking) return null;
  if (vault) return <App initialVault={vault} onLogout={handleLogout} />;

  const isLogin = mode === 'login';
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FAF8F4] px-4 text-[#1C241E]">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-3xl border border-[#EAE7DE] bg-[#FDFCF9] p-8 shadow-xs"
      >
        <h1 className="font-serif-editorial text-3xl font-bold">MediVault</h1>
        <p className="mt-1.5 text-sm text-[#626B63]">
          {isLogin ? 'Log in to your health archive.' : 'Create your health archive.'}
        </p>

        <label className="mt-6 block text-xs font-semibold text-[#39423A]">
          Email
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={INPUT}
          />
        </label>
        <label className="mt-4 block text-xs font-semibold text-[#39423A]">
          Password
          <input
            type="password"
            required
            minLength={isLogin ? undefined : 8}
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={INPUT}
          />
        </label>

        {error && (
          <p role="alert" className="mt-4 text-sm font-medium text-[#A2332F]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="mt-6 w-full rounded-xl bg-[#1E462F] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {isLogin ? 'Log in' : 'Create account'}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode(isLogin ? 'register' : 'login');
            setError('');
          }}
          className="mt-4 w-full text-center text-sm font-medium text-[#355A3E]"
        >
          {isLogin ? 'New here? Create an account' : 'Already have an account? Log in'}
        </button>
      </form>
    </main>
  );
}
