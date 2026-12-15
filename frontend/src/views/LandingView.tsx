import {
  ArrowRight,
  Bot,
  Calculator,
  CheckCircle2,
  Gavel,
  IndianRupee,
  Landmark,
  Layers,
  MessageSquare,
  PhoneCall,
  ReceiptIndianRupee,
  ShieldCheck,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { IntelligenceAssistant } from '../components/IntelligenceAssistant';
import { api, formatCompactINR, formatINR } from '../lib/api';

interface LandingViewProps {
  onOpenLogin: () => void;
}

const PRESET_POOLS = [200000, 500000, 1000000, 2500000];

export function LandingView({ onOpenLogin }: LandingViewProps) {
  const [chitValue, setChitValue] = useState(1000000);
  const [members, setMembers] = useState(20);
  const [spotlight, setSpotlight] = useState({ x: 50, y: 40 });
  const [enquiry, setEnquiry] = useState({
    full_name: '',
    phone: '',
    email: '',
    preferred_chit_value: '₹10L',
    message: '',
  });
  const [enquiring, setEnquiring] = useState(false);
  const [enquirySent, setEnquirySent] = useState(false);
  const [enquiryError, setEnquiryError] = useState('');

  async function handleEnquirySubmit(e: FormEvent) {
    e.preventDefault();
    setEnquiring(true);
    setEnquiryError('');
    try {
      await api.submitEnquiry(enquiry);
      setEnquirySent(true);
      setEnquiry({ full_name: '', phone: '', email: '', preferred_chit_value: '₹10L', message: '' });
    } catch (err) {
      setEnquiryError(err instanceof Error ? err.message : 'Unable to submit enquiry');
    } finally {
      setEnquiring(false);
    }
  }

  const monthlyInstallment = Math.round(chitValue / members);
  const foremanCommission = Math.round(chitValue * 0.05);
  const estBidDiscount = Math.round(chitValue * 0.15);
  const estDividendPerMember = Math.round(Math.max(0, estBidDiscount - foremanCommission) / members);
  const estNetPayable = Math.max(0, monthlyInstallment - estDividendPerMember);

  return (
    <div className="min-h-screen bg-[#f6f8f7] text-slate-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#091512]/95 backdrop-blur-md text-white">
        <div className="flex w-full items-center justify-between px-6 py-4 sm:px-12 lg:px-16 xl:px-20">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-950 border border-amber-400/25 text-amber-300 shadow-sm">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-base font-bold tracking-tight text-white">
                ChitFlow <span className="text-[#f5c558]">Pro</span>
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Chit Fund Suite
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold text-slate-300">
            <a href="#features" className="hover:text-[#f5c558] transition">Modules</a>
            <a href="#calculator" className="hover:text-[#f5c558] transition">Chit Calculator</a>
            <a href="#enquiry" className="hover:text-[#f5c558] transition">Enquiry</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenLogin}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-white hover:bg-white/10 transition"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#f5c558] px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 transition shadow-sm"
            >
              Try Live Demo
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* WOW Hero Section */}
      <section
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setSpotlight({
            x: Math.round(((e.clientX - rect.left) / rect.width) * 100),
            y: Math.round(((e.clientY - rect.top) / rect.height) * 100),
          });
        }}
        className="relative overflow-hidden bg-[#091512] text-white min-h-[82vh] flex items-center"
        style={{
          backgroundImage: `radial-gradient(circle 480px at ${spotlight.x}% ${spotlight.y}%, rgba(245, 197, 88, 0.14), rgba(16, 185, 129, 0.12) 45%, transparent 70%), linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px), linear-gradient(145deg, #091512, #12382d)`,
          backgroundSize: '100% 100%, 42px 42px, 42px 42px, 100% 100%',
        }}
      >
        <div className="grid w-full grid-cols-1 items-center gap-12 px-6 py-16 sm:px-12 lg:grid-cols-12 lg:px-16 xl:px-20 lg:py-24">
          <div className="lg:col-span-6 space-y-7">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-amber-400/25 bg-emerald-950/70 px-4 py-2 text-xs sm:text-sm font-semibold text-amber-200 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Trusted auction &amp; collection operations
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl xl:text-[64px] font-bold tracking-tight leading-[1.08] text-white">
              Grow every chit cycle{' '}
              <span className="text-[#f5c558]">with complete clarity.</span>
            </h1>

            <p className="max-w-2xl text-base sm:text-lg leading-relaxed text-slate-300">
              Manage groups, auctions, collections and member payouts from one secure, beautifully organized workspace.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center gap-2 rounded-xl bg-[#f5c558] px-7 py-4 text-base font-bold text-slate-950 hover:bg-amber-300 transition shadow-xl shadow-amber-500/15"
              >
                Open Live Demo
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#calculator"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-4 text-base font-semibold text-white hover:bg-white/10 transition backdrop-blur-xs"
              >
                <Calculator className="h-4 w-4 text-amber-300" />
                Try Chit Calculator
              </a>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-white/10">
              <div>
                <div className="font-display text-lg font-bold text-white">3 Portals</div>
                <div className="text-[11px] text-slate-400">Admin • Agent • Member</div>
              </div>
              <div>
                <div className="font-display text-lg font-bold text-emerald-300">Auto UPI</div>
                <div className="text-[11px] text-slate-400">Instant Reconciliation</div>
              </div>
              <div>
                <div className="font-display text-lg font-bold text-amber-300">1-Click PDF</div>
                <div className="text-[11px] text-slate-400">Receipts &amp; Registers</div>
              </div>
            </div>
          </div>

          {/* Right WOW Interactive Platform Preview Card */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-white/15 bg-slate-950/75 backdrop-blur-xl p-5 sm:p-6 shadow-[0_30px_90px_rgba(0,0,0,0.45)] space-y-4">
              {/* Top Window Bar */}
              <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-bold text-white">Prestige Gold 10L • Cycle 6</span>
                </div>
                <span className="rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  LIVE AUCTION
                </span>
              </div>

              {/* Mini KPI Row */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="text-[10px] text-slate-400">Active AUM</div>
                  <div className="mt-0.5 font-display text-base font-bold text-white tabular-nums">₹40.0 L</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="text-[10px] text-slate-400">Collection</div>
                  <div className="mt-0.5 font-display text-base font-bold text-emerald-300 tabular-nums">85%</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="text-[10px] text-slate-400">Dividend / Mo</div>
                  <div className="mt-0.5 font-display text-base font-bold text-amber-300 tabular-nums">₹6,500</div>
                </div>
              </div>

              {/* Live Auction Preview Strip */}
              <div className="rounded-2xl border border-emerald-400/25 bg-gradient-to-r from-emerald-950/90 to-slate-900 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-emerald-200">
                    <Gavel className="h-3.5 w-3.5 text-amber-300" />
                    Current Top Bid Discount
                  </span>
                  <span className="font-display font-bold text-white tabular-nums">₹1,30,000</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-emerald-400 to-amber-300" />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-300 tabular-nums">
                  <span>Winner Payout: <strong className="text-white">₹8,70,000</strong></span>
                  <span className="text-emerald-300 flex items-center gap-1">
                    <TrendingUp className="h-3 w-3" /> Auto-Dividend Ready
                  </span>
                </div>
              </div>

              {/* Automation Toast + Quick Role Launch */}
              <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-2 text-slate-200 truncate">
                  <Zap className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                  WhatsApp UPI link auto-reconciled • RCP-106
                </span>
                <span className="text-[10px] font-bold text-emerald-300 shrink-0">PAID</span>
              </div>

              <button
                type="button"
                onClick={onOpenLogin}
                className="w-full rounded-xl bg-white py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-50 transition flex items-center justify-center gap-1.5"
              >
                Sign In as Admin, Agent or Member
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Chit Fund Calculator */}
      <section id="calculator" className="w-full px-6 py-16 sm:px-12 lg:px-16 xl:px-20">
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
                Pick a preset or slide to preview monthly dues and dividend savings.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {PRESET_POOLS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setChitValue(val)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    chitValue === val
                      ? 'bg-emerald-800 text-white shadow-xs'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {formatCompactINR(val)}
                </button>
              ))}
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
            <div className="rounded-2xl border border-emerald-900 bg-emerald-950 p-4 text-white">
              <div className="text-xs text-emerald-200">Est. Net Payable / Month</div>
              <div className="mt-1 font-display text-xl font-bold text-white tabular-nums">
                {formatINR(estNetPayable)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Modules */}
      <section id="features" className="w-full px-6 pb-16 sm:px-12 lg:px-16 xl:px-20">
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
              <div key={item.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:shadow-md transition">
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

      {/* Enquiry / Request Callback Section */}
      <section id="enquiry" className="w-full px-6 pb-16 sm:px-12 lg:px-16 xl:px-20">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-800">
              <PhoneCall className="h-3.5 w-3.5" />
              New Chit Enquiry
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950">
              Interested in Joining or Running a Chit Group?
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-500">
              Leave your details and preferred chit pool value. Our foreman or collection team will reach out with available slots and schedule details.
            </p>
            <div className="space-y-2 text-xs text-slate-600 pt-1">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                <span>Instant callback &amp; group availability check</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                <span>Flexible pools from ₹2L to ₹25L+</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            {enquirySent ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-3">
                <CheckCircle2 className="h-8 w-8 text-emerald-700 mx-auto" />
                <div className="font-display text-lg font-bold text-slate-900">Enquiry Received!</div>
                <p className="text-xs text-slate-600">
                  Thank you for reaching out. Our team will contact you shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setEnquirySent(false)}
                  className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                >
                  Submit Another Enquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleEnquirySubmit} className="space-y-4">
                {enquiryError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
                    {enquiryError}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <input
                    required
                    placeholder="Full Name *"
                    value={enquiry.full_name}
                    onChange={(e) => setEnquiry({ ...enquiry, full_name: e.target.value })}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-hidden"
                  />
                  <input
                    required
                    placeholder="Mobile Number (+91 ...) *"
                    value={enquiry.phone}
                    onChange={(e) => setEnquiry({ ...enquiry, phone: e.target.value })}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-hidden"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <input
                    type="email"
                    placeholder="Email Address (Optional)"
                    value={enquiry.email}
                    onChange={(e) => setEnquiry({ ...enquiry, email: e.target.value })}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-hidden"
                  />
                  <select
                    value={enquiry.preferred_chit_value}
                    onChange={(e) => setEnquiry({ ...enquiry, preferred_chit_value: e.target.value })}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-hidden"
                  >
                    <option value="₹2L">Starter Pool (₹2L)</option>
                    <option value="₹5L">Silver Pool (₹5L)</option>
                    <option value="₹10L">Gold Pool (₹10L)</option>
                    <option value="₹25L">Platinum Pool (₹25L)</option>
                    <option value="Custom">Custom / Business Demo</option>
                  </select>
                </div>
                <textarea
                  rows={3}
                  placeholder="Any questions or preferred callback time..."
                  value={enquiry.message}
                  onChange={(e) => setEnquiry({ ...enquiry, message: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-hidden"
                />
                <button
                  type="submit"
                  disabled={enquiring}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-900 transition shadow-sm disabled:opacity-50"
                >
                  <MessageSquare className="h-4 w-4" />
                  {enquiring ? 'Submitting...' : 'Submit Enquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section id="workflow" className="w-full px-6 pb-16 sm:px-12 lg:px-16 xl:px-20">
        <div className="rounded-3xl bg-[linear-gradient(135deg,#091512,#12382d)] p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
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
            className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-[#f5c558] px-6 py-3.5 text-sm font-bold text-slate-950 hover:bg-amber-300 transition shadow-lg"
          >
            Launch ChitFlow Pro
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        ChitFlow Pro • Executive Chit Fund &amp; Auction Management Platform
      </footer>
      <IntelligenceAssistant mode="public" />
    </div>
  );
}
