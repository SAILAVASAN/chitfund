export type UserRole = 'ADMIN' | 'STAFF' | 'MEMBER';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  member_id?: number | null;
}

export interface OverviewData {
  kpis: {
    total_aum: number;
    active_groups: number;
    total_groups: number;
    total_members: number;
    verified_kyc: number;
    total_collected: number;
    pending_dues: number;
    overdue_amount: number;
    collection_rate: number;
    total_commission: number;
    total_dividends_distributed: number;
  };
  monthly_trend: Array<{
    month: string;
    collected: number;
    payouts: number;
    dividends: number;
  }>;
  open_auctions: Array<{
    id: number;
    group_id: number;
    group_name: string;
    group_code: string;
    cycle_number: number;
    auction_date: string;
    chit_value: number;
    bid_discount: number;
    winner_payout: number;
  }>;
  recent_automation_logs: AutomationLog[];
}

export interface ChitGroup {
  id: number;
  name: string;
  code: string;
  chit_value: number;
  monthly_installment: number;
  total_members: number;
  duration_months: number;
  current_cycle: number;
  commission_rate: number;
  min_bid_percent: number;
  max_bid_percent: number;
  auction_day: number;
  grace_days: number;
  late_fee_percent: number;
  status: 'ACTIVE' | 'COMPLETED' | 'UPCOMING';
  start_date: string;
  enrolled_members: number;
}

export interface Member {
  id: number;
  full_name: string;
  phone: string;
  email: string;
  kyc_status: 'VERIFIED' | 'PENDING' | 'REJECTED';
  pan_number: string | null;
  reliability_score: number;
  address: string | null;
  active_groups: number;
  pending_dues: number;
  last_invite_status?: 'SENT' | 'DELIVERED' | 'BOUNCED' | 'SANDBOX' | 'FAILED' | null;
  last_invite_at?: string | null;
}

export interface AuctionBid {
  id: number;
  auction_id: number;
  member_id: number;
  bid_discount: number;
  created_at: string;
  member_name: string;
  ticket_number: number | null;
}

export interface EligibleMember {
  id: number;
  full_name: string;
  ticket_number: number;
  reliability_score: number;
}

export interface Auction {
  id: number;
  group_id: number;
  group_name: string;
  group_code: string;
  chit_value: number;
  monthly_installment: number;
  total_members: number;
  duration_months: number;
  commission_rate: number;
  min_bid_percent: number;
  max_bid_percent: number;
  cycle_number: number;
  auction_date: string;
  status: 'SCHEDULED' | 'OPEN' | 'SETTLED';
  winner_member_id: number | null;
  winner_name: string | null;
  bid_discount: number;
  foreman_commission: number;
  dividend_pool: number;
  dividend_per_member: number;
  winner_payout: number;
  settled_at: string | null;
  payout_status: 'PENDING_SURETY' | 'SURETY_VERIFIED' | 'DISBURSED';
  surety_name: string | null;
  surety_phone: string | null;
  disbursed_at: string | null;
  bids: AuctionBid[];
  eligible_members: EligibleMember[];
}

export interface Installment {
  id: number;
  group_id: number;
  group_name: string;
  group_code: string;
  member_id: number;
  member_name: string;
  member_phone: string;
  cycle_number: number;
  base_amount: number;
  dividend_deduction: number;
  penalty_amount: number;
  net_payable: number;
  due_date: string;
  paid_amount: number;
  paid_at: string | null;
  payment_method: string | null;
  receipt_no: string | null;
  status: 'PAID' | 'PENDING' | 'OVERDUE';
}

export interface AutomationRule {
  id: number;
  rule_key: string;
  name: string;
  description: string;
  enabled: number;
  config_json: string;
  last_run_at: string | null;
  run_count: number;
}

export interface AutomationLog {
  id: number;
  rule_key: string;
  action_type: string;
  target_summary: string;
  status: 'SUCCESS' | 'SKIPPED' | 'FAILED';
  details: string | null;
  created_at: string;
}

export interface PaymentLink {
  id: number;
  installment_id: number;
  link_code: string;
  upi_uri: string;
  short_url: string;
  amount: number;
  status: 'ACTIVE' | 'PAID' | 'EXPIRED';
  gateway_ref: string | null;
  paid_at: string | null;
  created_at: string;
  cycle_number?: number;
  installment_status?: string;
  member_name?: string;
  group_name?: string;
}

export interface NotificationDispatch {
  id: number;
  installment_id: number | null;
  member_id: number;
  member_name: string;
  channel: 'WHATSAPP' | 'SMS';
  recipient_phone: string;
  message_body: string;
  payment_link_url: string | null;
  provider_mode: 'LIVE' | 'SANDBOX';
  delivery_status: 'SENT' | 'DELIVERED' | 'FAILED';
  created_at: string;
}

export interface MemberPortalData {
  member: Member;
  summary: {
    total_paid: number;
    total_dividend_saved: number;
    pending_dues: number;
    enrolled_groups: number;
  };
  groups: Array<
    ChitGroup & {
      ticket_number: number;
      has_won: number;
      won_cycle: number | null;
    }
  >;
  open_auctions: Array<{
    id: number;
    group_id: number;
    group_name: string;
    group_code: string;
    cycle_number: number;
    auction_date: string;
    chit_value: number;
    total_members: number;
    commission_rate: number;
    min_bid_percent: number;
    max_bid_percent: number;
    bid_discount: number;
    winner_payout: number;
    ticket_number: number;
    has_won: number;
  }>;
  installments: Installment[];
}

export interface Enquiry {
  id: number;
  full_name: string;
  phone: string;
  email: string | null;
  preferred_chit_value: string;
  message: string | null;
  status: 'NEW' | 'CONTACTED' | 'CONVERTED';
  created_at: string;
}
