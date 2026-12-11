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
  const [inviteResult, setInviteResult] = useState<{
    member_name: string;
    phone: string;
    setup_url: string;
    expires_in_minutes: number;
    email_status: 'SENT' | 'DELIVERED' | 'BOUNCED' | 'SANDBOX' | 'FAILED';
    message: string;
  } | null>(null);
  const [invitingId, setInvitingId] = useState<number | null>(null);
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

  async function handleInvite(id: number) {
    setInvitingId(id);
    setError('');
    try {
      const result = await api.inviteMember(id);
      setInviteResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create member invite');
    } finally {
      setInvitingId(null);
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
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">Member management</p>
          <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-slate-950">Member directory &amp; KYC</h2>
          <p className="mt-1 text-xs text-slate-500">Review credit reliability, PAN/KYC verification, and outstanding exposure.</p>
        </div>
        <button
          onClick={() => {
            setError('');
            setShowAdd(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_18px_rgba(6,95,70,.14)] hover:bg-emerald-900 transition"
        >
          <Plus className="h-4 w-4" />
          Add Member
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <th className="px-5 py-3.5 font-semibold">Member</th>
                <th className="px-5 py-3.5 font-semibold">Contact</th>
                <th className="px-5 py-3.5 font-semibold">PAN / Location</th>
                <th className="px-5 py-3.5 font-semibold">Reliability Score</th>
                <th className="px-5 py-3.5 font-semibold text-right">Pending Dues</th>
                <th className="px-5 py-3.5 font-semibold">KYC Status</th>
                <th className="px-5 py-3.5 font-semibold text-right">Invite</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {members.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/80 transition">
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-slate-900">{m.full_name}</div>
                    <div className="text-xs text-slate-500">{m.active_groups} active group(s)</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="text-slate-700">{m.phone}</div>
                    <div className="text-xs text-slate-500">{m.email}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="text-slate-700 font-mono text-xs">{m.pan_number ?? '—'}</div>
                    <div className="text-xs text-slate-500">{m.address ?? '—'}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-24 h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            m.reliability_score >= 90
                              ? 'bg-emerald-500'
                              : m.reliability_score >= 80
                              ? 'bg-indigo-500'
                              : 'bg-amber-500'
                          }`}
                          style={{ width: `${m.reliability_score}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-slate-800">{m.reliability_score}/100</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right font-semibold text-slate-800">
                    {m.pending_dues > 0 ? formatINR(m.pending_dues) : '₹0'}
                  </td>
                  <td className="px-5 py-3.5">
                    {m.kyc_status === 'VERIFIED' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" /> VERIFIED
                      </span>
                    ) : (
                      <button
                        onClick={() => handleVerifyKyc(m.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-100"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Verify KYC
                      </button>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      {m.last_invite_status && (
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                            m.last_invite_status === 'DELIVERED' || m.last_invite_status === 'SENT'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : m.last_invite_status === 'FAILED' || m.last_invite_status === 'BOUNCED'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {m.last_invite_status}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleInvite(m.id)}
                        disabled={invitingId === m.id || m.kyc_status === 'REJECTED'}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                      >
                        {invitingId === m.id ? 'Sending...' : m.last_invite_status ? 'Resend' : 'Invite'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {inviteResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">Secure invitation</p>
                <h3 className="mt-1 font-display text-lg font-bold text-slate-950">Invite generated</h3>
              </div>
              <button type="button" onClick={() => setInviteResult(null)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className={`mt-4 rounded-xl border px-3 py-2 text-xs font-bold ${inviteResult.email_status === 'SENT' || inviteResult.email_status === 'DELIVERED' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : inviteResult.email_status === 'FAILED' || inviteResult.email_status === 'BOUNCED' ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-amber-200 bg-amber-50 text-amber-700'}`}>
              {inviteResult.email_status === 'SENT' || inviteResult.email_status === 'DELIVERED' ? 'Invite email delivered' : inviteResult.email_status === 'FAILED' || inviteResult.email_status === 'BOUNCED' ? 'Email delivery failed — use the setup link manually' : 'SMTP not configured — use the setup link manually'}
            </div>

            <p className="mt-4 text-xs leading-5 text-slate-600">
              Send this one-time setup link to <strong className="text-slate-900">{inviteResult.member_name}</strong>. It expires in {inviteResult.expires_in_minutes} minutes.
            </p>

            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <p className="break-all font-mono text-[11px] text-emerald-800">{inviteResult.setup_url}</p>
              <button
                type="button"
                onClick={() => void navigator.clipboard?.writeText(inviteResult.setup_url)}
                className="mt-3 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
              >
                Copy setup link
              </button>
            </div>
          </div>
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold text-slate-900">Register New Member</h3>
              <button onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </div>
            )}
            <form onSubmit={handleCreate} className="space-y-3.5">
              <input
                required
                placeholder="Full Name"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900"
              />
              <input
                required
                placeholder="Phone (+91 ...)"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900"
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="PAN Number"
                  value={form.pan_number}
                  onChange={(e) => setForm({ ...form, pan_number: e.target.value.toUpperCase() })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900"
                />
                <select
                  value={form.kyc_status}
                  onChange={(e) => setForm({ ...form, kyc_status: e.target.value })}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                >
                  <option value="VERIFIED">KYC Verified</option>
                  <option value="PENDING">KYC Pending</option>
                </select>
              </div>
              <input
                placeholder="City / Address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900"
              />
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white hover:opacity-95"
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
