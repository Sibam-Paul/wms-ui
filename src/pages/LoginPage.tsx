import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Warehouse } from 'lucide-react';
import { useAuth } from '../context/auth-context';
import { ThemeToggle } from '../components/ThemeToggle';
import { ApiError } from '../lib/api';

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/warehouse" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(username.trim(), password);
      navigate('/warehouse', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to sign in. Verify API connectivity and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-950 flex flex-col items-center justify-center p-4">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <main className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-lg border border-zinc-400 dark:border-zinc-700 border-t-4 border-t-amber-600 dark:border-t-amber-500 p-6 sm:p-8">
        <div className="flex items-center gap-3 pb-5 mb-6 border-b border-zinc-200 dark:border-zinc-800">
          <div className="w-10 h-10 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 flex items-center justify-center shrink-0">
            <Warehouse className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-zinc-50 tracking-tight">
              GridFlow WMS
            </h1>
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mt-0.5">
              Operator Access · Bay A1 System
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-md border border-red-600 dark:border-red-500 bg-red-50 dark:bg-red-950/70 px-3.5 py-2.5 text-sm text-red-900 dark:text-red-200"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-700 dark:text-red-300" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="username"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5"
            >
              Username
            </label>
            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full min-h-[44px] rounded-md border border-zinc-500 dark:border-zinc-500 bg-white dark:bg-zinc-950 px-3 py-2 text-sm font-mono text-zinc-950 dark:text-zinc-50 placeholder-zinc-500 dark:placeholder-zinc-400 transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[44px] rounded-md border border-zinc-500 dark:border-zinc-500 bg-white dark:bg-zinc-950 px-3 py-2 text-sm text-zinc-950 dark:text-zinc-50 placeholder-zinc-500 dark:placeholder-zinc-400 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] rounded-md bg-zinc-900 dark:bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 active:bg-zinc-950 dark:active:bg-zinc-300 disabled:opacity-55 transition-colors mt-2"
          >
            {submitting ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>
      </main>
    </div>
  );
}
