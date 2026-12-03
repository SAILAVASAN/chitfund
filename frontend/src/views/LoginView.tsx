import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Gavel,
  IndianRupee,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Users,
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
    <div
      className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6 lg:p-10 relative overflow-hidden"
      style={{
        backgroundImage:
          'radial-gradient(circle at 15% 20%, rgba(99, 102, 241, 0.12), transparent 35%), radial-gradient(circle at 85% 80%, rgba(139, 92, 246, 0.14), transparent 35%), linear-gradient(to right, rgba(148, 163, 184, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.08) 1px, transparent 1px)',
        backgroundSize: '100% 100%, 100% 100%, 36px 36px, 36px 36px',
      }}
    >
      <div className="relative z-10 w-full max-w-5xl rounded-3xl border border-slate-200/90 bg-white shadow-2xl shadow-indigo-950/10 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Chit-Fund Visual & Brand Showcase Panel */}
        <div className="lg:col-span-6 relative bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 p-8 sm:p-10 flex flex-col justify-between text-white overflow-hidden">
          {/* Subtle Decorative Rings */}
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full border border-white/15" />
          <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -left-16 -bottom-16 h-56 w-56 rounded-full bg-white/5 blur-xl" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-3 mb-7">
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

            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-snug mb-2.5">
              Smart, Transparent Chit Fund Management.
            </h2>
            <p className="text-sm text-indigo-100/90 leading-relaxed mb-6">
              Run live reverse auctions, automate monthly dividends & reminders, and empower members with instant UPI payments.
            </p>

            {/* Bespoke Chit-Fund Cycle Visual */}
            <div className="rounded-2xl border border-white/20 bg-white/10 backdrop-blur-md p-4 mb-5 shadow-lg">
              <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-100 mb-3">
                Automated Monthly Chit Cycle
              </div>
              <div className="grid grid-cols-3 items-center gap-2 text-center">
                <div className="rounded-xl bg-white/10 border border-white/15 p-2.5">
                  <IndianRupee className="h-4 w-4 text-emerald-300 mx-auto mb-1" />
                  <div className="font-display text-xs font-bold text-white tabular-nums">₹10L Pool</div>
                  <div className="text-[10px] text-indigo-100">20 Members</div>
                </div>
                <div className="relative rounded-xl bg-white/15 border border-white/25 p-2.5">
                  <ArrowRight className="h-3 w-3 text-white/70 absolute -left-2.5 top-1/2 -translate-y-1/2 hidden sm:block" />
                  <Gavel className="h-4 w-4 text-amber-300 mx-auto mb-1" />
                  <div className="font-display text-xs font-bold text-white">Auction</div>
                  <div className="text-[10px] text-indigo-100">Live Reverse Bid</div>
                  <ArrowRight className="h-3 w-3 text-white/70 absolute -right-2.5 top-1/2 -translate-y-1/2 hidden sm:block" />
                </div>
                <div className="rounded-xl bg-white/10 border border-white/15 p-2.5">
                  <Users className="h-4 w-4 text-cyan-300 mx-auto mb-1" />
                  <div className="font-display text-xs font-bold text-white tabular-nums">Dividend</div>
                  <div className="text-[10px] text-indigo-100">Auto-Shared</div>
                </div>
              </div>
            </div>

            <div className="space-y-2 text-xs text-white/95">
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

          <div className="relative z-10 mt-7 pt-4 border-t border-white/15 flex items-center justify-between text-[11px] text-indigo-100">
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
