import {
  ArrowRight,
  Bot,
  Calculator,
  CheckCircle2,
  Gavel,
  IndianRupee,
  Layers,
  ReceiptIndianRupee,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { formatCompactINR, formatINR } from '../lib/api';

interface LandingViewProps {
  onOpenLogin: () => void;
}

export function LandingView({ onOpenLogin }: LandingViewProps) {
  const [chitValue, setChitValue] = useState(1000000);
  const [members, setMembers] = useState(20);

  const monthlyInstallment = Math.round(chitValue / members);
  const foremanCommission = Math.round(chitValue * 0.05);
  const estBidDiscount = Math.round(chitValue * 0.15);
  const estDividendPerMember = Math.round(Math.max(0, estBidDiscount - foremanCommission) / members);
  const estNetPayable = Math.max(0, monthlyInstallment - estDividendPerMember);

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-slate-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-950 text-amber-300 shadow-sm">
              <img src="/favicon.svg" alt="ChitFlow Pro" className="h-7 w-7" />
            </div>
            <div>
              <div className="font-display text-base font-bold tracking-tight text-slate-950">
                ChitFlow <span className="text-emerald-700">Pro</span>
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Chit Fund Suite
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600">
            <a href="#features" className="hover:text-emerald-800 transition">Modules</a>
            <a href="#calculator" className="hover:text-emerald-800 transition">Chit Calculator</a>
            <a href="#workflow" className="hover:text-emerald-800 transition">How It Works</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenLogin}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900 transition shadow-sm"
            >
              Try Live Demo
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[linear-gradient(145deg,#091512,#12382d)] text-white">
        <div
          className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20"
        >
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-900/50 px-3.5 py-1 text-xs font-semibold text-emerald-200">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Automated Chit Pools, Auctions &amp; UPI Collections
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-tight text-white">
              Run Every Chit Cycle with{' '}
              <span className="text-emerald-300">Complete Clarity.</span>
            </h1>

            <p className="max-w-xl text-sm sm:text-base leading-relaxed text-slate-300">
              Manage chit groups, conduct live reverse auctions, automate monthly dividends and WhatsApp/UPI reminders, and empower members with a self-service portal.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition shadow-lg shadow-emerald-500/20"
              >
                Open Live Demo
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#calculator"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3.5 text-sm font-semibold text-white hover:bg-white/10 transition"
              >
                <Calculator className="h-4 w-4 text-amber-300" />
                Try Chit Calculator
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Admin, Agent &amp; Member Portals
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                KYC &amp; Surety Verified
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                1-Click PDF Receipts
              </span>
            </div>
          </div>

          {/* Right Live Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-white/15 bg-white/10 backdrop-blur-md p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                  Live Demo Roles Included
                </span>
                <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200">
                  Instant Access
                </span>
              </div>
              <div className="space-y-3">
                <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-4">
                  <div className="text-xs font-bold text-amber-300">Administrator (Foreman)</div>
                  <div className="mt-1 text-xs text-slate-300">
                    Create chit groups, settle auctions, verify surety, disburse payouts &amp; manage team logins.
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-4">
                  <div className="text-xs font-bold text-cyan-300">Collection Agent</div>
                  <div className="mt-1 text-xs text-slate-300">
                    Verify member KYC, collect dues, send WhatsApp UPI links &amp; invite members.
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-slate-950/50 p-4">
                  <div className="text-xs font-bold text-emerald-300">Member Self-Service Portal</div>
                  <div className="mt-1 text-xs text-slate-300">
                    Bid live with an interactive slider, pay installments via UPI &amp; download PDF receipts.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Chit Fund Calculator */}
      <section id="calculator" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Interactive Estimator
              </span>
              <h2 className="mt-1 font-display text-2xl font-bold text-slate-950">
                Chit Pool &amp; Dividend Calculator
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Adjust pool size and member count to preview monthly dues and dividend savings.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold text-slate-700">
                <span>Chit Pool Value</span>
                <span className="text-emerald-700 tabular-nums">{formatCompactINR(chitValue)}</span>
              </div>
              <input
                type="range"
                min={200000}
                max={2500000}
                step={100000}
                value={chitValue}
                onChange={(e) => setChitValue(Number(e.target.value))}
                className="w-full accent-emerald-700 cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold text-slate-700">
                <span>Members / Months</span>
                <span className="text-emerald-700 tabular-nums">{members} members</span>
              </div>
              <input
                type="range"
                min={10}
                max={25}
                step={5}
                value={members}
                onChange={(e) => setMembers(Number(e.target.value))}
                className="w-full accent-emerald-700 cursor-pointer"
              />
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs text-slate-500">Base Monthly Installment</div>
              <div className="mt-1 font-display text-xl font-bold text-slate-950 tabular-nums">
                {formatINR(monthlyInstallment)}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs text-slate-500">Foreman Commission (5%)</div>
              <div className="mt-1 font-display text-xl font-bold text-slate-950 tabular-nums">
                {formatINR(foremanCommission)}
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="text-xs text-emerald-800">Est. Dividend / Member</div>
              <div className="mt-1 font-display text-xl font-bold text-emerald-700 tabular-nums">
                {formatINR(estDividendPerMember)}
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-950 p-4 text-white">
              <div className="text-xs text-emerald-200">Est. Net Payable / Month</div>
              <div className="mt-1 font-display text-xl font-bold text-white tabular-nums">
                {formatINR(estNetPayable)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Modules */}
      <section id="features" className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
        <div className="mb-8 text-center">
          <h2 className="font-display text-2xl font-bold text-slate-950">
            Everything Needed for Modern Chit Operations
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Built for Indian chit fund foremen, collection teams, and members.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              icon: Layers,
              title: 'Automated Chit Groups',
              desc: 'Configure pool value, commission %, grace days, and preview the full monthly installment schedule before creating.',
            },
            {
              icon: Gavel,
              title: 'Live Reverse Auctions',
              desc: 'KYC-verified members bid discounts in real time with instant payout & dividend calculation and surety disbursement tracking.',
            },
            {
              icon: ReceiptIndianRupee,
              title: 'UPI Links & PDF Receipts',
              desc: 'Dispatch WhatsApp/SMS payment reminders with UPI links, auto-reconcile via webhooks, and export PDF receipts or CSVs.',
            },
            {
              icon: Users,
              title: 'Members, KYC & Setup Links',
              desc: 'Onboard members via one-time /setup/<token> links, track credit reliability gauges, and enforce KYC before bidding.',
            },
            {
              icon: Bot,
              title: 'Built-In AI Assistant',
              desc: 'Ask natural-language questions about overdue dues, upcoming auctions, or member savings right inside the portal.',
            },
            {
              icon: ShieldCheck,
              title: 'Role Isolation & Audit Trail',
              desc: 'Strict JWT separation between Admin, Collection Agent, and Member portals with failed-login lockout and audit logs.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 mb-3">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3-Step Workflow */}
      <section id="workflow" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="rounded-3xl bg-emerald-950 p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
              <IndianRupee className="h-3.5 w-3.5" />
              Ready in Seconds
            </div>
            <h2 className="font-display text-2xl font-bold">
              Experience the Live Dashboard &amp; Member Portal
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Sign in with one click as Administrator, Collection Agent, or Member to explore every feature.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLogin}
            className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition"
          >
            Launch ChitFlow Pro
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        ChitFlow Pro • Executive Chit Fund &amp; Auction Management Platform
      </footer>
    </div>
  );
}
