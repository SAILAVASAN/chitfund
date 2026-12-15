import type { AuthUser } from '../types/chitfund';

const API_BASE = '/api';
const TOKEN_KEY = 'chitflow_token';
const USER_KEY = 'chitflow_user';

export function getStoredSession(): { token: string; user: AuthUser } | null {
  const token = localStorage.getItem(TOKEN_KEY);
  const rawUser = localStorage.getItem(USER_KEY);
  if (!token || !rawUser) return null;
  try {
    return { token, user: JSON.parse(rawUser) as AuthUser };
  } catch {
    return null;
  }
}

export function setStoredSession(token: string, user: AuthUser): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearStoredSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const session = getStoredSession();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options?.headers as Record<string, string> | undefined),
  };
  if (session?.token) {
    headers.Authorization = `Bearer ${session.token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const responseText = await res.text();
  let body: { success?: boolean; data?: T; error?: { message?: string } };
  try {
    body = JSON.parse(responseText) as typeof body;
  } catch {
    throw new Error(
      res.status >= 500
        ? 'ChitFlow server is unavailable. Please try again.'
        : 'Unexpected response from ChitFlow server. Please refresh and sign in again.',
    );
  }
  if (res.status === 401) {
    clearStoredSession();
  }
  if (!res.ok || !body.success) {
    throw new Error(body?.error?.message ?? 'Request failed');
  }
  return body.data as T;
}

export const api = {
  requestPasswordReset: (email: string) =>
    request<{ message: string; reset_token?: string; expires_in_minutes?: number }>('/auth/password-reset/request', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  login: (email: string, password: string) =>
    request<{ token: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  getOverview: () => request<import('../types/chitfund').OverviewData>('/analytics/overview'),
  getGroups: () => request<import('../types/chitfund').ChitGroup[]>('/groups'),
  createGroup: (payload: Record<string, unknown>) =>
    request<import('../types/chitfund').ChitGroup>('/groups', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  enrollMember: (groupId: number, memberId: number) =>
    request(`/groups/${groupId}/enroll`, {
      method: 'POST',
      body: JSON.stringify({ member_id: memberId }),
    }),
  getMembers: () => request<import('../types/chitfund').Member[]>('/members'),
  createMember: (payload: Record<string, unknown>) =>
    request<import('../types/chitfund').Member>('/members', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateMemberKyc: (id: number, kyc_status: string) =>
    request<import('../types/chitfund').Member>(`/members/${id}/kyc`, {
      method: 'PATCH',
      body: JSON.stringify({ kyc_status }),
    }),
  getAuctions: (groupId?: number) =>
    request<import('../types/chitfund').Auction[]>(groupId ? `/auctions?groupId=${groupId}` : '/auctions'),
  placeBid: (auctionId: number, member_id: number, bid_discount: number) =>
    request<import('../types/chitfund').Auction>(`/auctions/${auctionId}/bids`, {
      method: 'POST',
      body: JSON.stringify({ member_id, bid_discount }),
    }),
  settleAuction: (auctionId: number) =>
    request(`/auctions/${auctionId}/settle`, { method: 'POST' }),
  verifySurety: (auctionId: number, surety_name: string, surety_phone: string) =>
    request(`/auctions/${auctionId}/surety`, {
      method: 'POST',
      body: JSON.stringify({ surety_name, surety_phone }),
    }),
  disbursePayout: (auctionId: number) =>
    request(`/auctions/${auctionId}/disburse`, { method: 'POST' }),
  getInstallments: (status?: string) =>
    request<import('../types/chitfund').Installment[]>(
      status && status !== 'ALL' ? `/payments?status=${status}` : '/payments',
    ),
  recordPayment: (installmentId: number, payment_method: string) =>
    request(`/payments/${installmentId}/pay`, {
      method: 'POST',
      body: JSON.stringify({ payment_method }),
    }),
  getAutomationRules: () => request<import('../types/chitfund').AutomationRule[]>('/automation/rules'),
  getAutomationLogs: () => request<import('../types/chitfund').AutomationLog[]>('/automation/logs'),
  toggleAutomationRule: (ruleKey: string, enabled: boolean) =>
    request<import('../types/chitfund').AutomationRule>(`/automation/rules/${ruleKey}`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled }),
    }),
  runAutomationNow: () =>
    request<{ executed_at: string; results: Array<{ rule_key: string; affected: number; message: string }> }>(
      '/automation/run',
      { method: 'POST' },
    ),
  getPaymentLinks: () => request<import('../types/chitfund').PaymentLink[]>('/integrations/payment-links'),
  getDispatches: () => request<import('../types/chitfund').NotificationDispatch[]>('/integrations/dispatches'),
  sendPaymentReminder: (installmentId: number, channel: 'WHATSAPP' | 'SMS' = 'WHATSAPP') =>
    request<{ dispatch: import('../types/chitfund').NotificationDispatch; link: import('../types/chitfund').PaymentLink }>(
      `/integrations/payment-links/${installmentId}`,
      {
        method: 'POST',
        body: JSON.stringify({ channel, send: true }),
      },
    ),
  simulateUpiWebhook: (link_code: string) =>
    request<{ link_code: string; gateway_ref: string; receipt_no: string; paid_amount: number }>(
      '/integrations/webhooks/upi/simulate',
      {
        method: 'POST',
        body: JSON.stringify({ link_code }),
      },
    ),
  getPortalOverview: () => request<import('../types/chitfund').MemberPortalData>('/portal/me'),
  placeMemberBid: (auctionId: number, bid_discount: number) =>
    request(`/portal/auctions/${auctionId}/bid`, {
      method: 'POST',
      body: JSON.stringify({ bid_discount }),
    }),
  createMemberPayLink: (installmentId: number) =>
    request<import('../types/chitfund').PaymentLink>(`/portal/installments/${installmentId}/pay-link`, {
      method: 'POST',
    }),
  simulateMemberPayLink: (link_code: string) =>
    request<{ link_code: string; gateway_ref: string; receipt_no: string; paid_amount: number }>(
      '/portal/pay-link/simulate',
      {
        method: 'POST',
        body: JSON.stringify({ link_code }),
      },
    ),
  chatWithIntelligence: (message: string) =>
    request<{ reply: string; suggestions: string[]; mode: 'MEMBER' | 'OPERATIONS' | 'COLLECTION' }>('/intelligence/chat', {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
  chatPublicIntelligence: (message: string) =>
    request<{ reply: string; suggestions: string[]; mode: 'PUBLIC' }>('/intelligence/public', {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
  inviteMember: (id: number) =>
    request<{ member_id: number; member_name: string; phone: string; email: string; setup_url: string; setup_token?: string; expires_in_minutes: number; email_status: 'SENT' | 'DELIVERED' | 'BOUNCED' | 'SANDBOX' | 'FAILED'; message: string }>(`/members/${id}/invite`, {
      method: 'POST',
    }),
  getAccounts: () =>
    request<Array<import('../types/chitfund').AuthUser & { created_at?: string }>>('/auth/accounts'),
  createAccount: (payload: { name: string; email: string; password: string; role: 'ADMIN' | 'STAFF' }) =>
    request<import('../types/chitfund').AuthUser>('/auth/accounts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  submitEnquiry: (payload: {
    full_name: string;
    phone: string;
    email?: string;
    preferred_chit_value: string;
    message?: string;
  }) =>
    request<import('../types/chitfund').Enquiry>('/enquiries', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getEnquiries: () => request<import('../types/chitfund').Enquiry[]>('/enquiries'),
  updateEnquiryStatus: (id: number, status: 'NEW' | 'CONTACTED' | 'CONVERTED') =>
    request<import('../types/chitfund').Enquiry>(`/enquiries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactINR(amount: number): string {
  if (amount >= 10_000_000) return `₹${(amount / 10_000_000).toFixed(2)} Cr`;
  if (amount >= 100_000) return `₹${(amount / 100_000).toFixed(2)} L`;
  return formatINR(amount);
}
