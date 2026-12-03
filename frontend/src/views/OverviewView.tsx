import {
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Gavel,
  IndianRupee,
  TrendingUp,
  Users,
  Wallet,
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
  SCORE_UPDATED: 'Credit Score Sync',
  REMINDER_SENT: 'WhatsApp Reminder',
  PENALTY_APPLIED: 'Late Fee Applied',
  CYCLE_GENERATED: 'Cycle Generated',
  AUTO_RECONCILED: 'UPI Reconciled',
};

export function OverviewView({ data, onNavigate }: OverviewViewProps) {
  const { kpis, monthly_trend, open_auctions, recent_automation_logs } = data;

  const statCards = [
    {
      label: 'Active Chit AUM',
      value: formatCompactINR(kpis.total_aum),
      sub: `${kpis.active_groups} active of ${kpis.total_groups} groups`,
      badge: 'Active',
      badgeClass: 'bg-indigo-50 text-indigo-700',
      borderAccent: 'border-t-indigo-600',
      icon: Wallet,
      iconClass: 'text-indigo-600 bg-indigo-50',
    },
    {
      label: 'Collection Rate',
      value: `${kpis.collection_rate}%`,
      sub: `${formatCompactINR(kpis.total_collected)} collected`,
      badge: 'On Track',
      badgeClass: 'bg-emerald-50 text-emerald-700',
      borderAccent: 'border-t-emerald-500',
      icon: TrendingUp,
      iconClass: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'Pending Dues',
      value: formatCompactINR(kpis.pending_dues),
      sub: `${formatINR(kpis.overdue_amount)} overdue`,
      badge: kpis.overdue_amount > 0 ? 'Action Needed' : 'Clear',
      badgeClass: kpis.overdue_amount > 0 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700',
      borderAccent: 'border-t-amber-500',
      icon: IndianRupee,
      iconClass: 'text-amber-600 bg-amber-50',
    },
    {
      label: 'Foreman Commission',
      value: formatCompactINR(kpis.total_commission),
      sub: `${formatCompactINR(kpis.total_dividends_distributed)} dividends shared`,
      badge: 'Settled',
      badgeClass: 'bg-slate-100 text-slate-700',
      borderAccent: 'border-t-violet-600',
      icon: Users,
      iconClass: 'text-violet-600 bg-violet-50',
    },
  ];

  return (
    <div className="space-y-5 min-w-0">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`min-w-0 rounded-xl border border-slate-200 border-t-3 ${card.borderAccent} bg-white p-4 sm:p-5 shadow-xs hover:shadow-md transition`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {card.label}
                </span>
                <div className={`rounded-lg p-2 ${card.iconClass}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                  {card.value}
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${card.badgeClass}`}>
                  {card.badge}
                </span>
              </div>
              <div className="mt-2 text-xs font-medium text-slate-600 tabular-nums">{card.sub}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 min-w-0 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Cashflow &amp; Dividend Trajectory
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Monthly installment collections vs. auction payouts
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-indigo-700">
                <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                Collections
              </span>
              <span className="flex items-center gap-1.5 text-emerald-700">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Payouts
              </span>
            </div>
          </div>

          <div className="h-72 w-full min-w-0 overflow-hidden">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthly_trend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradCollected" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradPayouts" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" stroke="#475569" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#475569"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 100000)}L`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#cbd5e1',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#0f172a',
                    boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.12)',
                  }}
                  formatter={(value: number, name: string) => [formatINR(value), name]}
                />
                <Area
                  type="monotone"
                  dataKey="collected"
                  name="Collections"
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#gradCollected)"
                />
                <Area
                  type="monotone"
                  dataKey="payouts"
                  name="Payouts"
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#gradPayouts)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Gavel className="h-4 w-4 text-indigo-600" />
                <h2 className="font-display text-base font-bold text-slate-900">Open Auctions</h2>
              </div>
              <button
                onClick={() => onNavigate('auctions')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
              >
                View All <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-3">
              {open_auctions.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
                  All scheduled auctions are settled.
                </div>
              ) : (
                open_auctions.map((auc) => (
                  <div
                    key={auc.id}
                    onClick={() => onNavigate('auctions')}
                    className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 p-3.5 hover:border-indigo-400 hover:bg-indigo-50/40 transition"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-semibold text-slate-900">{auc.group_name}</span>
                      <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                        Cycle {auc.cycle_number}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                      <span>Pot: {formatCompactINR(auc.chit_value)}</span>
                      <span>Top Bid: {formatINR(auc.bid_discount)}</span>
                    </div>
                    <div className="mt-1.5 text-xs font-semibold text-emerald-700 tabular-nums">
                      Est. Payout: {formatINR(auc.winner_payout)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-slate-900">Member KYC Status</div>
              <div className="text-xs text-slate-600">
                {kpis.verified_kyc} of {kpis.total_members} verified
              </div>
            </div>
            <button
              onClick={() => onNavigate('members')}
              className="rounded-lg bg-white border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Manage
            </button>
          </div>
        </div>
      </div>

      <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-indigo-600" />
            <h2 className="font-display text-base font-bold text-slate-900">
              Recent Activity
            </h2>
          </div>
          <button
            onClick={() => onNavigate('automation')}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
          >
            Automation Center <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {recent_automation_logs.map((log) => (
            <div
              key={log.id}
              className="min-w-0 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-slate-900 truncate">
                    {log.target_summary}
                  </span>
                  <span className="rounded-md bg-indigo-50 border border-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 shrink-0">
                    {ACTION_LABELS[log.action_type] ?? log.action_type}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                  {(log.details ?? '').replace(/^\[(SCHEDULER|MANUAL)\]\s*/, '')}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
