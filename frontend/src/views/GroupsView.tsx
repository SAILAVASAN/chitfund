import { Plus, UserPlus, Users, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, formatCompactINR, formatINR } from '../lib/api';
import type { ChitGroup, Member } from '../types/chitfund';

interface GroupsViewProps {
  groups: ChitGroup[];
  members: Member[];
  onRefresh: () => Promise<void>;
}

export function GroupsView({ groups, members, onRefresh }: GroupsViewProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [enrollGroup, setEnrollGroup] = useState<ChitGroup | null>(null);
  const [selectedMemberId, setSelectedMemberId] = useState<number>(members[0]?.id ?? 0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    chit_value: 500000,
    total_members: 20,
    commission_rate: 5,
    auction_day: 10,
    grace_days: 5,
    late_fee_percent: 2,
    start_date: '2026-12-01',
  });

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.createGroup({
        ...form,
        chit_value: Number(form.chit_value),
        total_members: Number(form.total_members),
        commission_rate: Number(form.commission_rate),
        auction_day: Number(form.auction_day),
        grace_days: Number(form.grace_days),
        late_fee_percent: Number(form.late_fee_percent),
      });
      setShowCreate(false);
      setForm({ ...form, name: '' });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create group');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEnroll(e: FormEvent) {
    e.preventDefault();
    if (!enrollGroup || !selectedMemberId) return;
    setSubmitting(true);
    setError('');
    try {
      await api.enrollMember(enrollGroup.id, selectedMemberId);
      setEnrollGroup(null);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to enroll member');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">
            Portfolio management
          </p>
          <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-slate-950">
            Chit fund schemes
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Manage pool values, cycle progress, commission, and member enrolments.
          </p>
        </div>
        <button
          onClick={() => {
            setError('');
            setShowCreate(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 transition shadow-md shadow-indigo-600/20"
        >
          <Plus className="h-4 w-4" />
          New Chit Group
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {groups.map((g) => {
          const progress = Math.min(100, Math.round((g.current_cycle / g.duration_months) * 100));
          return (
            <div
              key={g.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 flex flex-col justify-between shadow-xs hover:shadow-md transition"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                      {g.code}
                    </span>
                    <h3 className="font-display text-lg font-bold text-slate-900">{g.name}</h3>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      g.status === 'ACTIVE'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {g.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 my-4 rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
                  <div>
                    <div className="text-[11px] text-slate-500">Chit Value</div>
                    <div className="font-display text-base font-bold text-indigo-600 tabular-nums">
                      {formatCompactINR(g.chit_value)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Monthly Installment</div>
                    <div className="font-display text-base font-bold text-slate-900 tabular-nums">
                      {formatINR(g.monthly_installment)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Commission / Fee</div>
                    <div className="text-xs font-semibold text-slate-700 tabular-nums">
                      {g.commission_rate}% • {g.late_fee_percent}% late
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Auction Day</div>
                    <div className="text-xs font-semibold text-slate-700 tabular-nums">
                      {g.auction_day}th monthly
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 mb-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      Cycle {g.current_cycle} of {g.duration_months}
                    </span>
                    <span className="font-semibold text-indigo-600 tabular-nums">{progress}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-500"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <div className="flex items-center gap-1.5 text-xs text-slate-600 tabular-nums">
                  <Users className="h-3.5 w-3.5 text-slate-400" />
                  {g.enrolled_members} / {g.total_members} slots filled
                </div>
                {g.status === 'ACTIVE' && g.enrolled_members < g.total_members && (
                  <button
                    onClick={() => {
                      setError('');
                      setSelectedMemberId(members[0]?.id ?? 0);
                      setEnrollGroup(g);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_18px_rgba(6,95,70,.14)] hover:bg-emerald-900 transition"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Enroll
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl my-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">Create Chit Group</h3>
                <p className="text-xs text-slate-500">
                  Configure chit pool parameters, foreman commission, auction terms, and installment schedule.
                </p>
              </div>
              <button onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </div>
            )}
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Group Name</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Emerald 15L Wealth"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Chit Value / Total Pool (₹)</label>
                  <input
                    type="number"
                    required
                    min={50000}
                    step={10000}
                    value={form.chit_value}
                    onChange={(e) => setForm({ ...form, chit_value: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Total Members / Months</label>
                  <input
                    type="number"
                    required
                    min={4}
                    max={100}
                    value={form.total_members}
                    onChange={(e) => setForm({ ...form, total_members: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-hidden"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Commission %</label>
                  <input
                    type="number"
                    step="0.5"
                    value={form.commission_rate}
                    onChange={(e) => setForm({ ...form, commission_rate: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Auction Day</label>
                  <input
                    type="number"
                    min={1}
                    max={28}
                    value={form.auction_day}
                    onChange={(e) => setForm({ ...form, auction_day: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Grace Days</label>
                  <input
                    type="number"
                    min={1}
                    max={15}
                    value={form.grace_days}
                    onChange={(e) => setForm({ ...form, grace_days: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Late Fee %</label>
                  <input
                    type="number"
                    step="0.5"
                    min={0.5}
                    max={10}
                    value={form.late_fee_percent}
                    onChange={(e) => setForm({ ...form, late_fee_percent: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={form.start_date}
                    onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              {/* Live Auto-Generated Monthly Installment Schedule Preview */}
              {(() => {
                const count = Math.max(1, form.total_members);
                const base = Math.round(form.chit_value / count);
                const foremanFeePerMember = Math.round((base * form.commission_rate) / 100);
                const start = new Date(form.start_date || '2026-12-01');
                const previewMonths = Math.min(5, count);
                const rows = Array.from({ length: previewMonths }, (_, idx) => {
                  const dt = new Date(start.getFullYear(), start.getMonth() + idx, Math.min(28, form.auction_day));
                  const estDiv = idx === 0 ? 0 : Math.round(base * (0.18 - idx * 0.015));
                  return {
                    month: idx + 1,
                    due: dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
                    base,
                    fee: foremanFeePerMember,
                    estDiv,
                    net: Math.max(0, base - estDiv),
                  };
                });
                return (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        Auto-Generated Monthly Installment Schedule
                      </span>
                      <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 tabular-nums">
                        Preview • {count} Months • {formatINR(base)}/mo base
                      </span>
                    </div>
                    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                      <table className="w-full text-left text-xs tabular-nums">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-500">
                            <th className="px-3 py-2 font-semibold">Month</th>
                            <th className="px-3 py-2 font-semibold">Due Date</th>
                            <th className="px-3 py-2 font-semibold text-right">Base Installment</th>
                            <th className="px-3 py-2 font-semibold text-right">Foreman Fee ({form.commission_rate}%)</th>
                            <th className="px-3 py-2 font-semibold text-right">Est. Dividend</th>
                            <th className="px-3 py-2 font-semibold text-right">Net Payable (Est.)</th>
                            <th className="px-3 py-2 font-semibold text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {rows.map((r) => (
                            <tr key={r.month}>
                              <td className="px-3 py-2 font-medium text-slate-800">Month {r.month}</td>
                              <td className="px-3 py-2 text-slate-600">{r.due}</td>
                              <td className="px-3 py-2 text-right text-slate-800">{formatINR(r.base)}</td>
                              <td className="px-3 py-2 text-right text-slate-600">{formatINR(r.fee)}</td>
                              <td className="px-3 py-2 text-right text-emerald-600">
                                {r.estDiv > 0 ? `-${formatINR(r.estDiv)}` : '₹0 (Initial)'}
                              </td>
                              <td className="px-3 py-2 text-right font-bold text-slate-900">{formatINR(r.net)}</td>
                              <td className="px-3 py-2 text-center">
                                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                  Generated
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Showing 1–{previewMonths} of {count} installments • Cycle 1 auction opens automatically.
                    </div>
                  </div>
                );
              })()}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Create Chit Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {enrollGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Enroll Member in {enrollGroup.name}
              </h3>
              <button onClick={() => setEnrollGroup(null)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </div>
            )}
            <form onSubmit={handleEnroll} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Select Member</label>
                <select
                  value={selectedMemberId}
                  onChange={(e) => setSelectedMemberId(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.full_name} ({m.kyc_status} • Score {m.reliability_score})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEnrollGroup(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white hover:opacity-95"
                >
                  {submitting ? 'Enrolling...' : 'Confirm Enrollment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
