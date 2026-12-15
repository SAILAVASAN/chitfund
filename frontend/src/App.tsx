import { useCallback, useEffect, useState } from 'react';
import { Layout, type NavTab } from './components/Layout';
import { api, clearStoredSession, getStoredSession } from './lib/api';
import type {
  Auction,
  AuthUser,
  AutomationLog,
  AutomationRule,
  ChitGroup,
  Installment,
  Member,
  NotificationDispatch,
  OverviewData,
  PaymentLink,
} from './types/chitfund';
import { AuctionsView } from './views/AuctionsView';
import { AutomationView } from './views/AutomationView';
import { GroupsView } from './views/GroupsView';
import { LandingView } from './views/LandingView';
import { LoginView } from './views/LoginView';
import { MemberPortalView } from './views/MemberPortalView';
import { MembersView } from './views/MembersView';
import { OverviewView } from './views/OverviewView';
import { PaymentsView } from './views/PaymentsView';
import { SettingsView } from './views/SettingsView';
import { SignedOutView } from './views/SignedOutView';
import { MemberSetupView } from './views/MemberSetupView';

export function App() {
  const setupMatch = window.location.pathname.match(/^\/setup\/([^/]+)$/);
  if (setupMatch?.[1]) {
    return (
      <MemberSetupView
        token={setupMatch[1]}
        onComplete={() => {
          window.history.replaceState({}, '', '/');
          window.location.reload();
        }}
      />
    );
  }

  const [user, setUser] = useState<AuthUser | null>(() => getStoredSession()?.user ?? null);
  const [signedOut, setSignedOut] = useState(false);
  const [showLogin, setShowLogin] = useState(() => window.location.pathname === '/login');
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [runningAutomation, setRunningAutomation] = useState(false);

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [groups, setGroups] = useState<ChitGroup[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [logs, setLogs] = useState<AutomationLog[]>([]);
  const [dispatches, setDispatches] = useState<NotificationDispatch[]>([]);
  const [paymentLinks, setPaymentLinks] = useState<PaymentLink[]>([]);

  const loadAll = useCallback(async () => {
    if (!user || user.role === 'MEMBER') {
      setLoading(false);
      return;
    }
    try {
      setError('');
      const [ov, grps, mems, aucs, insts, rls, lgs, disps, pls] = await Promise.all([
        api.getOverview(),
        api.getGroups(),
        api.getMembers(),
        api.getAuctions(),
        api.getInstallments(),
        api.getAutomationRules(),
        api.getAutomationLogs(),
        api.getDispatches(),
        api.getPaymentLinks(),
      ]);
      setOverview(ov);
      setGroups(grps);
      setMembers(mems);
      setAuctions(aucs);
      setInstallments(insts);
      setRules(rls);
      setLogs(lgs);
      setDispatches(disps);
      setPaymentLinks(pls);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to connect to ChitFund API';
      if (msg.toLowerCase().includes('auth') || msg.toLowerCase().includes('session')) {
        setUser(null);
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const onPopState = () => {
      setShowLogin(window.location.pathname === '/login');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function handleLogout() {
    clearStoredSession();
    setUser(null);
    setSignedOut(true);
  }

  async function handleRunAutomation() {
    setRunningAutomation(true);
    try {
      const res = await api.runAutomationNow();
      const summary = res.results.map((r) => r.message).join(' • ');
      setToast(summary || 'Automation cycle completed.');
      setTimeout(() => setToast(''), 5000);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Automation cycle failed');
    } finally {
      setRunningAutomation(false);
    }
  }

  if (!user) {
    if (signedOut) {
      return (
        <SignedOutView
          onSignInAgain={() => {
            setSignedOut(false);
            setShowLogin(true);
            window.history.replaceState({}, '', '/login');
          }}
          onBackHome={() => {
            setSignedOut(false);
            setShowLogin(false);
            window.history.replaceState({}, '', '/');
          }}
        />
      );
    }
    if (!showLogin) {
      return (
        <LandingView
          onOpenLogin={() => {
            setShowLogin(true);
            window.history.pushState({}, '', '/login');
          }}
        />
      );
    }
    return (
      <LoginView
        onBack={() => {
          setShowLogin(false);
          window.history.pushState({}, '', '/');
        }}
        onLogin={(loggedInUser) => {
          setLoading(true);
          setSignedOut(false);
          setUser(loggedInUser);
          window.history.replaceState({}, '', '/');
        }}
      />
    );
  }

  if (user.role === 'MEMBER') {
    return <MemberPortalView user={user} onLogout={handleLogout} />;
  }

  return (
    <Layout
      user={user}
      onLogout={handleLogout}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onRunAutomation={handleRunAutomation}
      runningAutomation={runningAutomation}
    >
      {toast && (
        <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          {toast}
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={loadAll} className="underline hover:text-rose-900">
            Retry
          </button>
        </div>
      )}

      {loading || !overview ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-white border border-slate-200" />
          ))}
        </div>
      ) : (
        <>
          {activeTab === 'overview' && <OverviewView data={overview} onNavigate={setActiveTab} />}
          {activeTab === 'groups' && <GroupsView groups={groups} members={members} onRefresh={loadAll} />}
          {activeTab === 'auctions' && (
            <AuctionsView auctions={auctions} userRole={user.role} onRefresh={loadAll} />
          )}
          {activeTab === 'payments' && <PaymentsView installments={installments} onRefresh={loadAll} />}
          {activeTab === 'members' && <MembersView members={members} onRefresh={loadAll} />}
          {activeTab === 'automation' && (
            <AutomationView
              rules={rules}
              logs={logs}
              dispatches={dispatches}
              paymentLinks={paymentLinks}
              running={runningAutomation}
              onRunNow={handleRunAutomation}
              onRefresh={loadAll}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsView userRole={user.role} onNavigate={setActiveTab} />
          )}
        </>
      )}
    </Layout>
  );
}

export default App;
