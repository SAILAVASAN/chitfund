import {
  ArrowRight,
  BadgeCheck,
  Eye,
  EyeOff,
  Gavel,
  Landmark,
  Lock,
  Mail,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useState, type FormEvent, type MouseEvent } from 'react';
import { api, setStoredSession } from '../lib/api';
import type { AuthUser } from '../types/chitfund';

interface LoginViewProps {
  onLogin: (user: AuthUser) => void;
  onBack?: () => void;
}

const DEMO_ACCOUNTS = [
  {
    label: 'Administrator',
    sub: 'Full control',
    email: 'admin@chitflow.in',
    pass: 'admin123',
    accent: 'from-amber-400 to-orange-500',
  },
  {
    label: 'Collection Agent',
    sub: 'KYC & dues',
    email: 'agent@chitflow.in',
    pass: 'agent123',
    accent: 'from-sky-400 to-cyan-500',
  },
  {
    label: 'Member',
    sub: 'Bid & pay',
    email: 'member@chitflow.in',
    pass: 'member123',
    accent: 'from-emerald-400 to-teal-500',
  },
];

export function LoginView({ onLogin, onBack }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [forgotMessage, setForgotMessage] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.login(email.trim(), password);
      setStoredSession(res.token, res.user);
      if (!rememberMe) {
        sessionStorage.setItem('chitflow_session_only', 'true');
      } else {
        sessionStorage.removeItem('chitflow_session_only');
      }
      onLogin(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setLoading(false);
    }
  }

  function selectDemoAccount(account: (typeof DEMO_ACCOUNTS)[number]) {
    setEmail(account.email);
    setPassword(account.pass);
    setError('');
  }

  function handleCardMove(event: MouseEvent<HTMLElement>) {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const card = event.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const rotateX = ((y / rect.height) - 0.5) * -3;
    const rotateY = ((x / rect.width) - 0.5) * 3;

    card.style.setProperty('--spotlight-x', `${x}px`);
    card.style.setProperty('--spotlight-y', `${y}px`);
    card.style.transform = `perspective(1400px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-2px)`;
  }

  function resetCardTransform(event: MouseEvent<HTMLElement>) {
    event.currentTarget.style.transform = '';
  }

  async function handleForgotPassword() {
    setError('');
    setForgotMessage('');
    if (!email) {
      setError('Enter your email address before requesting password recovery.');
      return;
    }
    try {
      const result = await api.requestPasswordReset(email.trim());
      setForgotMessage(result.message ?? 'Password reset instructions have been sent.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to request password recovery');
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#091512] px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
      <div className="pointer-events-none absolute -left-40 -top-40 h-[420px] w-[420px] rounded-full bg-emerald-500/10 blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-52 right-[-10%] h-[520px] w-[520px] rounded-full bg-amber-400/8 blur-[120px]" />

      <div className="relative mx-auto flex min-h-[calc(100vh-40px)] max-w-[1180px] items-center lg:min-h-[calc(100vh-64px)]">
        <section
          onMouseMove={handleCardMove}
          onMouseLeave={resetCardTransform}
          className="login-card-enter grid w-full overflow-hidden rounded-[28px] border border-white/10 bg-white shadow-[0_30px_100px_rgba(0,0,0,.42)] lg:grid-cols-[1.08fr_.92fr]"
        >
          {/* Brand panel */}
          <div className="relative hidden min-h-[680px] flex-col justify-between overflow-hidden bg-[linear-gradient(145deg,#12382d_0%,#0b2821_55%,#071b17_100%)] p-10 text-white lg:flex xl:p-12">
            <div className="pointer-events-none absolute inset-0 opacity-60" style={{ background: 'radial-gradient(420px circle at var(--spotlight-x, 75%) var(--spotlight-y, 35%), rgba(251,191,36,.10), transparent 55%)' }} />
            <div className="absolute inset-0 opacity-[0.08]" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }} />
            <div className="login-motion-ring absolute -right-32 top-20 h-80 w-80 rounded-full border border-amber-300/15" />
            <div className="login-motion-ring absolute -right-16 top-36 h-48 w-48 rounded-full border border-amber-300/20" style={{ animationDirection: 'reverse', animationDuration: '22s' }} />
            <div className="login-motion-glow absolute right-8 top-24 h-28 w-28 rounded-full bg-amber-300/10 blur-3xl" />

            <div className="login-content-enter relative z-10">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-300/30 bg-amber-300/10 text-amber-300 shadow-[0_12px_30px_rgba(0,0,0,.18)]">
                  <Landmark className="h-6 w-6" />
                </div>
                <div>
                  <div className="font-display text-[21px] font-bold tracking-tight">ChitFlow <span className="text-amber-300">Pro</span></div>
                  <div className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-100/60">Chit fund suite</div>
                </div>
              </div>

              <div className="mt-16 max-w-[470px]">
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-300/15 bg-emerald-300/8 px-3 py-1.5 text-[11px] font-semibold text-emerald-100">
                  <BadgeCheck className="h-3.5 w-3.5 text-amber-300" />
                  Trusted auction &amp; collection operations
                </div>
                <h1 className="font-display text-4xl font-bold leading-[1.12] tracking-tight xl:text-[46px]">
                  Grow every chit cycle with complete clarity.
                </h1>
                <p className="mt-5 max-w-[430px] text-sm leading-7 text-emerald-50/70">
                  Manage groups, auctions, collections and member payouts from one secure, beautifully organized workspace.
                </p>
              </div>

              <div className="mt-10 grid max-w-[470px] grid-cols-3 gap-3">
                <div className="rounded-2xl border border-white/10 bg-white/[0.055] p-4 backdrop-blur-sm">
                  <Gavel className="h-5 w-5 text-amber-300" />
                  <div className="mt-3 text-lg font-bold tabular-nums">Live</div>
                  <div className="mt-1 text-[10px] text-emerald-100/60">Reverse auctions</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.055] p-4 backdrop-blur-sm">
                  <TrendingUp className="h-5 w-5 text-emerald-300" />
                  <div className="mt-3 text-lg font-bold tabular-nums">Smart</div>
                  <div className="mt-1 text-[10px] text-emerald-100/60">Collections</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.055] p-4 backdrop-blur-sm">
                  <Users className="h-5 w-5 text-sky-300" />
                  <div className="mt-3 text-lg font-bold tabular-nums">Member</div>
                  <div className="mt-1 text-[10px] text-emerald-100/60">Self-service portal</div>
                </div>
              </div>
            </div>

            <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-xs text-emerald-100/60">
              <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-300" /> Secure role-based access</span>
              <span>Built for Indian chit funds</span>
            </div>
          </div>

          {/* Login panel */}
          <div className="flex min-h-[620px] flex-col justify-center bg-white px-6 py-10 sm:px-10 lg:min-h-[680px] xl:px-14">
            <div className="login-content-enter mx-auto w-full max-w-[420px]">
              <div className="mb-8 lg:hidden">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-950 text-amber-300"><Landmark className="h-5 w-5" /></div>
                  <div><div className="font-display text-lg font-bold text-slate-900">ChitFlow <span className="text-emerald-700">Pro</span></div><div className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">Chit fund suite</div></div>
                </div>
              </div>

              <div>
                {onBack && (
                  <button
                    type="button"
                    onClick={onBack}
                    className="mb-4 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-emerald-700 transition"
                  >
                    ← Back to Home
                  </button>
                )}
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Welcome back</p>
                <h2 className="font-display mt-2 text-[32px] font-bold tracking-tight text-slate-950">Sign in to your account</h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">Continue to your dashboard and member services.</p>
              </div>

              {error && (
                <div role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                  {error}
                </div>
              )}
              {forgotMessage && (
                <div role="alert" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
                  {forgotMessage}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-7 space-y-5" autoComplete="on">
                <div>
                  <label htmlFor="email" className="mb-2 block text-xs font-bold text-slate-700">Email or mobile number</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input id="email" name="email" type="text" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com or +91 98765 43210" className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3.5 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-600/10" />
                  </div>
                </div>

                <div>
                  <label htmlFor="password" className="mb-2 block text-xs font-bold text-slate-700">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input id="password" name="password" type={showPassword ? 'text' : 'password'} required minLength={8} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3.5 pl-11 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:ring-4 focus:ring-emerald-600/10" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-600">
                    <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600" />
                    Keep me signed in
                  </label>
                  <button type="button" onClick={() => void handleForgotPassword()} className="text-xs font-bold text-emerald-700 hover:text-emerald-900">Forgot password?</button>
                </div>

                <button type="submit" disabled={loading} className="group flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 py-3.5 text-sm font-bold text-white shadow-[0_12px_28px_rgba(6,95,70,.20)] transition hover:bg-emerald-900 hover:shadow-[0_16px_32px_rgba(6,95,70,.28)] disabled:cursor-not-allowed disabled:opacity-60">
                  {loading ? (
                    <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> Signing in...</>
                  ) : (
                    <>Sign in securely <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></>
                  )}
                </button>
              </form>

              <div className="mt-8 border-t border-slate-100 pt-6">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Quick demo access</p>
                  <p className="text-[10px] text-slate-400">Select a role</p>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {DEMO_ACCOUNTS.map((account) => {
                    const selected = email === account.email;
                    return (
                      <button key={account.email} type="button" onClick={() => selectDemoAccount(account)} className={`group rounded-xl border p-3 text-left transition ${selected ? 'border-emerald-600 bg-emerald-50/70 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'}`}>
                        <span className={`mb-2 block h-1.5 w-8 rounded-full bg-gradient-to-r ${account.accent}`} />
                        <span className="block text-xs font-bold text-slate-800">{account.label}</span>
                        <span className="mt-1 block text-[10px] text-slate-500">{account.sub}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="mt-6 flex items-center justify-center gap-2 text-[11px] text-slate-400"><ShieldCheck className="h-3.5 w-3.5" /> Protected by encrypted authentication</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
