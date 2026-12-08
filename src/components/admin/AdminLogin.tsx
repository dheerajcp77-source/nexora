import { ArrowLeft, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { validateAdminSetupInput } from '../../lib/validation';
import { NexoraLogo } from '../NexoraLogo';
import { loginAdmin, setupOwnerPassword } from './AdminApi';

interface AdminLoginProps {
  setupRequired: boolean;
  dbConfigured?: boolean;
  notice?: string;
  onAuthenticated: () => void;
  onBackToSite: () => void;
}

export function AdminLogin({
  setupRequired,
  dbConfigured = true,
  notice,
  onAuthenticated,
  onBackToSite,
}: AdminLoginProps) {
  const [username, setUsername] = useState('nexora');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (setupRequired) {
      const check = validateAdminSetupInput(username, password, confirmPassword);
      if (!check.valid) {
        setError(check.error || 'Invalid setup input.');
        return;
      }
      setLoading(true);
      try {
        await setupOwnerPassword({ username, password, confirmPassword });
        onAuthenticated();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to configure owner password.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!username.trim() || !password) {
      setError('Please enter both username and password.');
      return;
    }

    setLoading(true);
    try {
      await loginAdmin({ username: username.trim(), password });
      onAuthenticated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#050E22] via-[#091A3B] to-[#06122A] flex flex-col justify-center px-4 py-12 text-slate-900">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <NexoraLogo darkSurface={true} />
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onBackToSite();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-200 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Public Website</span>
          </a>
        </div>

        <div className="rounded-2xl border border-blue-400/25 bg-white p-7 sm:p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
              {setupRequired ? <KeyRound className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900">
                {setupRequired ? 'Configure Owner Password' : 'Admin Portal Login'}
              </h1>
              <p className="text-xs text-slate-500">
                NEXORA TECHNOLOGIES KOPPA · Restricted Access
              </p>
            </div>
          </div>

          {!dbConfigured && (
            <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 leading-relaxed">
              <strong>Database setup needed:</strong>{' '}
              {notice ||
                'Bind a Cloudflare D1 database with binding name DB in Cloudflare Pages Settings -> Functions -> D1 database bindings, then retry a deployment.'}
            </div>
          )}

          {setupRequired && (
            <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-xs text-blue-900 leading-relaxed">
              No server-side admin password is set yet. Claim your owner password for username{' '}
              <strong className="font-mono">nexora</strong> below to lock and secure the dashboard.
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="admin-username"
                className="block text-sm font-semibold text-slate-800 mb-1.5"
              >
                Username
              </label>
              <input
                id="admin-username"
                name="username"
                type="text"
                autoComplete="username"
                value={username}
                readOnly={setupRequired}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter authorized username"
                className={`w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                  setupRequired ? 'bg-slate-100 text-slate-700' : 'bg-white'
                }`}
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-semibold text-slate-800 mb-1.5"
              >
                {setupRequired ? 'Choose Owner Password (min 8 characters)' : 'Password'}
              </label>
              <input
                id="admin-password"
                name="password"
                type="password"
                autoComplete={setupRequired ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            {setupRequired && (
              <div>
                <label
                  htmlFor="admin-confirm-password"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  Confirm Owner Password
                </label>
                <input
                  id="admin-confirm-password"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-5 py-3 text-sm font-bold text-white shadow-md hover:from-blue-500 hover:to-cyan-600 disabled:opacity-60 transition-all"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>
                {loading
                  ? 'Verifying...'
                  : setupRequired
                  ? 'Set Password & Sign In'
                  : 'Sign In to Admin Panel'}
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
