import { getDb } from '../../db/database.js';

export interface AuctionDetailRow {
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
  auction_day: number;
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
}

export class AuctionsRepository {
  findAll(groupId?: number): AuctionDetailRow[] {
    const db = getDb();
    const where = groupId ? 'WHERE a.group_id = ?' : '';
    const stmt = db.prepare(`
      SELECT a.*,
             g.name AS group_name, g.code AS group_code, g.chit_value, g.monthly_installment,
             g.total_members, g.duration_months, g.commission_rate, g.min_bid_percent,
             g.max_bid_percent, g.auction_day,
             m.full_name AS winner_name
      FROM auctions a
      JOIN chit_groups g ON g.id = a.group_id
      LEFT JOIN members m ON m.id = a.winner_member_id
      ${where}
      ORDER BY CASE a.status WHEN 'OPEN' THEN 0 WHEN 'SCHEDULED' THEN 1 ELSE 2 END, a.auction_date DESC, a.cycle_number DESC
    `);
    return (groupId ? stmt.all(groupId) : stmt.all()) as unknown as AuctionDetailRow[];
  }

  findById(id: number): AuctionDetailRow | undefined {
    const db = getDb();
    return db.prepare(`
      SELECT a.*,
             g.name AS group_name, g.code AS group_code, g.chit_value, g.monthly_installment,
             g.total_members, g.duration_months, g.commission_rate, g.min_bid_percent,
             g.max_bid_percent, g.auction_day,
             m.full_name AS winner_name
      FROM auctions a
      JOIN chit_groups g ON g.id = a.group_id
      LEFT JOIN members m ON m.id = a.winner_member_id
      WHERE a.id = ?
    `).get(id) as unknown as AuctionDetailRow | undefined;
  }

  findBids(auctionId: number) {
    const db = getDb();
    return db.prepare(`
      SELECT b.id, b.auction_id, b.member_id, b.bid_discount, b.created_at,
             m.full_name AS member_name, gm.ticket_number
      FROM auction_bids b
      JOIN members m ON m.id = b.member_id
      JOIN auctions a ON a.id = b.auction_id
      LEFT JOIN group_members gm ON gm.group_id = a.group_id AND gm.member_id = b.member_id
      WHERE b.auction_id = ?
      ORDER BY b.bid_discount DESC, b.id DESC
    `).all(auctionId);
  }

  findEligibleMembers(groupId: number) {
    const db = getDb();
    return db.prepare(`
      SELECT m.id, m.full_name, gm.ticket_number, m.reliability_score
      FROM group_members gm
      JOIN members m ON m.id = gm.member_id
      WHERE gm.group_id = ? AND gm.has_won = 0
      ORDER BY gm.ticket_number ASC
    `).all(groupId) as Array<{ id: number; full_name: string; ticket_number: number; reliability_score: number }>;
  }
}
