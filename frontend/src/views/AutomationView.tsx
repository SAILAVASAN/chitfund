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
      <div className="automation-enter min-w-0 space-y-5">
        <section className="relative overflow-hidden rounded-2xl border border-emerald-900/10 bg-[linear-gradient(135deg,#12382d_0%,#0b2821_58%,#071b17_100%)] px-5 py-6 text-white shadow-[0_12px_32px_rgba(6,78,59,.10)] sm:px-7">
          <div className="pointer-events-none absolute right-8 top-1/2 h-40 w-40 -translate-y-1/2 rounded-full border border-amber-300/10" />
          <div className="pointer-events-none absolute right-16 top-1/2 h-24 w-24 -translate-y-1/2 rounded-full border border-amber-300/15" />
          <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-300/20 bg-amber-300/10 text-amber-300">
                  <Zap className="h-3.5 w-3.5" />
                </span>
                Autonomous operations
              </div>
              <h2 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                Automation control center
              </h2>
              <p className="mt-2 max-w-2xl text-xs leading-5 text-emerald-50/65">
                Manage grace penalties, payment reminders, cycle generation, and member reliability from one control
                center.
              </p>
            </div>

            <button
              onClick={onRunNow}
              disabled={running}
              className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-300 px-5 py-3 text-xs font-bold text-emerald-950 shadow-[0_10px_24px_rgba(252,211,77,.12)] transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Play className="h-4 w-4 fill-current" />
              {running ? 'Running cycle...' : 'Run automation now'}
            </button>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {rules.map((rule) => {
          const enabled = rule.enabled === 1;
          return (
            <article
              key={rule.rule_key}
              className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_5px_18px_rgba(15,23,42,.025)] transition duration-300 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_14px_32px_rgba(15,23,42,.07)]"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      <Bot className="h-4 w-4" strokeWidth={1.8} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-sm font-bold text-slate-950">{rule.name}</h3>
                      <p
                        className={`mt-1 text-[9px] font-bold uppercase tracking-[0.14em] ${
                          enabled ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {enabled ? 'Rule active' : 'Rule paused'}
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 min-h-[40px] text-xs leading-5 text-slate-500">{rule.description}</p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={`${enabled ? 'Disable' : 'Enable'} ${rule.name}`}
                  onClick={() => handleToggle(rule)}
                  className={`relative mt-1 h-7 w-12 shrink-0 cursor-pointer rounded-full border transition-colors ${
                    enabled ? 'border-emerald-700 bg-emerald-700' : 'border-slate-300 bg-slate-200'
                  }`}
                >
                  <span
                    className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                      enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-[10px] font-medium text-slate-400 tabular-nums">
                <span>
                  <strong className="font-bold text-slate-700">{rule.run_count}</strong> executions
                </span>
                <span>
                  Last run:{' '}
                  <strong className="font-semibold text-slate-600">
                    {rule.last_run_at ? rule.last_run_at.slice(0, 16).replace('T', ' ') : 'Never'}
                  </strong>
                </span>
              </div>
            </article>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_5px_18px_rgba(15,23,42,.025)] sm:p-6">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <Link2 className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">Payment integration</p>
              <h3 className="font-display text-sm font-bold text-slate-950">UPI Payment Links</h3>
            </div>
          </div>
          <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
            {paymentLinks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-500">
                No UPI payment links generated yet.
              </div>
            ) : (
              paymentLinks.map((pl) => (
                <div
                  key={pl.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-slate-900">
                      {pl.member_name} · {pl.group_name}
                    </div>
                    <div className="mt-1 truncate font-mono text-[10px] text-sky-700">{pl.short_url}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 tabular-nums">{formatINR(pl.amount)}</span>
                    {pl.status === 'ACTIVE' ? (
                      <button
                        onClick={async () => {
                          await api.simulateUpiWebhook(pl.link_code);
                          await onRefresh();
                        }}
                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100"
                      >
                        Simulate paid
                      </button>
                    ) : (
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-1 text-[9px] font-bold text-emerald-700">
                        PAID
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_5px_18px_rgba(15,23,42,.025)] sm:p-6">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">Notifications</p>
              <h3 className="font-display text-sm font-bold text-slate-950">WhatsApp & SMS Dispatches</h3>
            </div>
          </div>
          <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
            {dispatches.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-500">
                No reminders dispatched yet.
              </div>
            ) : (
              dispatches.map((d) => (
                <div
                  key={d.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900">
                      {d.member_name} ({d.recipient_phone})
                    </span>
                    <span className="rounded-md border border-emerald-100 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      {d.channel} • {d.provider_mode}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 line-clamp-2">{d.message_body}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <h3 className="font-display text-base font-bold text-slate-900 mb-4">Automation Execution Audit Log</h3>
        <div className="space-y-2.5">
          {logs.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{log.target_summary}</span>
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                      {log.rule_key}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">{log.details}</div>
                </div>
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums">
                {log.created_at.slice(0, 16).replace('T', ' ')}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
