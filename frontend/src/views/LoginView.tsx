import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, setStoredSession } from '../lib/api';
import type { AuthUser } from '../types/chitfund';

interface LoginViewProps {
  onLogin: (user: AuthUser) => void;
}

const DEMO_ACCOUNTS = [
  {
    label: 'Foreman (Admin)',
    sub: 'Full Dashboard',
    email: 'admin@chitflow.in',
    pass: 'admin123',
    ring: 'hover:border-indigo-400 hover:bg-indigo-50/70',
    badge: 'text-indigo-600',
  },
  {
    label: 'Collection Agent',
    sub: 'Dues & KYC',
    email: 'agent@chitflow.in',
    pass: 'agent123',
    ring: 'hover:border-violet-400 hover:bg-violet-50/70',
    badge: 'text-violet-600',
  },
  {
    label: 'Member Portal',
    sub: 'Bid & Pay UPI',
    email: 'member@chitflow.in',
    pass: 'member123',
    ring: 'hover:border-emerald-400 hover:bg-emerald-50/70',
    badge: 'text-emerald-600',
  },
];

export function LoginView({ onLogin }: LoginViewProps) {
  const [email, setEmail] = useState('admin@chitflow.in');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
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
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-indigo-50/40 to-violet-50/60 flex items-center justify-center p-4 sm:p-6 lg:p-10 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-indigo-400/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-violet-400/15 blur-3xl" />

      <div className="relative z-10 w-full max-w-5xl rounded-3xl border border-slate-200/80 bg-white shadow-2xl shadow-indigo-950/10 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Vibrant Indigo/Violet Brand Panel (matching reference style) */}
        <div className="lg:col-span-6 relative bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 p-8 sm:p-10 flex flex-col justify-between text-white">
          <div>
            <div className="inline-flex items-center gap-3 mb-8">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 text-white shadow-lg">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <div className="font-display text-xl font-bold tracking-tight text-white">
                  ChitFlow Pro
                </div>
                <div className="text-[11px] font-medium text-indigo-100">
                  Executive Chit Fund & Auction OS
                </div>
              </div>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-snug mb-3">
              Smart, Transparent Chit Fund Management.
            </h2>
            <p className="text-sm text-indigo-100/90 leading-relaxed mb-8">
              Run live reverse auctions, automate monthly dividends & reminders, and empower members with instant UPI payments.
            </p>

            <div className="rounded-2xl border border-white/20 bg-white/10 backdrop-blur-md p-5 space-y-4 shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-indigo-100">Live Platform Highlights</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold text-white">
                  <TrendingUp className="h-3 w-3" /> Automated
                </span>
              </div>
              <div className="space-y-2.5 text-xs text-white/95">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
                  <span>Real-time Reverse Auctions & Dividend Calculator</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
                  <span>WhatsApp/SMS Reminders + UPI Webhook Reconciliation</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
                  <span>Self-Service Member Portal & 1-Click PDF Receipts</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-white/15 flex items-center justify-between text-[11px] text-indigo-100">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
              JWT Secured & Role-Based
            </span>
            <span>Surety & Compliance Ready</span>
          </div>
        </div>

        {/* Right Crisp White Sign-In Form Panel */}
        <div className="lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-center bg-white">
          <div className="mb-7">
            <h1 className="font-display text-2xl font-bold text-slate-900">Hello Again!</h1>
            <p className="text-xs text-slate-500 mt-1">
              Sign in to access your Foreman Dashboard or Member Portal.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-hidden transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-11 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-hidden transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 py-3 text-sm font-bold text-white hover:opacity-95 transition shadow-lg shadow-indigo-600/25 disabled:opacity-50 mt-2"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-7 pt-6 border-t border-slate-100 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              1-Click Demo Access
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acc) => {
                const selected = email === acc.email;
                return (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.pass);
                    }}
                    className={`rounded-xl border px-3 py-2.5 text-left transition ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50/70'
                        : 'border-slate-200 bg-slate-50/70'
                    } ${acc.ring}`}
                  >
                    <div className={`text-xs font-bold ${acc.badge}`}>{acc.label}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{acc.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
