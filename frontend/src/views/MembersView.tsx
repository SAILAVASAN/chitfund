import { CheckCircle2, Plus, ShieldCheck, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, formatINR } from '../lib/api';
import type { Member } from '../types/chitfund';

interface MembersViewProps {
  members: Member[];
  onRefresh: () => Promise<void>;
}

export function MembersView({ members, onRefresh }: MembersViewProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    pan_number: '',
    address: '',
    kyc_status: 'VERIFIED',
  });

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.createMember(form);
      setShowAdd(false);
      setForm({ full_name: '', phone: '', email: '', pan_number: '', address: '', kyc_status: 'VERIFIED' });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add member');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyKyc(id: number) {
    await api.updateMemberKyc(id, 'VERIFIED');
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Member Directory & KYC</h2>
          <p className="text-xs text-slate-400">
            Automated credit reliability scoring, PAN/KYC verification, and pending exposure.
          </p>
        </div>
        <button
          onClick={() => {
            setError('');
            setShowAdd(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
        >
          <Plus className="h-4 w-4" />
          Add Member
        </button>
      </div>

      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/75 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase text-slate-400">
                <th className="px-5 py-3.5 font-semibold">Member</th>
                <th className="px-5 py-3.5 font-semibold">Contact</th>
                <th className="px-5 py-3.5 font-semibold">PAN / Location</th>
                <th className="px-5 py-3.5 font-semibold">Reliability Score</th>
                <th className="px-5 py-3.5 font-semibold text-right">Pending Dues</th>
                <th className="px-5 py-3.5 font-semibold">KYC Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 tabular-nums">
              {members.map((m) => (
                <tr key={m.id} className="hover:bg-slate-800/30 transition">
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-white">{m.full_name}</div>
                    <div className="text-xs text-slate-400">{m.active_groups} active group(s)</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="text-slate-200">{m.phone}</div>
                    <div className="text-xs text-slate-400">{m.email}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="text-slate-200 font-mono text-xs">{m.pan_number ?? '—'}</div>
                    <div className="text-xs text-slate-400">{m.address ?? '—'}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-24 h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            m.reliability_score >= 90
                              ? 'bg-emerald-400'
                              : m.reliability_score >= 80
                              ? 'bg-cyan-400'
                              : 'bg-amber-400'
                          }`}
                          style={{ width: `${m.reliability_score}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-white">{m.reliability_score}/100</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right font-semibold text-slate-200">
                    {m.pending_dues > 0 ? formatINR(m.pending_dues) : '₹0'}
                  </td>
                  <td className="px-5 py-3.5">
                    {m.kyc_status === 'VERIFIED' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" /> VERIFIED
                      </span>
                    ) : (
                      <button
                        onClick={() => handleVerifyKyc(m.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-500/25"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Verify KYC
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold text-white">Register New Member</h3>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            {error && (
              <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}
            <form onSubmit={handleCreate} className="space-y-3.5">
              <input
                required
                placeholder="Full Name"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <input
                required
                placeholder="Phone (+91 ...)"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="PAN Number"
                  value={form.pan_number}
                  onChange={(e) => setForm({ ...form, pan_number: e.target.value.toUpperCase() })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
                <select
                  value={form.kyc_status}
                  onChange={(e) => setForm({ ...form, kyc_status: e.target.value })}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                >
                  <option value="VERIFIED">KYC Verified</option>
                  <option value="PENDING">KYC Pending</option>
                </select>
              </div>
              <input
                placeholder="City / Address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  {submitting ? 'Saving...' : 'Save Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
