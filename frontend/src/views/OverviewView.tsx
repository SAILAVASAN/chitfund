import {
  ArrowRight,
  ArrowUpRight,
  BadgeIndianRupee,
  Bot,
  CircleCheck,
  Gavel,
  Landmark,
  ReceiptIndianRupee,
  TrendingUp,
  UserRoundCheck,
  UsersRound,
  WalletCards,
  type LucideIcon,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCompactINR, formatINR } from '../lib/api';
import type { OverviewData } from '../types/chitfund';
import type { NavTab } from '../components/Layout';

interface OverviewViewProps {
  data: OverviewData;
  onNavigate: (tab: NavTab) => void;
}

const ACTION_LABELS: Record<string, string> = {
  SCORE_UPDATED: 'Reliability update',
  REMINDER_SENT: 'Payment reminder',
  PENALTY_APPLIED: 'Late fee applied',
  CYCLE_GENERATED: 'Cycle generated',
  AUTO_RECONCILED: 'UPI reconciled',
};

interface StatCardProps {
  label: string;
  value: string;
  detail: string;
  badge: string;
  icon: LucideIcon;
  tone: 'emerald' | 'amber' | 'blue' | 'violet';
  onClick?: () => void;
}

const toneStyles = {
  emerald: { icon: 'bg-emerald-50 text-emerald-700', badge: 'bg-emerald-50 text-emerald-700 border-emerald-100', line: 'bg-emerald-500' },
  amber: { icon: 'bg-amber-50 text-amber-700', badge: 'bg-amber-50 text-amber-700 border-amber-100', line: 'bg-amber-500' },
  blue: { icon: 'bg-sky-50 text-sky-700', badge: 'bg-sky-50 text-sky-700 border-sky-100', line: 'bg-sky-500' },
  violet: { icon: 'bg-violet-50 text-violet-700', badge: 'bg-violet-50 text-violet-700 border-violet-100', line: 'bg-violet-500' },
};

function StatCard({ label, value, detail, badge, icon: Icon, tone, onClick }: StatCardProps) {
  const style = toneStyles[tone];
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative min-w-0 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 text-left shadow-[0_5px_18px_rgba(15,23,42,.025)] transition duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-[0_16px_38px_rgba(15,23,42,.08)]"
    >
      <span className={`absolute inset-x-0 top-0 h-[3px] ${style.line}`} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">{label}</p>
          <p className="mt-3 font-display text-[28px] font-bold leading-none tracking-tight text-slate-950 tabular-nums">{value}</p>
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${style.icon}`}>
          <Icon className="h-5 w-5" strokeWidth={1.8} />
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="truncate text-xs font-medium text-slate-500">{detail}</p>
        <span className={`shrink-0 rounded-full border px-2 py-1 text-[10px] font-bold ${style.badge}`}>{badge}</span>
      </div>
      {onClick && <ArrowUpRight className="absolute bottom-4 right-4 h-4 w-4 -translate-x-1 translate-y-1 text-slate-300 opacity-0 transition group-hover:translate-x-0 group-hover:translate-y-0 group-hover:text-emerald-700 group-hover:opacity-100" />}
    </button>
  );
}

export function OverviewView({ data, onNavigate }: OverviewViewProps) {
  const { kpis, monthly_trend, open_auctions, recent_automation_logs } = data;

  return (
    <div className="overview-enter min-w-0 space-y-5">
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white px-5 py-5 shadow-[0_5px_18px_rgba(15,23,42,.025)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </span>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-700">Operations overview</p>
          </div>
          <h2 className="mt-2 font-display text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">Good to see you. Here’s today’s performance.</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">Live portfolio, collection and auction activity across all active groups.</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('auctions')}
          className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-3 text-xs font-bold text-white shadow-[0_10px_24px_rgba(6,95,70,.16)] transition hover:bg-emerald-900"
        >
          <Gavel className="h-4 w-4" /> Open auction room <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </button>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Managed chit value" value={formatCompactINR(kpis.total_aum)} detail={`${kpis.active_groups} active · ${kpis.total_groups} total groups`} badge="Portfolio" tone="emerald" icon={Landmark} onClick={() => onNavigate('groups')} />
        <StatCard label="Collection rate" value={`${kpis.collection_rate}%`} detail={`${formatCompactINR(kpis.total_collected)} successfully collected`} badge="On track" tone="blue" icon={ReceiptIndianRupee} onClick={() => onNavigate('payments')} />
        <StatCard label="Pending collection" value={formatCompactINR(kpis.pending_dues)} detail={`${formatINR(kpis.overdue_amount)} overdue`} badge={kpis.overdue_amount > 0 ? 'Action needed' : 'Clear'} tone="amber" icon={WalletCards} onClick={() => onNavigate('payments')} />
        <StatCard label="Foreman commission" value={formatCompactINR(kpis.total_commission)} detail={`${formatCompactINR(kpis.total_dividends_distributed)} shared to members`} badge="Settled" tone="violet" icon={BadgeIndianRupee} onClick={() => onNavigate('auctions')} />
      </section>

      <section className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(330px,.75fr)]">
        <div className="min-w-0 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_5px_18px_rgba(15,23,42,.025)] sm:p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Financial trend</p>
              <h3 className="mt-1 font-display text-base font-bold text-slate-950">Collections vs. auction payouts</h3>
            </div>
            <div className="flex items-center gap-4 rounded-xl bg-slate-50 px-3 py-2 text-[11px] font-bold">
              <span className="flex items-center gap-2 text-sky-700"><span className="h-2 w-2 rounded-full bg-sky-500" />Collections</span>
              <span className="flex items-center gap-2 text-emerald-700"><span className="h-2 w-2 rounded-full bg-emerald-500" />Payouts</span>
            </div>
          </div>

          <div className="h-[290px] w-full min-w-0 sm:h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthly_trend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="overviewCollected" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="4%" stopColor="#0ea5e9" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="overviewPayout" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="4%" stopColor="#10b981" stopOpacity={0.16} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke="#e8edf3" vertical={false} />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }} dy={8} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} tickFormatter={(value) => `₹${Math.round(value / 100000)}L`} />
                <Tooltip
                  cursor={{ stroke: '#cbd5e1', strokeDasharray: '4 4' }}
                  contentStyle={{ border: '1px solid #e2e8f0', borderRadius: 14, boxShadow: '0 16px 40px rgba(15,23,42,.12)', fontSize: 12 }}
                  formatter={(value: number, name: string) => [formatINR(value), name]}
                />
                <Area type="monotone" dataKey="collected" name="Collections" stroke="#0284c7" strokeWidth={2.5} fill="url(#overviewCollected)" activeDot={{ r: 5, fill: '#0284c7', strokeWidth: 3, stroke: '#fff' }} />
                <Area type="monotone" dataKey="payouts" name="Payouts" stroke="#10b981" strokeWidth={2.5} fill="url(#overviewPayout)" activeDot={{ r: 5, fill: '#10b981', strokeWidth: 3, stroke: '#fff' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <aside className="min-w-0 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_5px_18px_rgba(15,23,42,.025)] sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Live bidding</p>
              <h3 className="mt-1 font-display text-base font-bold text-slate-950">Open auctions</h3>
            </div>
            <button type="button" onClick={() => onNavigate('auctions')} className="rounded-lg border border-slate-200 px-2.5 py-2 text-[11px] font-bold text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800">View all</button>
          </div>

          <div className="mt-5 space-y-3">
            {open_auctions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center">
                <Gavel className="mx-auto h-5 w-5 text-slate-300" />
                <p className="mt-2 text-xs font-semibold text-slate-600">No open auctions</p>
              </div>
            ) : open_auctions.slice(0, 3).map((auction) => (
              <button key={auction.id} type="button" onClick={() => onNavigate('auctions')} className="group w-full rounded-xl border border-slate-200 p-4 text-left transition hover:border-emerald-200 hover:bg-emerald-50/40">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0"><p className="truncate text-sm font-bold text-slate-900">{auction.group_name}</p><p className="mt-1 text-[11px] text-slate-500">Cycle {auction.cycle_number} · {auction.group_code}</p></div>
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-700">LIVE</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                  <div><p className="text-[10px] uppercase tracking-wide text-slate-400">Chit value</p><p className="mt-1 text-xs font-bold text-slate-800 tabular-nums">{formatCompactINR(auction.chit_value)}</p></div>
                  <div><p className="text-[10px] uppercase tracking-wide text-slate-400">Est. payout</p><p className="mt-1 text-xs font-bold text-emerald-700 tabular-nums">{formatCompactINR(auction.winner_payout)}</p></div>
                </div>
              </button>
            ))}
          </div>

          <button type="button" onClick={() => onNavigate('members')} className="mt-5 flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left transition hover:border-sky-200 hover:bg-sky-50/50">
            <div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-sky-700 shadow-sm"><UserRoundCheck className="h-4 w-4" /></div><div><p className="text-xs font-bold text-slate-800">Member verification</p><p className="mt-0.5 text-[11px] text-slate-500">{kpis.verified_kyc} of {kpis.total_members} KYC verified</p></div></div>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </button>
        </aside>
      </section>

      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_5px_18px_rgba(15,23,42,.025)] sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><Bot className="h-4 w-4" /></div><div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Automation</p><h3 className="mt-0.5 font-display text-base font-bold text-slate-950">Recent activity</h3></div></div>
          <button type="button" onClick={() => onNavigate('automation')} className="group inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">View center <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" /></button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {recent_automation_logs.slice(0, 4).map((log) => (
            <div key={log.id} className="flex min-w-0 items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><CircleCheck className="h-4 w-4" /></div>
              <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="truncate text-xs font-bold text-slate-900">{log.target_summary}</p><span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[9px] font-bold text-slate-500">{ACTION_LABELS[log.action_type] ?? log.action_type}</span></div><p className="mt-1 line-clamp-2 text-[11px] leading-5 text-slate-500">{(log.details ?? '').replace(/^\[(SCHEDULER|MANUAL)\]\s*/, '')}</p></div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
