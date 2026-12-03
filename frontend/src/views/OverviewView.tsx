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

export function OverviewView({ data, onNavigate }: OverviewViewProps) {
  const { kpis, monthly_trend, open_auctions, recent_automation_logs } = data;

  const statCards = [
    {
      label: 'Active Chit AUM',
      value: formatCompactINR(kpis.total_aum),
      sub: `${kpis.active_groups} active of ${kpis.total_groups} groups`,
      icon: Wallet,
      iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    },
    {
      label: 'Collection Rate',
      value: `${kpis.collection_rate}%`,
      sub: `${formatCompactINR(kpis.total_collected)} collected`,
      icon: TrendingUp,
      iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    },
    {
      label: 'Pending & Overdue',
      value: formatCompactINR(kpis.pending_dues),
      sub: `${formatINR(kpis.overdue_amount)} overdue`,
      icon: IndianRupee,
      iconBg: 'bg-amber-50 text-amber-600 border-amber-100',
    },
    {
      label: 'Foreman Commission',
      value: formatCompactINR(kpis.total_commission),
      sub: `${formatCompactINR(kpis.total_dividends_distributed)} dividends shared`,
      icon: Users,
      iconBg: 'bg-violet-50 text-violet-600 border-violet-100',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs hover:shadow-md transition"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.label}
                </span>
                <div className={`rounded-xl p-2 border ${card.iconBg}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                {card.value}
              </div>
              <div className="mt-1.5 text-xs text-slate-500 tabular-nums">{card.sub}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Cashflow & Dividend Trajectory
              </h2>
              <p className="text-xs text-slate-500">
                Monthly installment collections vs. auction payouts & member dividends
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium">
              <span className="flex items-center gap-1.5 text-indigo-600">
                <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                Collections
              </span>
              <span className="flex items-center gap-1.5 text-violet-500">
                <span className="h-2.5 w-2.5 rounded-full bg-violet-500" />
                Payouts
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthly_trend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradCollected" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradPayouts" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#64748b"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 100000)}L`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#0f172a',
                    boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.1)',
                  }}
                  formatter={(value: number) => [formatINR(value), '']}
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
                  stroke="#8b5cf6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#gradPayouts)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Gavel className="h-4 w-4 text-indigo-600" />
                <h2 className="font-display text-base font-bold text-slate-900">Live Auctions</h2>
              </div>
              <button
                onClick={() => onNavigate('auctions')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 flex items-center gap-1"
              >
                Bidding Room <ArrowUpRight className="h-3.5 w-3.5" />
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
                    className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50/70 p-4 hover:border-indigo-300 hover:bg-indigo-50/30 transition"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-semibold text-slate-900">{auc.group_name}</span>
                      <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                        Cycle {auc.cycle_number}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                      <span>Pot: {formatCompactINR(auc.chit_value)}</span>
                      <span>Top Discount: {formatINR(auc.bid_discount)}</span>
                    </div>
                    <div className="mt-2 text-[11px] font-medium text-violet-700 tabular-nums">
                      Est. Winner Payout: {formatINR(auc.winner_payout)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-slate-900">KYC Compliance</div>
              <div className="text-[11px] text-slate-500">
                {kpis.verified_kyc} of {kpis.total_members} members verified
              </div>
            </div>
            <button
              onClick={() => onNavigate('members')}
              className="rounded-lg bg-white border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Review
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-violet-600" />
            <h2 className="font-display text-base font-bold text-slate-900">
              Recent Automation Activity
            </h2>
          </div>
          <button
            onClick={() => onNavigate('automation')}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 flex items-center gap-1"
          >
            Automation Center <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {recent_automation_logs.map((log) => (
            <div
              key={log.id}
              className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-900 truncate">
                    {log.target_summary}
                  </span>
                  <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">
                    {log.action_type}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{log.details}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
