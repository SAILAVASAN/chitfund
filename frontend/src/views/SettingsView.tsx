import { ArrowRight, KeyRound, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import type { AuthUser, UserRole } from '../types/chitfund';
import type { NavTab } from '../components/Layout';

interface SettingsViewProps {
  userRole: UserRole;
  onNavigate: (tab: NavTab) => void;
}

export function SettingsView({ userRole, onNavigate }: SettingsViewProps) {
  const [accounts, setAccounts] = useState<Array<AuthUser & { created_at?: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'STAFF' as 'ADMIN' | 'STAFF',
  });

  const loadAccounts = useCallback(async () => {
    if (userRole !== 'ADMIN') {
      setLoading(false);
      return;
    }
    try {
      const data = await api.getAccounts();
      setAccounts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load accounts');
    } finally {
      setLoading(false);
    }
  }, [userRole]);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  async function handleCreateAccount(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await api.createAccount(form);
      setSuccess(`Created ${form.role === 'STAFF' ? 'Collection Agent' : 'Administrator'} login for ${form.email}`);
      setForm({ name: '', email: '', password: '', role: 'STAFF' });
      await loadAccounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create login account');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">Settings &amp; Team Access</h2>
        <p className="text-xs text-slate-500">
          Create Collection Agent or Administrator logins and manage how Members receive portal access.
        </p>
      </div>

      {/* Clear 3-Role Guide */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="text-xs font-bold text-indigo-700 mb-1">1. Administrator (Foreman)</div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Full control: creates chit groups, settles auctions, verifies surety, disburses payouts, and creates staff logins below.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="text-xs font-bold text-cyan-700 mb-1">2. Collection Agent (STAFF)</div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Created right here in Settings. Can verify KYC, collect dues, send UPI links, and invite members.
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold text-emerald-700 mb-1">3. Chit Member (MEMBER)</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Add them in <strong>Members &amp; KYC</strong> and click <strong>Invite</strong>. They set their own password via <code className="bg-white px-1 rounded">/setup/&lt;token&gt;</code>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('members')}
            className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800"
          >
            Go to Members &amp; KYC <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {userRole !== 'ADMIN' ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
          Only Administrators can create or view team login accounts.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Create Collection Agent / Admin Form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2 mb-4">
              <UserPlus className="h-4 w-4 text-indigo-600" />
              <h3 className="font-display text-base font-bold text-slate-900">Create Team Login</h3>
            </div>

            {error && (
              <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </div>
            )}
            {success && (
              <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                {success}
              </div>
            )}

            <form onSubmit={handleCreateAccount} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  required
                  placeholder="e.g. Suresh Kumar"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Login Email</label>
                <input
                  required
                  type="email"
                  placeholder="suresh@chitflow.in"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password (min 8 chars)</label>
                <input
                  required
                  type="password"
                  minLength={8}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as 'ADMIN' | 'STAFF' })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900"
                >
                  <option value="STAFF">Collection Agent (STAFF)</option>
                  <option value="ADMIN">Administrator / Foreman (ADMIN)</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 py-2.5 text-sm font-bold text-white hover:opacity-95 disabled:opacity-50"
              >
                {submitting ? 'Creating...' : 'Create Login Account'}
              </button>
            </form>
          </div>

          {/* All Login Accounts Table */}
          <div className="xl:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-indigo-600" />
                <h3 className="font-display text-base font-bold text-slate-900">Active Login Accounts</h3>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-0.5">
                <ShieldCheck className="h-3 w-3" /> JWT + Lockout Enabled
              </span>
            </div>

            {loading ? (
              <div className="p-6 text-xs text-slate-500">Loading accounts...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                      <th className="px-5 py-3 font-semibold">Name</th>
                      <th className="px-5 py-3 font-semibold">Login Email</th>
                      <th className="px-5 py-3 font-semibold">Role</th>
                      <th className="px-5 py-3 font-semibold">Portal Type</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {accounts.map((acc) => (
                      <tr key={acc.id} className="hover:bg-slate-50/80">
                        <td className="px-5 py-3 font-medium text-slate-900">{acc.name}</td>
                        <td className="px-5 py-3 font-mono text-xs text-slate-600">{acc.email}</td>
                        <td className="px-5 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              acc.role === 'ADMIN'
                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                : acc.role === 'STAFF'
                                ? 'bg-cyan-50 text-cyan-700 border border-cyan-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {acc.role}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-500 flex items-center gap-1">
                          <KeyRound className="h-3.5 w-3.5 text-slate-400" />
                          {acc.role === 'MEMBER' ? 'Member Self-Service' : 'Operations Dashboard'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
