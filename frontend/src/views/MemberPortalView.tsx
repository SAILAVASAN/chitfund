import {
  CheckCircle2,
  Gavel,
  IndianRupee,
  Layers,
  LogOut,
  Printer,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, formatCompactINR, formatINR } from '../lib/api';
import { printPaymentReceipt } from '../lib/export';
import type { AuthUser, Installment, MemberPortalData, PaymentLink } from '../types/chitfund';
import { IntelligenceAssistant } from '../components/IntelligenceAssistant';

interface MemberPortalViewProps {
  user: AuthUser;
  onLogout: () => void;
}

export function MemberPortalView({ user, onLogout }: MemberPortalViewProps) {
  const [data, setData] = useState<MemberPortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [bidAmounts, setBidAmounts] = useState<Record<number, number>>({});
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [activePayLink, setActivePayLink] = useState<{ item: Installment; link: PaymentLink } | null>(null);

  const loadPortal = useCallback(async () => {
    try {
      setError('');
      const res = await api.getPortalOverview();
      setData(res);
      const defaults: Record<number, number> = {};
      for (const auc of res.open_auctions) {
        const minBid = Math.round((auc.chit_value * auc.min_bid_percent) / 100);
        defaults[auc.id] = Math.max(minBid, auc.bid_discount + 10000);
      }
      setBidAmounts(defaults);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load member portal');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  async function handleBid(e: FormEvent, auctionId: number) {
    e.preventDefault();
    setSubmittingId(auctionId);
    setError('');
    try {
      await api.placeMemberBid(auctionId, bidAmounts[auctionId] ?? 0);
      setToast('Your bid has been placed in the live auction!');
      setTimeout(() => setToast(''), 4000);
      await loadPortal();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place bid');
    } finally {
      setSubmittingId(null);
    }
  }

  async function handlePayNow(item: Installment) {
    setSubmittingId(item.id);
    setError('');
    try {
      const link = await api.createMemberPayLink(item.id);
      setActivePayLink({ item, link });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create UPI payment link');
    } finally {
      setSubmittingId(null);
    }
  }

  async function handleSimulatePaid() {
    if (!activePayLink) return;
    setSubmittingId(activePayLink.item.id);
    try {
      const res = await api.simulateMemberPayLink(activePayLink.link.link_code);
      setActivePayLink(null);
      setToast(`Payment confirmed! Receipt ${res.receipt_no} generated.`);
      setTimeout(() => setToast(''), 5000);
      await loadPortal();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment confirmation failed');
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-950 text-amber-300 shadow-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-base font-bold text-slate-900">
                ChitFlow <span className="text-emerald-700">Member Portal</span>
              </div>
              <div className="text-[11px] text-slate-500">{user.name}</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {data && (
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Score: {data.member.reliability_score}/100
              </span>
            )}
            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {toast && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
            {toast}
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {loading || !data ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 rounded-2xl bg-white border border-slate-200" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span>Total Contributed</span>
                  <Wallet className="h-4 w-4 text-indigo-600" />
                </div>
                <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                  {formatINR(data.summary.total_paid)}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span>Dividend Savings</span>
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                </div>
                <div className="font-display text-2xl font-bold text-emerald-600 tabular-nums">
                  {formatINR(data.summary.total_dividend_saved)}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span>Pending Dues</span>
                  <IndianRupee className="h-4 w-4 text-amber-600" />
                </div>
                <div className="font-display text-2xl font-bold text-amber-600 tabular-nums">
                  {formatINR(data.summary.pending_dues)}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                  <span>My Chit Groups</span>
                  <Layers className="h-4 w-4 text-violet-600" />
                </div>
                <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                  {data.summary.enrolled_groups}
                </div>
              </div>
            </div>

            {data.installments.find((i) => i.status !== 'PAID') && (
              <div className="rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 via-white to-emerald-50 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
                <div className="text-xs sm:text-sm text-slate-700">
                  <span className="font-bold text-amber-700">Action Needed:</span> You have{' '}
                  <span className="font-bold text-slate-900 tabular-nums">{formatINR(data.summary.pending_dues)}</span>{' '}
                  in pending dues. Pay in one tap to keep your reliability score high.
                </div>
                <button
                  onClick={() => {
                    const nextDue = data.installments.find((i) => i.status !== 'PAID');
                    if (nextDue) handlePayNow(nextDue);
                  }}
                  className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white shadow-[0_8px_18px_rgba(6,95,70,.14)] hover:bg-emerald-900 transition"
                >
                  Pay Next Due Now
                </button>
              </div>
            )}

            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-4 shadow-xs">
              <div className="flex items-center gap-2">
                <Gavel className="h-4 w-4 text-indigo-600" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Live Auctions Open for Bidding
                </h2>
              </div>

              {data.open_auctions.length === 0 ? (
                <div className="text-xs text-slate-500">No open auctions in your enrolled groups right now.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {data.open_auctions.map((auc) => {
                    const bidVal = bidAmounts[auc.id] ?? 0;
                    const estPayout = auc.chit_value - bidVal;
                    return (
                      <div
                        key={auc.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-semibold text-sm text-slate-900">{auc.group_name}</div>
                            <div className="text-[11px] text-slate-500">
                              Cycle {auc.cycle_number} • Ticket #{auc.ticket_number} • Pot {formatCompactINR(auc.chit_value)}
                            </div>
                          </div>
                          <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                            Top Discount: {formatINR(auc.bid_discount)}
                          </span>
                        </div>

                        {auc.has_won === 1 ? (
                          <div className="rounded-lg bg-white border border-slate-200 px-3 py-2 text-xs text-slate-500">
                            You have already won a previous cycle in this group.
                          </div>
                        ) : (
                          <form onSubmit={(e) => handleBid(e, auc.id)} className="space-y-2.5">
                            {(() => {
                              const minAllowed = Math.max(
                                Math.round((auc.chit_value * auc.min_bid_percent) / 100),
                                auc.bid_discount + 5000,
                              );
                              const maxAllowed = Math.round((auc.chit_value * auc.max_bid_percent) / 100);
                              return (
                                <>
                                  <input
                                    type="range"
                                    min={minAllowed}
                                    max={Math.max(minAllowed, maxAllowed)}
                                    step={5000}
                                    value={Math.min(maxAllowed, Math.max(minAllowed, bidVal))}
                                    onChange={(e) =>
                                      setBidAmounts({ ...bidAmounts, [auc.id]: Number(e.target.value) })
                                    }
                                    className="w-full accent-indigo-600 cursor-pointer"
                                  />
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {[5000, 10000, 25000].map((inc) => (
                                      <button
                                        key={inc}
                                        type="button"
                                        onClick={() =>
                                          setBidAmounts({
                                            ...bidAmounts,
                                            [auc.id]: Math.min(maxAllowed, Math.max(minAllowed, bidVal + inc)),
                                          })
                                        }
                                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-indigo-400 hover:text-indigo-700"
                                      >
                                        +₹{(inc / 1000).toFixed(0)}k
                                      </button>
                                    ))}
                                  </div>
                                </>
                              );
                            })()}
                            <div className="flex gap-2">
                              <input
                                type="number"
                                step={5000}
                                value={bidVal}
                                onChange={(e) =>
                                  setBidAmounts({ ...bidAmounts, [auc.id]: Number(e.target.value) })
                                }
                                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 tabular-nums"
                              />
                              <button
                                type="submit"
                                disabled={submittingId === auc.id}
                                className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white shadow-[0_8px_18px_rgba(6,95,70,.14)] hover:bg-emerald-900 transition"
                              >
                                {submittingId === auc.id ? 'Bidding...' : 'Place Bid'}
                              </button>
                            </div>
                            <div className="text-[11px] text-slate-600 tabular-nums">
                              If you win at {formatINR(bidVal)} discount, your payout will be{' '}
                              <span className="text-emerald-700 font-semibold">{formatINR(estPayout)}</span>.
                            </div>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-4 shadow-xs">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-violet-600" />
                <h2 className="font-display text-base font-bold text-slate-900">My Chit Groups</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.groups.map((g) => {
                  const pct = Math.min(100, Math.round((g.current_cycle / g.duration_months) * 100));
                  return (
                    <div
                      key={g.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-sm font-semibold text-slate-900">{g.name}</div>
                          <div className="text-[11px] text-slate-500">
                            Ticket #{g.ticket_number} • Pot {formatCompactINR(g.chit_value)}
                          </div>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            g.has_won
                              ? 'bg-indigo-100 text-indigo-700'
                              : 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                          }`}
                        >
                          {g.has_won ? `Won Cycle ${g.won_cycle}` : 'Eligible to Bid'}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-slate-500 tabular-nums">
                          <span>Cycle {g.current_cycle} of {g.duration_months}</span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-slate-900">
                  My Installments & PDF Receipts
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                      <th className="px-5 py-3 font-semibold">Group & Cycle</th>
                      <th className="px-5 py-3 font-semibold text-right">Dividend Saved</th>
                      <th className="px-5 py-3 font-semibold text-right">Net Payable</th>
                      <th className="px-5 py-3 font-semibold">Due Date</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {data.installments.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/80">
                        <td className="px-5 py-3.5">
                          <div className="font-medium text-slate-900">{item.group_name}</div>
                          <div className="text-xs text-slate-500">Cycle {item.cycle_number}</div>
                        </td>
                        <td className="px-5 py-3.5 text-right text-emerald-600 font-medium">
                          -{formatINR(item.dividend_deduction)}
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-slate-900">
                          {formatINR(item.net_payable)}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600">{item.due_date}</td>
                        <td className="px-5 py-3.5">
                          {item.status === 'PAID' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" /> PAID
                            </span>
                          ) : (
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                item.status === 'OVERDUE'
                                  ? 'bg-rose-50 border border-rose-200 text-rose-700'
                                  : 'bg-amber-50 border border-amber-200 text-amber-700'
                              }`}
                            >
                              {item.status}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {item.status === 'PAID' ? (
                            <button
                              onClick={() => printPaymentReceipt(item)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              PDF Receipt
                            </button>
                          ) : (
                            <button
                              onClick={() => handlePayNow(item)}
                              disabled={submittingId === item.id}
                              className="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-bold text-white shadow-[0_8px_18px_rgba(6,95,70,.14)] hover:bg-emerald-900 transition"
                            >
                              {submittingId === item.id ? 'Generating...' : 'Pay via UPI'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>

      {activePayLink && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">Complete UPI Payment</h3>
              <button onClick={() => setActivePayLink(null)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-xs text-slate-700 space-y-1.5">
              <div className="font-bold text-sm text-slate-900">
                {activePayLink.item.group_name} • Cycle {activePayLink.item.cycle_number}
              </div>
              <div>Amount Due: <span className="font-bold text-indigo-700">{formatINR(activePayLink.link.amount)}</span></div>
              <div className="font-mono text-[11px] text-slate-600 break-all">{activePayLink.link.upi_uri}</div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setActivePayLink(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs text-slate-600"
              >
                Cancel
              </button>
              <button
                onClick={handleSimulatePaid}
                disabled={submittingId === activePayLink.item.id}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-bold text-white hover:opacity-95"
              >
                <Zap className="h-3.5 w-3.5" />
                Pay & Auto-Confirm
              </button>
            </div>
          </div>
        </div>
      )}
      <IntelligenceAssistant mode="member" />
    </div>
  );
}
