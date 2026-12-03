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
  ShieldCheck,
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

const NAV_ITEMS: Array<{ id: NavTab; label: string; subtitle: string; icon: typeof LayoutDashboard; badge?: string }> = [
  { id: 'overview', label: 'Overview', subtitle: 'Real-time chit pools, collections & auction summary', icon: LayoutDashboard },
  { id: 'groups', label: 'Chit Groups', subtitle: 'Manage schemes, cycles & member enrollments', icon: Layers },
  { id: 'auctions', label: 'Live Auctions', subtitle: 'Reverse bidding, dividends & surety payouts', icon: Gavel, badge: 'LIVE' },
  { id: 'payments', label: 'Collections & Ledger', subtitle: 'Track dues, UPI links & PDF receipts', icon: ReceiptIndianRupee },
  { id: 'members', label: 'Members & KYC', subtitle: 'Directory, PAN verification & credit scores', icon: Users },
  { id: 'automation', label: 'Automation', subtitle: 'Scheduled penalties, WhatsApp & UPI webhooks', icon: Bot },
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

  const initials = user.name
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200 text-slate-700">
      <div>
        <div className="h-16 flex items-center gap-3 px-5 border-b border-slate-200">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm shadow-indigo-600/20">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-base font-bold tracking-tight text-slate-900">
              ChitFlow <span className="text-indigo-600">Pro</span>
            </div>
            <div className="text-[11px] font-medium text-slate-500">Business &amp; Auction Suite</div>
          </div>
        </div>

        <div className="px-4 pt-5">
          <div className="px-2.5 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Main Menu
          </div>
          <nav className="space-y-1">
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
                className={`w-full flex items-center justify-between rounded-lg px-3 py-2.5 text-[13px] font-semibold transition-all ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 border-l-3 border-indigo-600'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border-l-3 border-transparent'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                  {item.label}
                </span>
                {item.badge && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wider ${
                      active ? 'bg-indigo-600 text-white' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
          </nav>
        </div>
      </div>

      <div className="m-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 mb-1.5">
          <Activity className="h-3.5 w-3.5 animate-pulse" />
          Auto-Engine Running
        </div>
        <p className="text-[11px] text-slate-600 leading-relaxed mb-3">
          Late fees, WhatsApp reminders &amp; cycle dues are automated.
        </p>
        {user.role === 'ADMIN' && (
          <button
            onClick={onRunAutomation}
            disabled={runningAutomation}
            className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition disabled:opacity-50 shadow-2xs"
          >
            {runningAutomation ? 'Running...' : 'Run Automation Now'}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-slate-900 flex overflow-x-hidden">
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-68 h-full">{sidebarContent}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 flex items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-7">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 leading-tight truncate">
                {currentNav?.label}
              </h1>
              <p className="hidden sm:block text-[11px] text-slate-500 truncate">
                {currentNav?.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => onTabChange('auctions')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition shadow-xs"
            >
              <Gavel className="h-3.5 w-3.5" />
              Open Auction Room
            </button>

            <button
              onClick={() => setShowGuide(true)}
              title="Quick Guide"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              <HelpCircle className="h-3.5 w-3.5 text-slate-500" />
              <span className="hidden md:inline">Help</span>
            </button>

            <div className="h-6 w-px bg-slate-200 hidden sm:block" />

            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                {initials}
              </div>
              <div className="hidden md:block leading-tight">
                <div className="text-xs font-semibold text-slate-900">{user.name.split(' (')[0]}</div>
                <div className="text-[10px] font-medium text-slate-500">{user.role}</div>
              </div>
              <button
                onClick={onLogout}
                title="Sign Out"
                className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-7 max-w-full">{children}</main>
      </div>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-indigo-600" />
                <h3 className="font-display text-lg font-bold text-slate-900">Quick Start Guide</h3>
              </div>
              <button onClick={() => setShowGuide(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <span className="font-bold text-slate-900">1. Chit Groups:</span> Create a new chit scheme, set commission &amp; grace days, and enroll members. Cycle 1 opens automatically.
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <span className="font-bold text-slate-900">2. Live Auctions:</span> Place bids, preview dividends in real time, settle the cycle, and verify guarantor surety before payout.
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <span className="font-bold text-slate-900">3. Collections &amp; UPI Links:</span> Collect payments in 1 click, send WhatsApp UPI links, download PDF receipts, or export CSV registers.
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <span className="font-bold text-slate-900">4. Member Self-Service:</span> Sign out and choose <strong>Member Portal</strong> on the login screen to preview how members bid and pay from their phone.
              </div>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setShowGuide(false)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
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
