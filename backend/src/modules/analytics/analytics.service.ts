import { getDb } from '../../db/database.js';

export class AnalyticsService {
  getOverview() {
    const db = getDb();

    const groupStats = db
      .prepare(`
        SELECT
          COUNT(*) AS total_groups,
          SUM(CASE WHEN status = 'ACTIVE' THEN 1 ELSE 0 END) AS active_groups,
          COALESCE(SUM(CASE WHEN status = 'ACTIVE' THEN chit_value ELSE 0 END), 0) AS total_aum
        FROM chit_groups
      `)
      .get() as { total_groups: number; active_groups: number; total_aum: number };

    const memberStats = db
      .prepare(`
        SELECT
          COUNT(*) AS total_members,
          SUM(CASE WHEN kyc_status = 'VERIFIED' THEN 1 ELSE 0 END) AS verified_kyc
        FROM members
      `)
      .get() as { total_members: number; verified_kyc: number };

    const paymentStats = db
      .prepare(`
        SELECT
          COALESCE(SUM(paid_amount), 0) AS total_collected,
          COALESCE(SUM(CASE WHEN status != 'PAID' THEN net_payable - paid_amount ELSE 0 END), 0) AS pending_dues,
          COALESCE(SUM(CASE WHEN status = 'OVERDUE' THEN net_payable - paid_amount ELSE 0 END), 0) AS overdue_amount,
          COUNT(*) AS total_installments,
          SUM(CASE WHEN status = 'PAID' THEN 1 ELSE 0 END) AS paid_installments
        FROM installments
      `)
      .get() as {
        total_collected: number;
        pending_dues: number;
        overdue_amount: number;
        total_installments: number;
        paid_installments: number;
      };

    const commissionStats = db
      .prepare(`
        SELECT
          COALESCE(SUM(foreman_commission), 0) AS total_commission,
          COALESCE(SUM(dividend_pool), 0) AS total_dividends_distributed
        FROM auctions
        WHERE status = 'SETTLED'
      `)
      .get() as { total_commission: number; total_dividends_distributed: number };

    const collectionRate =
      paymentStats.total_installments > 0
        ? Math.round((paymentStats.paid_installments / paymentStats.total_installments) * 100)
        : 100;

    const monthlyTrend = [
      { month: 'Jul', collected: 480000, payouts: 750000, dividends: 200000 },
      { month: 'Aug', collected: 540000, payouts: 790000, dividends: 160000 },
      { month: 'Sep', collected: 890000, payouts: 1185000, dividends: 240000 },
      { month: 'Oct', collected: 1420000, payouts: 3100000, dividends: 700000 },
      { month: 'Nov', collected: 1580000, payouts: 3240000, dividends: 560000 },
      { month: 'Dec', collected: paymentStats.total_collected, payouts: 3370000, dividends: 430000 },
    ];

    const openAuctions = db
      .prepare(`
        SELECT a.id, a.group_id, g.name AS group_name, g.code AS group_code,
               a.cycle_number, a.auction_date, g.chit_value, a.bid_discount, a.winner_payout
        FROM auctions a
        JOIN chit_groups g ON g.id = a.group_id
        WHERE a.status = 'OPEN'
        ORDER BY a.auction_date ASC
      `)
      .all();

    const recentLogs = db
      .prepare('SELECT * FROM automation_logs ORDER BY id DESC LIMIT 6')
      .all();

    return {
      kpis: {
        total_aum: groupStats.total_aum,
        active_groups: groupStats.active_groups,
        total_groups: groupStats.total_groups,
        total_members: memberStats.total_members,
        verified_kyc: memberStats.verified_kyc,
        total_collected: paymentStats.total_collected,
        pending_dues: paymentStats.pending_dues,
        overdue_amount: paymentStats.overdue_amount,
        collection_rate: collectionRate,
        total_commission: commissionStats.total_commission,
        total_dividends_distributed: commissionStats.total_dividends_distributed,
      },
      monthly_trend: monthlyTrend,
      open_auctions: openAuctions,
      recent_automation_logs: recentLogs,
    };
  }
}
