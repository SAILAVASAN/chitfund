import { Award, CheckCircle2, Download, Gavel, ShieldCheck, Sparkles, TrendingDown, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { api, formatCompactINR, formatINR } from '../lib/api';
import { downloadCSV } from '../lib/export';
import type { Auction, UserRole } from '../types/chitfund';

interface AuctionsViewProps {
  auctions: Auction[];
  userRole: UserRole;
  onRefresh: () => Promise<void>;
}

export function AuctionsView({ auctions, userRole, onRefresh }: AuctionsViewProps) {
  const openAuctions = auctions.filter((a) => a.status === 'OPEN');
  const settledAuctions = auctions.filter((a) => a.status === 'SETTLED');

  const [selectedId, setSelectedId] = useState<number>(openAuctions[0]?.id ?? auctions[0]?.id ?? 0);
  const activeAuction = auctions.find((a) => a.id === selectedId) ?? openAuctions[0] ?? auctions[0];

  const [bidderId, setBidderId] = useState<number>(0);
  const [bidDiscount, setBidDiscount] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [suretyTarget, setSuretyTarget] = useState<Auction | null>(null);
  const [suretyName, setSuretyName] = useState('');
  const [suretyPhone, setSuretyPhone] = useState('');

  useEffect(() => {
    if (activeAuction && activeAuction.status === 'OPEN') {
      setBidderId(activeAuction.eligible_members[0]?.id ?? 0);
      const minBid = Math.round((activeAuction.chit_value * activeAuction.min_bid_percent) / 100);
      setBidDiscount(Math.max(minBid, activeAuction.bid_discount + 10000));
    }
  }, [activeAuction?.id, activeAuction?.bid_discount]);

  const previewCommission = activeAuction
    ? Math.round((activeAuction.chit_value * activeAuction.commission_rate) / 100)
    : 0;
  const previewDividendPool = Math.max(0, bidDiscount - previewCommission);
  const previewDividendPerMember = activeAuction
    ? Math.round(previewDividendPool / activeAuction.total_members)
    : 0;
  const previewWinnerPayout = activeAuction ? activeAuction.chit_value - bidDiscount : 0;

  async function handlePlaceBid(e: FormEvent) {
    e.preventDefault();
    if (!activeAuction) return;
    setSubmitting(true);
    setMessage(null);
    try {
      await api.placeBid(activeAuction.id, bidderId, bidDiscount);
      setMessage({ type: 'ok', text: `Bid of ${formatINR(bidDiscount)} discount recorded.` });
      await onRefresh();
    } catch (err) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Bid failed' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSettle() {
    if (!activeAuction) return;
    setSubmitting(true);
    setMessage(null);
    try {
      await api.settleAuction(activeAuction.id);
      setMessage({
        type: 'ok',
        text: 'Auction settled! Next cycle & dividend-adjusted installments were automatically generated.',
      });
      await onRefresh();
    } catch (err) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Settlement failed' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifySurety(e: FormEvent) {
    e.preventDefault();
    if (!suretyTarget) return;
    setSubmitting(true);
    setMessage(null);
    try {
      await api.verifySurety(suretyTarget.id, suretyName, suretyPhone);
      setSuretyTarget(null);
      setSuretyName('');
      setSuretyPhone('');
      setMessage({ type: 'ok', text: 'Guarantor/Surety verified. Payout is ready for disbursement.' });
      await onRefresh();
    } catch (err) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Surety verification failed' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDisburse(auctionId: number) {
    setSubmitting(true);
    setMessage(null);
    try {
      await api.disbursePayout(auctionId);
      setMessage({ type: 'ok', text: 'Winner payout disbursed and recorded.' });
      await onRefresh();
    } catch (err) {
      setMessage({ type: 'err', text: err instanceof Error ? err.message : 'Disbursement failed' });
    } finally {
      setSubmitting(false);
    }
  }

  function handleExportRegister() {
    downloadCSV(
      'chitflow-auction-register.csv',
      ['Group', 'Cycle', 'Winner', 'Bid Discount', 'Foreman Fee', 'Dividend/Member', 'Winner Payout', 'Payout Status', 'Surety'],
      settledAuctions.map((a) => [
        a.group_name,
        a.cycle_number,
        a.winner_name ?? 'Settled',
        a.bid_discount,
        a.foreman_commission,
        a.dividend_per_member,
        a.winner_payout,
        a.payout_status,
        a.surety_name ?? '',
      ]),
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left: Open Auctions Selector */}
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5 space-y-3">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-display text-base font-bold text-white">Active Bidding Rooms</h2>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
              {openAuctions.length} Open
            </span>
          </div>

          {openAuctions.map((auc) => {
            const isSelected = activeAuction?.id === auc.id;
            return (
              <button
                key={auc.id}
                onClick={() => {
                  setSelectedId(auc.id);
                  setMessage(null);
                }}
                className={`w-full text-left rounded-xl border p-4 transition ${
                  isSelected
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-sm text-white">{auc.group_name}</span>
                  <span className="text-[11px] font-bold text-emerald-300">Cycle {auc.cycle_number}</span>
                </div>
                <div className="text-xs text-slate-400 tabular-nums">
                  Pot: {formatCompactINR(auc.chit_value)} • Date: {auc.auction_date}
                </div>
                <div className="mt-2 text-xs font-medium text-cyan-300 tabular-nums">
                  Current Top Discount: {formatINR(auc.bid_discount)}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Live Auction Console */}
        <div className="xl:col-span-2 rounded-2xl border border-slate-800/80 bg-slate-900/75 p-6">
          {!activeAuction ? (
            <div className="text-sm text-slate-400">No auctions available.</div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Gavel className="h-5 w-5 text-emerald-400" />
                    <h2 className="font-display text-xl font-bold text-white">
                      {activeAuction.group_name} • Cycle {activeAuction.cycle_number}
                    </h2>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 tabular-nums">
                    Chit Pot: {formatINR(activeAuction.chit_value)} • Allowed Discount:{' '}
                    {activeAuction.min_bid_percent}%–{activeAuction.max_bid_percent}%
                  </p>
                </div>

                {activeAuction.status === 'OPEN' && userRole === 'ADMIN' && (
                  <button
                    onClick={handleSettle}
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:opacity-95 transition shadow-lg shadow-emerald-500/20 disabled:opacity-50"
                  >
                    <Sparkles className="h-4 w-4" />
                    Settle & Auto-Generate Cycle
                  </button>
                )}
              </div>

              {message && (
                <div
                  className={`rounded-xl border px-4 py-3 text-xs font-medium ${
                    message.type === 'ok'
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                  }`}
                >
                  {message.text}
                </div>
              )}

              {/* Live Auto-Calculator Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                  <div className="text-[11px] text-slate-400">Current Discount</div>
                  <div className="font-display text-lg font-bold text-amber-300 tabular-nums">
                    {formatINR(activeAuction.bid_discount)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                  <div className="text-[11px] text-slate-400">Winner Payout</div>
                  <div className="font-display text-lg font-bold text-emerald-400 tabular-nums">
                    {formatINR(activeAuction.winner_payout)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                  <div className="text-[11px] text-slate-400">Foreman Fee ({activeAuction.commission_rate}%)</div>
                  <div className="font-display text-lg font-bold text-slate-200 tabular-nums">
                    {formatINR(activeAuction.foreman_commission)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                  <div className="text-[11px] text-slate-400">Dividend / Member</div>
                  <div className="font-display text-lg font-bold text-cyan-400 tabular-nums">
                    {formatINR(activeAuction.dividend_per_member)}
                  </div>
                </div>
              </div>

              {/* Place Bid Form */}
              {activeAuction.status === 'OPEN' && (
                <form
                  onSubmit={handlePlaceBid}
                  className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 space-y-4"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <TrendingDown className="h-4 w-4 text-emerald-400" />
                    Place Reverse Auction Bid (Higher Discount = Lower Payout)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <select
                      value={bidderId}
                      onChange={(e) => setBidderId(Number(e.target.value))}
                      className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white"
                    >
                      {activeAuction.eligible_members.map((m) => (
                        <option key={m.id} value={m.id}>
                          #{m.ticket_number} {m.full_name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step={5000}
                      value={bidDiscount}
                      onChange={(e) => setBidDiscount(Number(e.target.value))}
                      className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white tabular-nums"
                    />
                    <button
                      type="submit"
                      disabled={submitting || activeAuction.eligible_members.length === 0}
                      className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                    >
                      Submit Bid
                    </button>
                  </div>
                  <div className="text-[11px] text-slate-400 tabular-nums">
                    Live Preview: Winner gets <span className="text-emerald-300 font-semibold">{formatINR(previewWinnerPayout)}</span> •
                    Every member saves <span className="text-cyan-300 font-semibold">{formatINR(previewDividendPerMember)}</span> on next installment.
                  </div>
                </form>
              )}

              {/* Bid Leaderboard */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                  Bid Leaderboard ({activeAuction.bids.length})
                </h3>
                <div className="space-y-2">
                  {activeAuction.bids.length === 0 ? (
                    <div className="text-xs text-slate-500">No bids placed yet for this cycle.</div>
                  ) : (
                    activeAuction.bids.map((b, idx) => (
                      <div
                        key={b.id}
                        className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/50 px-4 py-2.5"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                              idx === 0 ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div>
                            <div className="text-sm font-medium text-white">{b.member_name}</div>
                            <div className="text-[11px] text-slate-400">Ticket #{b.ticket_number ?? '-'}</div>
                          </div>
                        </div>
                        <div className="text-right tabular-nums">
                          <div className="text-sm font-bold text-emerald-400">{formatINR(b.bid_discount)}</div>
                          <div className="text-[11px] text-slate-400">discount</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Settled Auction History & Surety Disbursement */}
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-cyan-400" />
            <h3 className="font-display text-base font-bold text-white">
              Settled Auctions & Surety Disbursement
            </h3>
          </div>
          <button
            onClick={handleExportRegister}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export Register CSV
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                <th className="pb-3 font-semibold">Group</th>
                <th className="pb-3 font-semibold">Cycle</th>
                <th className="pb-3 font-semibold">Prized Winner</th>
                <th className="pb-3 font-semibold text-right">Dividend / Member</th>
                <th className="pb-3 font-semibold text-right">Winner Payout</th>
                <th className="pb-3 font-semibold">Surety & Payout</th>
                <th className="pb-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 tabular-nums">
              {settledAuctions.map((a) => (
                <tr key={a.id} className="hover:bg-slate-800/30">
                  <td className="py-3 font-medium text-white">{a.group_name}</td>
                  <td className="py-3 text-slate-300">Cycle {a.cycle_number}</td>
                  <td className="py-3 text-emerald-300">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {a.winner_name ?? 'Settled'}
                    </span>
                  </td>
                  <td className="py-3 text-right text-cyan-300">{formatINR(a.dividend_per_member)}</td>
                  <td className="py-3 text-right font-semibold text-white">{formatINR(a.winner_payout)}</td>
                  <td className="py-3">
                    {a.payout_status === 'DISBURSED' && (
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                        DISBURSED
                      </span>
                    )}
                    {a.payout_status === 'SURETY_VERIFIED' && (
                      <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-bold text-cyan-300">
                        SURETY VERIFIED ({a.surety_name})
                      </span>
                    )}
                    {a.payout_status === 'PENDING_SURETY' && (
                      <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                        PENDING SURETY
                      </span>
                    )}
                  </td>
                  <td className="py-3 text-right">
                    {userRole === 'ADMIN' && a.payout_status === 'PENDING_SURETY' && (
                      <button
                        onClick={() => setSuretyTarget(a)}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-500/25"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Verify Surety
                      </button>
                    )}
                    {userRole === 'ADMIN' && a.payout_status === 'SURETY_VERIFIED' && (
                      <button
                        onClick={() => handleDisburse(a.id)}
                        disabled={submitting}
                        className="rounded-lg bg-emerald-500 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                      >
                        Disburse Payout
                      </button>
                    )}
                    {a.payout_status === 'DISBURSED' && (
                      <span className="text-xs text-slate-400">{a.surety_name ?? 'Completed'}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {suretyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold text-white">
                Verify Guarantor / Surety
              </h3>
              <button onClick={() => setSuretyTarget(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              {suretyTarget.group_name} (Cycle {suretyTarget.cycle_number}) • Winner:{' '}
              <span className="text-white font-semibold">{suretyTarget.winner_name}</span> • Payout:{' '}
              <span className="text-emerald-400 font-semibold">{formatINR(suretyTarget.winner_payout)}</span>
            </p>
            <form onSubmit={handleVerifySurety} className="space-y-3.5">
              <input
                required
                placeholder="Guarantor / Surety Full Name"
                value={suretyName}
                onChange={(e) => setSuretyName(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
              />
              <input
                required
                placeholder="Guarantor Phone (+91 ...)"
                value={suretyPhone}
                onChange={(e) => setSuretyPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
              />
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSuretyTarget(null)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  {submitting ? 'Verifying...' : 'Confirm Surety'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
