import { Bot, CheckCircle2, Link2, MessageSquare, Play, Zap } from 'lucide-react';
import { api, formatINR } from '../lib/api';
import type { AutomationLog, AutomationRule, NotificationDispatch, PaymentLink } from '../types/chitfund';

interface AutomationViewProps {
  rules: AutomationRule[];
  logs: AutomationLog[];
  dispatches: NotificationDispatch[];
  paymentLinks: PaymentLink[];
  running: boolean;
  onRunNow: () => Promise<void>;
  onRefresh: () => Promise<void>;
}

export function AutomationView({
  rules,
  logs,
  dispatches,
  paymentLinks,
  running,
  onRunNow,
  onRefresh,
}: AutomationViewProps) {
  async function handleToggle(rule: AutomationRule) {
    await api.toggleAutomationRule(rule.rule_key, rule.enabled !== 1);
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-500/25 bg-gradient-to-r from-emerald-500/10 via-slate-900 to-cyan-500/10 p-6">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-1">
            <Zap className="h-4 w-4" />
            Autonomous Chit Operations
          </div>
          <h2 className="font-display text-xl font-bold text-white">Automation Center</h2>
          <p className="text-xs text-slate-300 mt-1">
            Configure background rules for grace penalties, WhatsApp/SMS reminders, cycle generation, and reliability scoring.
          </p>
        </div>

        <button
          onClick={onRunNow}
          disabled={running}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition shadow-lg shadow-emerald-500/25 disabled:opacity-50"
        >
          <Play className="h-4 w-4 fill-current" />
          {running ? 'Executing Rules...' : 'Run Automation Cycle Now'}
        </button>
      </div>

      {/* Rules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rules.map((rule) => {
          const enabled = rule.enabled === 1;
          return (
            <div
              key={rule.rule_key}
              className="rounded-2xl border border-slate-800/80 bg-slate-900/75 p-5 flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Bot className={`h-4 w-4 ${enabled ? 'text-emerald-400' : 'text-slate-500'}`} />
                    <h3 className="font-display text-base font-bold text-white">{rule.name}</h3>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{rule.description}</p>
                </div>

                <button
                  onClick={() => handleToggle(rule)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    enabled ? 'bg-emerald-500' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                      enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800/70 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                <span>Runs: {rule.run_count}</span>
                <span>Last Run: {rule.last_run_at ? rule.last_run_at.slice(0, 16).replace('T', ' ') : 'Never'}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active UPI Payment Links & WhatsApp/SMS Dispatches */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/75 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Link2 className="h-4 w-4 text-emerald-400" />
            <h3 className="font-display text-base font-bold text-white">UPI Payment Links</h3>
          </div>
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {paymentLinks.length === 0 ? (
              <div className="text-xs text-slate-500">No UPI payment links generated yet. Run automation or click "UPI Link" in Collections.</div>
            ) : (
              paymentLinks.map((pl) => (
                <div
                  key={pl.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/70 bg-slate-950/60 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">
                      {pl.member_name} • {pl.group_name} (C{pl.cycle_number})
                    </div>
                    <div className="text-[11px] font-mono text-cyan-300 truncate">{pl.short_url}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-bold text-white tabular-nums">{formatINR(pl.amount)}</span>
                    {pl.status === 'ACTIVE' ? (
                      <button
                        onClick={async () => {
                          await api.simulateUpiWebhook(pl.link_code);
                          await onRefresh();
                        }}
                        className="rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/25"
                      >
                        Simulate Paid
                      </button>
                    ) : (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        PAID
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/75 p-6">
          <div className="flex items-center gap-2 mb-4">
            <MessageSquare className="h-4 w-4 text-cyan-400" />
            <h3 className="font-display text-base font-bold text-white">WhatsApp & SMS Dispatches</h3>
          </div>
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {dispatches.length === 0 ? (
              <div className="text-xs text-slate-500">No reminders dispatched yet.</div>
            ) : (
              dispatches.map((d) => (
                <div
                  key={d.id}
                  className="rounded-xl border border-slate-800/70 bg-slate-950/60 px-4 py-3 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">
                      {d.member_name} ({d.recipient_phone})
                    </span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      {d.channel} • {d.provider_mode}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{d.message_body}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Audit Logs */}
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/75 p-6">
        <h3 className="font-display text-base font-bold text-white mb-4">Automation Execution Audit Log</h3>
        <div className="space-y-2.5">
          {logs.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/70 bg-slate-950/60 px-4 py-3"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">{log.target_summary}</span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                      {log.rule_key}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">{log.details}</div>
                </div>
              </div>
              <div className="text-[11px] text-slate-500 tabular-nums">
                {log.created_at.slice(0, 16).replace('T', ' ')}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
