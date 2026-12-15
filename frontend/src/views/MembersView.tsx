import { CheckCircle2, Download, MessageSquare, Plus, Search, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { api, formatINR } from '../lib/api';
import { downloadCSV } from '../lib/export';
import type { Enquiry, Member } from '../types/chitfund';

interface MembersViewProps {
  members: Member[];
  onRefresh: () => Promise<void>;
}

function ReliabilityGauge({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, score));
  const color = clamped >= 90 ? '#10b981' : clamped >= 80 ? '#4f46e5' : '#f59e0b';
  const label = clamped >= 95 ? 'Optimal' : clamped >= 85 ? 'High' : 'Fair';
  const radius = 20;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div className="flex flex-col items-center w-20">
      <svg width="52" height="30" viewBox="0 0 52 30" className="overflow-visible">
        <path
          d="M 6 26 A 20 20 0 0 1 46 26"
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M 6 26 A 20 20 0 0 1 46 26"
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <div className="-mt-3 text-[11px] font-bold text-slate-900 tabular-nums">
        {clamped}
        <span className="text-[9px] font-medium text-slate-400">/100</span>
      </div>
      <div className="text-[10px] font-semibold" style={{ color }}>
        {label}
      </div>
    </div>
  );
}

export function MembersView({ members, onRefresh }: MembersViewProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'ALL' | 'VERIFIED' | 'PENDING' | 'INVITED'>('ALL');
  const [search, setSearch] = useState('');
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);

  useEffect(() => {
    void api.getEnquiries().then(setEnquiries).catch(() => {});
  }, []);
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

  const totalMembers = members.length;
  const verifiedCount = members.filter((m) => m.kyc_status === 'VERIFIED').length;
  const pendingCount = members.filter((m) => m.kyc_status !== 'VERIFIED').length;
  const avgScore =
    totalMembers > 0
      ? (members.reduce((sum, m) => sum + m.reliability_score, 0) / totalMembers).toFixed(1)
      : '0.0';
  const verifiedPct = totalMembers > 0 ? Math.round((verifiedCount / totalMembers) * 100) : 0;

  const filtered = members.filter((m) => {
    if (tab === 'VERIFIED' && m.kyc_status !== 'VERIFIED') return false;
    if (tab === 'PENDING' && m.kyc_status === 'VERIFIED') return false;
    if (tab === 'INVITED' && !m.last_invite_status) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      m.full_name.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q) ||
      m.phone.toLowerCase().includes(q) ||
      (m.pan_number ?? '').toLowerCase().includes(q)
    );
  });

  function handleExportCSV() {
    downloadCSV(
      'chitflow-members.csv',
      ['Name', 'Phone', 'Email', 'PAN', 'KYC Status', 'Reliability Score', 'Active Groups', 'Pending Dues', 'Invite Status'],
      filtered.map((m) => [
        m.full_name,
        m.phone,
        m.email,
        m.pan_number ?? '',
        m.kyc_status,
        m.reliability_score,
        m.active_groups,
        m.pending_dues,
        m.last_invite_status ?? 'NOT_INVITED',
      ]),
    );
  }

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

  async function handleInvite(id: number) {
    setInvitingId(id);
    setError('');
    try {
      const result = await api.inviteMember(id);
      setInviteResult(result);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create invite');
    } finally {
      setInvitingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Members Management</h2>
          <p className="text-xs text-slate-500">
            KYC compliance, credit reliability scores, and secure member portal invitations.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            onClick={() => {
              setError('');
              setShowAdd(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 transition shadow-md shadow-indigo-600/20"
          >
            <Plus className="h-4 w-4" />
            Add Member
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="text-xs font-medium text-slate-500">Total Members</div>
          <div className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">{totalMembers}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="text-xs font-medium text-slate-500">Pending KYC Action</div>
          <div className="mt-1 font-display text-2xl font-bold text-amber-600 tabular-nums">{pendingCount}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="text-xs font-medium text-slate-500">KYC Verified</div>
          <div className="mt-1 font-display text-2xl font-bold text-emerald-600 tabular-nums">
            {verifiedCount} <span className="text-sm font-semibold text-slate-500">({verifiedPct}%)</span>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="text-xs font-medium text-slate-500">Reliability Avg</div>
          <div className="mt-1 font-display text-2xl font-bold text-indigo-600 tabular-nums">{avgScore}</div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Filter Tabs + Search */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-1.5">
            {([
              { id: 'ALL', label: 'All' },
              { id: 'VERIFIED', label: 'KYC Verified' },
              { id: 'PENDING', label: 'Pending Action' },
              { id: 'INVITED', label: 'Invited' },
            ] as const).map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  tab === item.id
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone..."
              className="rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-hidden"
            />
          </div>
        </div>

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
                <th className="px-5 py-3.5 font-semibold">Invite Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {filtered.map((m) => (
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
                    <ReliabilityGauge score={m.reliability_score} />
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
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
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

      {/* Website Enquiries */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-emerald-700" />
            <h3 className="font-display text-base font-bold text-slate-900">Website Enquiries</h3>
          </div>
          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
            {enquiries.filter((e) => e.status === 'NEW').length} New
          </span>
        </div>
        {enquiries.length === 0 ? (
          <div className="p-6 text-xs text-slate-500">No enquiries submitted from the homepage yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <th className="px-5 py-3 font-semibold">Lead</th>
                  <th className="px-5 py-3 font-semibold">Interested Pool</th>
                  <th className="px-5 py-3 font-semibold">Message</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enquiries.map((eq) => (
                  <tr key={eq.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3">
                      <div className="font-semibold text-slate-900">{eq.full_name}</div>
                      <div className="text-xs text-slate-500">{eq.phone}{eq.email ? ` • ${eq.email}` : ''}</div>
                    </td>
                    <td className="px-5 py-3 font-semibold text-emerald-700">{eq.preferred_chit_value}</td>
                    <td className="px-5 py-3 text-xs text-slate-600 max-w-xs truncate">{eq.message ?? '—'}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          eq.status === 'CONVERTED'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : eq.status === 'CONTACTED'
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {eq.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        {eq.status === 'NEW' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const updated = await api.updateEnquiryStatus(eq.id, 'CONTACTED');
                              setEnquiries((prev) => prev.map((x) => (x.id === eq.id ? updated : x)));
                            }}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            Mark Contacted
                          </button>
                        )}
                        {eq.status !== 'CONVERTED' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const updated = await api.updateEnquiryStatus(eq.id, 'CONVERTED');
                              setEnquiries((prev) => prev.map((x) => (x.id === eq.id ? updated : x)));
                            }}
                            className="rounded-lg bg-emerald-800 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-900"
                          >
                            Converted
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {inviteResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-700">Secure invitation</p>
                <h3 className="mt-1 font-display text-lg font-bold text-slate-950">Invite generated</h3>
              </div>
              <button type="button" onClick={() => setInviteResult(null)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div
              className={`mt-4 rounded-xl border px-3 py-2 text-xs font-bold ${
                inviteResult.email_status === 'SENT' || inviteResult.email_status === 'DELIVERED'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : inviteResult.email_status === 'FAILED' || inviteResult.email_status === 'BOUNCED'
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-amber-200 bg-amber-50 text-amber-700'
              }`}
            >
              {inviteResult.email_status === 'SENT' || inviteResult.email_status === 'DELIVERED'
                ? 'Invite email delivered'
                : inviteResult.email_status === 'FAILED' || inviteResult.email_status === 'BOUNCED'
                ? 'Email delivery failed — use the setup link manually'
                : 'SMTP not configured — use the setup link manually'}
            </div>

            <p className="mt-4 text-xs leading-5 text-slate-600">
              Send this one-time setup link to <strong className="text-slate-900">{inviteResult.member_name}</strong>. It expires in {inviteResult.expires_in_minutes} minutes.
            </p>

            <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50 p-3">
              <p className="break-all font-mono text-[11px] text-indigo-800">{inviteResult.setup_url}</p>
              <button
                type="button"
                onClick={() => void navigator.clipboard?.writeText(inviteResult.setup_url)}
                className="mt-3 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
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
