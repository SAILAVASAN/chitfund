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
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-base font-bold text-white">
                ChitFlow <span className="text-emerald-400">Member Portal</span>
              </div>
              <div className="text-[11px] text-slate-400">{user.name}</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {data && (
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Score: {data.member.reliability_score}/100
              </span>
            )}
            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {toast && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-300">
            {toast}
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-300">
            {error}
          </div>
        )}

        {loading || !data ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 rounded-2xl bg-slate-900 border border-slate-800" />
            ))}
          </div>
        ) : (
          <>
            {/* Member Summary KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-emerald-500/25 bg-slate-900/80 p-5">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                  <span>Total Contributed</span>
                  <Wallet className="h-4 w-4 text-emerald-400" />
                </div>
                <div className="font-display text-2xl font-bold text-white tabular-nums">
                  {formatINR(data.summary.total_paid)}
                </div>
              </div>
              <div className="rounded-2xl border border-cyan-500/25 bg-slate-900/80 p-5">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                  <span>Dividend Savings</span>
                  <TrendingUp className="h-4 w-4 text-cyan-400" />
                </div>
                <div className="font-display text-2xl font-bold text-cyan-300 tabular-nums">
                  {formatINR(data.summary.total_dividend_saved)}
                </div>
              </div>
              <div className="rounded-2xl border border-amber-500/25 bg-slate-900/80 p-5">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                  <span>Pending Dues</span>
                  <IndianRupee className="h-4 w-4 text-amber-400" />
                </div>
                <div className="font-display text-2xl font-bold text-amber-300 tabular-nums">
                  {formatINR(data.summary.pending_dues)}
                </div>
              </div>
              <div className="rounded-2xl border border-violet-500/25 bg-slate-900/80 p-5">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                  <span>My Chit Groups</span>
                  <Layers className="h-4 w-4 text-violet-400" />
                </div>
                <div className="font-display text-2xl font-bold text-white tabular-nums">
                  {data.summary.enrolled_groups}
                </div>
              </div>
            </div>

            {/* Quick-Action Due Banner */}
            {data.installments.find((i) => i.status !== 'PAID') && (
              <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/15 via-slate-900 to-emerald-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs sm:text-sm text-amber-100">
                  <span className="font-bold text-amber-300">Action Needed:</span> You have{' '}
                  <span className="font-bold text-white tabular-nums">{formatINR(data.summary.pending_dues)}</span>{' '}
                  in pending dues. Pay in one tap to keep your reliability score high.
                </div>
                <button
                  onClick={() => {
                    const nextDue = data.installments.find((i) => i.status !== 'PAID');
                    if (nextDue) handlePayNow(nextDue);
                  }}
                  className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition"
                >
                  Pay Next Due Now
                </button>
              </div>
            )}

            {/* Live Auctions Self-Bidding */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Gavel className="h-4 w-4 text-emerald-400" />
                <h2 className="font-display text-base font-bold text-white">
                  Live Auctions Open for Bidding
                </h2>
              </div>

              {data.open_auctions.length === 0 ? (
                <div className="text-xs text-slate-400">No open auctions in your enrolled groups right now.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {data.open_auctions.map((auc) => {
                    const bidVal = bidAmounts[auc.id] ?? 0;
                    const estPayout = auc.chit_value - bidVal;
                    return (
                      <div
                        key={auc.id}
                        className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-semibold text-sm text-white">{auc.group_name}</div>
                            <div className="text-[11px] text-slate-400">
                              Cycle {auc.cycle_number} • Ticket #{auc.ticket_number} • Pot {formatCompactINR(auc.chit_value)}
                            </div>
                          </div>
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                            Top Discount: {formatINR(auc.bid_discount)}
                          </span>
                        </div>

                        {auc.has_won === 1 ? (
                          <div className="rounded-lg bg-slate-900 px-3 py-2 text-xs text-slate-400">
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
                                    className="w-full accent-emerald-400 cursor-pointer"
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
                                        className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:border-emerald-500/40 hover:text-emerald-300"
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
                                className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white tabular-nums"
                              />
                              <button
                                type="submit"
                                disabled={submittingId === auc.id}
                                className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                              >
                                {submittingId === auc.id ? 'Bidding...' : 'Place Bid'}
                              </button>
                            </div>
                            <div className="text-[11px] text-slate-400 tabular-nums">
                              If you win at {formatINR(bidVal)} discount, your payout will be{' '}
                              <span className="text-emerald-300 font-semibold">{formatINR(estPayout)}</span>.
                            </div>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* My Enrolled Chit Groups */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-violet-400" />
                <h2 className="font-display text-base font-bold text-white">My Chit Groups</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.groups.map((g) => {
                  const pct = Math.min(100, Math.round((g.current_cycle / g.duration_months) * 100));
                  return (
                    <div
                      key={g.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-sm font-semibold text-white">{g.name}</div>
                          <div className="text-[11px] text-slate-400">
                            Ticket #{g.ticket_number} • Pot {formatCompactINR(g.chit_value)}
                          </div>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            g.has_won
                              ? 'bg-cyan-500/15 text-cyan-300'
                              : 'bg-emerald-500/15 text-emerald-300'
                          }`}
                        >
                          {g.has_won ? `Won Cycle ${g.won_cycle}` : 'Eligible to Bid'}
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
                          <span>Cycle {g.current_cycle} of {g.duration_months}</span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Installments & Receipts */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/75 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-white">
                  My Installments & PDF Receipts
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase text-slate-400">
                      <th className="px-5 py-3 font-semibold">Group & Cycle</th>
                      <th className="px-5 py-3 font-semibold text-right">Dividend Saved</th>
                      <th className="px-5 py-3 font-semibold text-right">Net Payable</th>
                      <th className="px-5 py-3 font-semibold">Due Date</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 tabular-nums">
                    {data.installments.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-800/30">
                        <td className="px-5 py-3.5">
                          <div className="font-medium text-white">{item.group_name}</div>
                          <div className="text-xs text-slate-400">Cycle {item.cycle_number}</div>
                        </td>
                        <td className="px-5 py-3.5 text-right text-emerald-400">
                          -{formatINR(item.dividend_deduction)}
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-white">
                          {formatINR(item.net_payable)}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-300">{item.due_date}</td>
                        <td className="px-5 py-3.5">
                          {item.status === 'PAID' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" /> PAID
                            </span>
                          ) : (
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${item.status === 'OVERDUE'
                                ? 'bg-rose-500/15 text-rose-300'
                                : 'bg-amber-500/15 text-amber-300'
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
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-slate-800"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              PDF Receipt
                            </button>
                          ) : (
                            <button
                              onClick={() => handlePayNow(item)}
                              disabled={submittingId === item.id}
                              className="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">Complete UPI Payment</h3>
              <button onClick={() => setActivePayLink(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-xs text-emerald-200 space-y-1.5">
              <div className="font-bold text-sm text-white">
                {activePayLink.item.group_name} • Cycle {activePayLink.item.cycle_number}
              </div>
              <div>Amount Due: <span className="font-bold text-emerald-300">{formatINR(activePayLink.link.amount)}</span></div>
              <div className="font-mono text-[11px] text-cyan-300 break-all">{activePayLink.link.upi_uri}</div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setActivePayLink(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                onClick={handleSimulatePaid}
                disabled={submittingId === activePayLink.item.id}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:opacity-95"
              >
                <Zap className="h-3.5 w-3.5" />
                Pay & Auto-Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

