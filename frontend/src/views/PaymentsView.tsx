import { CheckCircle2, Clock, AlertTriangle, Copy, Download, Search, Printer, Send, Zap, X } from 'lucide-react';
import { useState } from 'react';
import { api, formatINR } from '../lib/api';
import { downloadCSV, printPaymentReceipt } from '../lib/export';
import type { Installment, PaymentLink } from '../types/chitfund';

interface PaymentsViewProps {
  installments: Installment[];
  onRefresh: () => Promise<void>;
}

export function PaymentsView({ installments, onRefresh }: PaymentsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OVERDUE' | 'PENDING' | 'PAID'>('ALL');
  const [search, setSearch] = useState('');
  const [payingId, setPayingId] = useState<number | null>(null);
  const [sendingId, setSendingId] = useState<number | null>(null);
  const [activeLink, setActiveLink] = useState<{ item: Installment; link: PaymentLink } | null>(null);
  const [method, setMethod] = useState<'UPI' | 'NEFT' | 'RTGS' | 'CASH'>('UPI');

  const filtered = installments.filter((item) => {
    const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.member_name.toLowerCase().includes(q) ||
      item.group_name.toLowerCase().includes(q) ||
      (item.receipt_no ?? '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  async function handlePay(id: number) {
    setPayingId(id);
    try {
      await api.recordPayment(id, method);
      await onRefresh();
    } finally {
      setPayingId(null);
    }
  }

  async function handleSendUpiLink(item: Installment) {
    setSendingId(item.id);
    try {
      const res = await api.sendPaymentReminder(item.id, 'WHATSAPP');
      setActiveLink({ item, link: res.link });
      await onRefresh();
    } finally {
      setSendingId(null);
    }
  }

  async function handleSimulateWebhook() {
    if (!activeLink) return;
    setPayingId(activeLink.item.id);
    try {
      await api.simulateUpiWebhook(activeLink.link.link_code);
      setActiveLink(null);
      await onRefresh();
    } finally {
      setPayingId(null);
    }
  }

  function handleExportCSV() {
    downloadCSV(
      'chitflow-collections-ledger.csv',
      ['Receipt', 'Member', 'Phone', 'Group', 'Cycle', 'Base', 'Dividend', 'Penalty', 'Net Payable', 'Due Date', 'Status', 'Mode'],
      filtered.map((i) => [
        i.receipt_no ?? '',
        i.member_name,
        i.member_phone,
        i.group_name,
        i.cycle_number,
        i.base_amount,
        i.dividend_deduction,
        i.penalty_amount,
        i.net_payable,
        i.due_date,
        i.status,
        i.payment_method ?? '',
      ]),
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 p-1">
          {(['ALL', 'OVERDUE', 'PENDING', 'PAID'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === tab
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search member, group, receipt..."
              className="rounded-xl border border-slate-800 bg-slate-900 pl-9 pr-4 py-2 text-sm text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as 'UPI' | 'NEFT' | 'RTGS' | 'CASH')}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200"
            title="Default Payment Mode"
          >
            <option value="UPI">Mode: UPI</option>
            <option value="NEFT">Mode: NEFT</option>
            <option value="RTGS">Mode: RTGS</option>
            <option value="CASH">Mode: CASH</option>
          </select>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/75 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase text-slate-400">
                <th className="px-5 py-3.5 font-semibold">Member</th>
                <th className="px-5 py-3.5 font-semibold">Group & Cycle</th>
                <th className="px-5 py-3.5 font-semibold text-right">Base</th>
                <th className="px-5 py-3.5 font-semibold text-right">Dividend</th>
                <th className="px-5 py-3.5 font-semibold text-right">Penalty</th>
                <th className="px-5 py-3.5 font-semibold text-right">Net Payable</th>
                <th className="px-5 py-3.5 font-semibold">Due Date</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 tabular-nums">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-800/30 transition">
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-white">{item.member_name}</div>
                    <div className="text-xs text-slate-400">{item.member_phone}</div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="text-slate-200">{item.group_name}</div>
                    <div className="text-xs text-slate-400">Cycle {item.cycle_number}</div>
                  </td>
                  <td className="px-5 py-3.5 text-right text-slate-300">{formatINR(item.base_amount)}</td>
                  <td className="px-5 py-3.5 text-right text-emerald-400">
                    -{formatINR(item.dividend_deduction)}
                  </td>
                  <td className="px-5 py-3.5 text-right text-rose-400">
                    {item.penalty_amount > 0 ? `+${formatINR(item.penalty_amount)}` : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-right font-bold text-white">
                    {formatINR(item.net_payable)}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-300">{item.due_date}</td>
                  <td className="px-5 py-3.5">
                    {item.status === 'PAID' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" /> PAID
                      </span>
                    )}
                    {item.status === 'PENDING' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                        <Clock className="h-3 w-3" /> PENDING
                      </span>
                    )}
                    {item.status === 'OVERDUE' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-300">
                        <AlertTriangle className="h-3 w-3" /> OVERDUE
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {item.status === 'PAID' ? (
                      <button
                        onClick={() => printPaymentReceipt(item)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-slate-800 transition"
                        title="Print or Save as PDF"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        PDF Receipt ({item.receipt_no})
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => handleSendUpiLink(item)}
                          disabled={sendingId === item.id}
                          className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 transition disabled:opacity-50"
                          title="Send WhatsApp Reminder + UPI Payment Link"
                        >
                          <Send className="h-3 w-3" />
                          {sendingId === item.id ? 'Sending...' : 'UPI Link'}
                        </button>
                        <button
                          onClick={() => handlePay(item.id)}
                          disabled={payingId === item.id}
                          className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition disabled:opacity-50"
                        >
                          {payingId === item.id ? 'Recording...' : `Collect (${method})`}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {activeLink && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">
                WhatsApp & UPI Link Dispatched
              </h3>
              <button onClick={() => setActiveLink(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5 text-xs text-emerald-200 space-y-1.5">
              <div>
                Sent to <span className="font-bold">{activeLink.item.member_name}</span> ({activeLink.item.member_phone})
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-emerald-300 truncate">{activeLink.link.short_url}</span>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(activeLink.link.short_url)}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-800 shrink-0"
                >
                  <Copy className="h-3 w-3" />
                  Copy
                </button>
              </div>
              <div>Amount: <span className="font-bold">{formatINR(activeLink.link.amount)}</span> • Code: {activeLink.link.link_code}</div>
            </div>
            <div className="text-xs text-slate-400">
              When the member pays via UPI, the payment gateway fires a webhook to <code className="text-slate-200">/api/integrations/webhooks/upi</code> and auto-reconciles the ledger.
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setActiveLink(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300"
              >
                Close
              </button>
              <button
                onClick={handleSimulateWebhook}
                disabled={payingId === activeLink.item.id}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:opacity-95"
              >
                <Zap className="h-3.5 w-3.5" />
                Simulate UPI Webhook Paid
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
