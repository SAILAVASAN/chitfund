import {
  Activity,
  Bot,
  Gavel,
  HelpCircle,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptIndianRupee,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { AuthUser } from '../types/chitfund';

export type NavTab = 'overview' | 'groups' | 'auctions' | 'payments' | 'members' | 'automation';

interface LayoutProps {
  user: AuthUser;
  onLogout: () => void;
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onRunAutomation: () => Promise<void>;
  runningAutomation: boolean;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard; badge?: string }> = [
  { id: 'overview', label: 'Executive Overview', icon: LayoutDashboard },
  { id: 'groups', label: 'Chit Groups', icon: Layers },
  { id: 'auctions', label: 'Live Auctions', icon: Gavel, badge: 'LIVE' },
  { id: 'payments', label: 'Collections & Ledger', icon: ReceiptIndianRupee },
  { id: 'members', label: 'Members & KYC', icon: Users },
  { id: 'automation', label: 'Automation Center', icon: Bot },
];

export function Layout({
  user,
  onLogout,
  activeTab,
  onTabChange,
  onRunAutomation,
  runningAutomation,
  children,
}: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-slate-900/95 border-r border-slate-800/80 px-4 py-6">
      <div>
        <div className="flex items-center gap-3 px-2 mb-8">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-slate-950 shadow-lg shadow-emerald-500/20">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-lg font-bold tracking-tight text-white">
              ChitFlow <span className="text-emerald-400">Pro</span>
            </div>
            <div className="text-[11px] font-medium text-slate-400">Wealth & Auction OS</div>
          </div>
        </div>

        <nav className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onTabChange(item.id);
                  setMobileOpen(false);
                }}
                className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? 'bg-gradient-to-r from-emerald-500/15 to-cyan-500/10 text-emerald-300 border border-emerald-500/30 shadow-sm'
                    : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${active ? 'text-emerald-400' : 'text-slate-400'}`} />
                  {item.label}
                </span>
                {item.badge && (
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-300">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 mb-1.5">
          <Activity className="h-3.5 w-3.5 animate-pulse" />
          Auto-Engine Active
        </div>
        <p className="text-xs text-slate-400 leading-relaxed mb-3">
          Grace penalties, WhatsApp/SMS reminders & dividend cycles run automatically.
        </p>
        {user.role === 'ADMIN' && (
          <button
            onClick={onRunAutomation}
            disabled={runningAutomation}
            className="w-full rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition disabled:opacity-50"
          >
            {runningAutomation ? 'Running Cycle...' : 'Run Automation Now'}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-72 h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md px-5 py-3.5 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden rounded-lg border border-slate-800 p-2 text-slate-300 hover:bg-slate-800"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div>
              <h1 className="font-display text-lg font-bold text-white capitalize">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden md:flex items-center gap-1.5 mr-1">
              <button
                onClick={() => onTabChange('auctions')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition"
              >
                <Gavel className="h-3.5 w-3.5" />
                Live Auction
              </button>
              <button
                onClick={() => onTabChange('payments')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 transition"
              >
                <ReceiptIndianRupee className="h-3.5 w-3.5" />
                Collect Dues
              </button>
            </div>
            <button
              onClick={() => setShowGuide(true)}
              title="Quick Guide"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              <HelpCircle className="h-3.5 w-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Guide</span>
            </button>
            <div className="hidden xl:flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              {user.name} ({user.role})
            </div>
            <button
              onClick={onLogout}
              title="Sign Out"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 lg:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-emerald-400" />
                <h3 className="font-display text-lg font-bold text-white">Quick Start Guide</h3>
              </div>
              <button onClick={() => setShowGuide(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                <span className="font-bold text-emerald-300">1. Chit Groups:</span> Create a new chit scheme, set commission & grace days, and enroll members. Cycle 1 opens automatically.
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                <span className="font-bold text-cyan-300">2. Live Auctions:</span> Place bids, preview dividends in real time, settle the cycle (auto-generates next month&apos;s dues), and verify guarantor surety before payout.
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                <span className="font-bold text-amber-300">3. Collections & UPI Links:</span> Collect payments in 1 click, send WhatsApp UPI links, download PDF receipts, or export CSV registers.
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                <span className="font-bold text-violet-300">4. Member Self-Service:</span> Sign out and choose <strong>Member</strong> on the login screen to preview how members bid and pay from their phone.
              </div>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setShowGuide(false)}
                className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
