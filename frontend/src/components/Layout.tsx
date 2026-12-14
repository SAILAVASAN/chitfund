import {
  Activity,
  Bot,
  CircleDollarSign,
  Gavel,
  HelpCircle,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  UserRoundCheck,
  UsersRound,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { AuthUser } from '../types/chitfund';
import { IntelligenceAssistant } from './IntelligenceAssistant';

export type NavTab = 'overview' | 'groups' | 'auctions' | 'payments' | 'members' | 'automation' | 'settings';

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
  { id: 'overview', label: 'Overview', subtitle: 'Portfolio performance and daily operations', icon: LayoutDashboard },
  { id: 'groups', label: 'Chit Groups', subtitle: 'Schemes, cycles and member enrolments', icon: Landmark },
  { id: 'auctions', label: 'Live Auctions', subtitle: 'Reverse bids, payouts and surety status', icon: Gavel, badge: 'LIVE' },
  { id: 'payments', label: 'Collections & Ledger', subtitle: 'Collections, dues, UPI links and receipts', icon: CircleDollarSign },
  { id: 'members', label: 'Members & KYC', subtitle: 'Directory, verification and reliability', icon: UsersRound },
  { id: 'automation', label: 'Automation', subtitle: 'Rules, reminders and payment reconciliation', icon: Bot },
  { id: 'settings', label: 'Settings & Team', subtitle: 'Create agent/admin logins & role access', icon: Settings },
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
    <div className="flex h-full flex-col justify-between border-r border-slate-200/90 bg-[#fbfcfb] text-slate-700">
      <div>
        <div className="flex h-20 items-center gap-3 px-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-950 text-amber-300 shadow-[0_8px_20px_rgba(6,78,59,.16)]">
            <Landmark className="h-5 w-5" strokeWidth={1.8} />
          </div>
          <div className="min-w-0">
            <div className="font-display truncate text-[17px] font-bold tracking-tight text-slate-950">
              ChitFlow <span className="text-emerald-700">Pro</span>
            </div>
            <div className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">Chit fund suite</div>
          </div>
        </div>

        <div className="mx-5 h-px bg-slate-200/80" />

        <div className="px-3 pt-5">
          <div className="mb-2 px-3 text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">Workspace</div>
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
                  className={`group w-full rounded-xl px-3 py-3 text-left transition-all duration-200 ${
                    active
                      ? 'bg-emerald-50 text-emerald-900 shadow-[inset_0_0_0_1px_rgba(16,185,129,.10)]'
                      : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-950'
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-3">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${active ? 'bg-emerald-800 text-white shadow-sm' : 'text-slate-400 group-hover:bg-white group-hover:text-slate-700 group-hover:shadow-sm'}`}>
                        <Icon className="h-4 w-4" strokeWidth={1.8} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[12px] font-bold">{item.label}</span>
                        <span className="mt-0.5 block truncate text-[9px] font-medium text-slate-400">{item.subtitle}</span>
                      </span>
                    </span>
                    {item.badge && (
                      <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[8px] font-bold tracking-[.12em] ${active ? 'bg-amber-100 text-amber-800' : 'border border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
                        {item.badge}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="m-3 rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-4">
        <div className="flex items-center gap-2 text-[11px] font-bold text-emerald-800">
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" /><span className="relative h-2 w-2 rounded-full bg-emerald-500" /></span>
          Auto-engine running
        </div>
        <p className="mt-2 text-[10px] leading-4 text-slate-500">Penalties, reminders and cycle duties are monitored automatically.</p>
        {user.role === 'ADMIN' && (
          <button
            onClick={onRunAutomation}
            disabled={runningAutomation}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-3 py-2.5 text-[11px] font-bold text-white transition hover:bg-emerald-900 disabled:opacity-50"
          >
            <Activity className="h-3.5 w-3.5" />
            {runningAutomation ? 'Running cycle...' : 'Run automation'}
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
        <header className="sticky top-0 z-30 h-20 flex items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xl sm:px-6 lg:px-7">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div className="min-w-0">
              <p className="hidden text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400 sm:block">ChitFlow workspace</p>
              <h1 className="font-display truncate text-lg font-bold text-slate-950 leading-tight sm:text-xl">
                {currentNav?.label}
              </h1>
              <p className="hidden text-[10px] text-slate-500 sm:block">
                {currentNav?.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => onTabChange('auctions')}
              className="hidden items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-[11px] font-bold text-white shadow-[0_8px_18px_rgba(6,95,70,.14)] transition hover:bg-emerald-900 sm:inline-flex"
            >
              <Gavel className="h-3.5 w-3.5" /> Open auction room
            </button>

            <button
              onClick={() => setShowGuide(true)}
              title="Quick guide"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-[11px] font-bold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
            >
              <HelpCircle className="h-4 w-4 text-slate-400" />
              <span className="hidden md:inline">Help</span>
            </button>

            <div className="hidden h-8 w-px bg-slate-200 sm:block" />

            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-bold text-emerald-800 ring-4 ring-emerald-50">
                {initials}
              </div>
              <div className="hidden leading-tight md:block">
                <div className="max-w-32 truncate text-[11px] font-bold text-slate-900">{user.name.split(' (')[0]}</div>
                <div className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-400">{user.role}</div>
              </div>
              <button
                onClick={onLogout}
                title="Sign out"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="workspace-page-enter flex-1 min-w-0 max-w-full p-4 sm:p-6 lg:p-7">
          {children}
        </main>
        {user.role === 'ADMIN' && <IntelligenceAssistant />}
      </div>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-emerald-700" />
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
                className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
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
