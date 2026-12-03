import { Lock, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, setStoredSession } from '../lib/api';
import type { AuthUser } from '../types/chitfund';

interface LoginViewProps {
  onLogin: (user: AuthUser) => void;
}

export function LoginView({ onLogin }: LoginViewProps) {
  const [email, setEmail] = useState('admin@chitflow.in');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.login(email, password);
      setStoredSession(res.token, res.user);
      onLogin(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/90 p-8 shadow-2xl shadow-black/50">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 shadow-lg shadow-emerald-500/20">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-white">
              ChitFlow <span className="text-emerald-400">Pro</span>
            </h1>
            <p className="text-xs text-slate-400">Executive Chit Fund & Auction OS</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition shadow-lg shadow-emerald-500/20 disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-800 space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Quick Demo Accounts
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail('admin@chitflow.in');
                setPassword('admin123');
              }}
              className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-left hover:border-emerald-500/40 transition"
            >
              <div className="text-xs font-bold text-emerald-300">Admin</div>
              <div className="text-[10px] text-slate-400">Foreman OS</div>
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('agent@chitflow.in');
                setPassword('agent123');
              }}
              className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-left hover:border-cyan-500/40 transition"
            >
              <div className="text-xs font-bold text-cyan-300">Agent</div>
              <div className="text-[10px] text-slate-400">Collections</div>
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('member@chitflow.in');
                setPassword('member123');
              }}
              className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-left hover:border-violet-500/40 transition"
            >
              <div className="text-xs font-bold text-violet-300">Member</div>
              <div className="text-[10px] text-slate-400">Self-Service</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
