import { AlertTriangle, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';

interface MemberSetupViewProps {
  token: string;
  onComplete: () => void;
}

export function MemberSetupView({ token, onComplete }: MemberSetupViewProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [validating, setValidating] = useState(true);
  const [tokenError, setTokenError] = useState('');
  const [memberInfo, setMemberInfo] = useState<{ member_name: string; email: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    async function validateToken() {
      setValidating(true);
      setTokenError('');
      try {
        const res = await fetch(`/api/auth/member/setup/validate?token=${encodeURIComponent(token)}`);
        const body = await res.json();
        if (!res.ok || !body.success) {
          throw new Error(body?.error?.message ?? 'Invitation link is invalid or expired.');
        }
        if (active) {
          setMemberInfo(body.data);
        }
      } catch (err) {
        if (active) {
          setTokenError(err instanceof Error ? err.message : 'Invitation link is invalid or expired.');
        }
      } finally {
        if (active) setValidating(false);
      }
    }
    void validateToken();
    return () => {
      active = false;
    };
  }, [token]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (loading || success || tokenError) return;
    setError('');
    if (
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9!@#$%^&*(),.?":{}|<>]/.test(password)
    ) {
      setError('Password must be 8+ characters with uppercase, lowercase, and a number or symbol.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/member/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password, confirm_password: confirmPassword }),
      });
      const body = await response.json();
      if (!response.ok || !body.success) {
        throw new Error(body?.error?.message ?? 'Unable to activate account');
      }
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to activate account');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[linear-gradient(145deg,#091512,#12382d)] px-4 py-8 text-slate-900">
      <div className="mx-auto flex min-h-[calc(100vh-64px)] max-w-md items-center">
        <section className="w-full rounded-[24px] border border-white/10 bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,.32)] sm:p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-950 text-amber-300">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">
            Secure account setup
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950">
            Activate your member account
          </h1>
          <p className="mt-2 text-xs leading-5 text-slate-500">
            {memberInfo
              ? `Welcome, ${memberInfo.member_name} (${memberInfo.email}). Create a private password to access your member portal.`
              : 'Create a private password to access dues, auctions, payments, receipts, and your reliability score.'}
          </p>

          {validating ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-5 text-center text-xs font-medium text-slate-500">
              Verifying your invitation link...
            </div>
          ) : tokenError ? (
            <div className="mt-6 space-y-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                {tokenError}
              </div>
              <button
                type="button"
                onClick={onComplete}
                className="w-full rounded-xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Back to sign in
              </button>
            </div>
          ) : success ? (
            <div className="mt-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-bold text-slate-900">Account activated</p>
              <p className="mt-1 text-xs text-slate-500">Your password has been saved and this setup link is now closed.</p>
              <button
                type="button"
                onClick={onComplete}
                className="mt-5 w-full rounded-xl bg-emerald-800 py-3 text-sm font-bold text-white hover:bg-emerald-900"
              >
                Continue to sign in
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="new-password" className="mb-2 block text-xs font-bold text-slate-700">
                  New password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="new-password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    minLength={8}
                    required
                    disabled={loading}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Use 8+ characters with uppercase, lowercase, and a number or symbol.
                </p>
              </div>
              <div>
                <label htmlFor="confirm-password" className="mb-2 block text-xs font-bold text-slate-700">
                  Confirm password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    minLength={8}
                    required
                    disabled={loading}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-emerald-800 py-3 text-sm font-bold text-white shadow-[0_10px_24px_rgba(6,95,70,.16)] hover:bg-emerald-900 disabled:opacity-50"
              >
                {loading ? 'Activating...' : 'Activate member account'}
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
