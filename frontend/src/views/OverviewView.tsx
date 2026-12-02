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
      accent: 'from-emerald-500/20 to-teal-500/5 border-emerald-500/25 text-emerald-400',
    },
    {
      label: 'Collection Rate',
      value: `${kpis.collection_rate}%`,
      sub: `${formatCompactINR(kpis.total_collected)} collected`,
      icon: TrendingUp,
      accent: 'from-cyan-500/20 to-blue-500/5 border-cyan-500/25 text-cyan-400',
    },
    {
      label: 'Pending & Overdue',
      value: formatCompactINR(kpis.pending_dues),
      sub: `${formatINR(kpis.overdue_amount)} overdue`,
      icon: IndianRupee,
      accent: 'from-amber-500/20 to-orange-500/5 border-amber-500/25 text-amber-400',
    },
    {
      label: 'Foreman Commission',
      value: formatCompactINR(kpis.total_commission),
      sub: `${formatCompactINR(kpis.total_dividends_distributed)} dividends shared`,
      icon: Users,
      accent: 'from-violet-500/20 to-purple-500/5 border-violet-500/25 text-violet-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-2xl border bg-gradient-to-br ${card.accent} bg-slate-900/80 p-5 shadow-lg shadow-black/20`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {card.label}
                </span>
                <div className="rounded-xl bg-slate-950/60 p-2 border border-white/5">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="font-display text-2xl font-bold text-white tabular-nums">
                {card.value}
              </div>
              <div className="mt-1.5 text-xs text-slate-400 tabular-nums">{card.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Main Chart + Open Auctions */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Cashflow & Dividend Trajectory
              </h2>
              <p className="text-xs text-slate-400">
                Monthly installment collections vs. auction payouts & member dividends
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                Collections
              </span>
              <span className="flex items-center gap-1.5 text-cyan-400">
                <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
                Payouts
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthly_trend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradCollected" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradPayouts" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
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
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                  formatter={(value: number) => [formatINR(value), '']}
                />
                <Area
                  type="monotone"
                  dataKey="collected"
                  name="Collections"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#gradCollected)"
                />
                <Area
                  type="monotone"
                  dataKey="payouts"
                  name="Payouts"
                  stroke="#06b6d4"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#gradPayouts)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Open Auctions */}
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Gavel className="h-4 w-4 text-emerald-400" />
                <h2 className="font-display text-base font-bold text-white">Live Auctions</h2>
              </div>
              <button
                onClick={() => onNavigate('auctions')}
                className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
              >
                Bidding Room <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-3">
              {open_auctions.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs text-slate-400">
                  All scheduled auctions are settled.
                </div>
              ) : (
                open_auctions.map((auc) => (
                  <div
                    key={auc.id}
                    onClick={() => onNavigate('auctions')}
                    className="cursor-pointer rounded-xl border border-slate-800 bg-slate-950/70 p-4 hover:border-emerald-500/40 transition"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-semibold text-white">{auc.group_name}</span>
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        Cycle {auc.cycle_number}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
                      <span>Pot: {formatCompactINR(auc.chit_value)}</span>
                      <span>Top Discount: {formatINR(auc.bid_discount)}</span>
                    </div>
                    <div className="mt-2 text-[11px] text-cyan-300 tabular-nums">
                      Est. Winner Payout: {formatINR(auc.winner_payout)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-white">KYC Compliance</div>
              <div className="text-[11px] text-slate-400">
                {kpis.verified_kyc} of {kpis.total_members} members verified
              </div>
            </div>
            <button
              onClick={() => onNavigate('members')}
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              Review
            </button>
          </div>
        </div>
      </div>

      {/* Recent Automation Feed */}
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-cyan-400" />
            <h2 className="font-display text-base font-bold text-white">
              Recent Automation Activity
            </h2>
          </div>
          <button
            onClick={() => onNavigate('automation')}
            className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
          >
            Automation Center <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {recent_automation_logs.map((log) => (
            <div
              key={log.id}
              className="flex items-start gap-3 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-white truncate">
                    {log.target_summary}
                  </span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                    {log.action_type}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{log.details}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
