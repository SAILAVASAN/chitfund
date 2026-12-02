import { getDb } from '../../db/database.js';

export interface ChitGroupRow {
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
  created_at: string;
  enrolled_members?: number;
}

export class GroupsRepository {
  findAll(): ChitGroupRow[] {
    const db = getDb();
    return db.prepare(`
      SELECT g.*,
        (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id) AS enrolled_members
      FROM chit_groups g
      ORDER BY CASE g.status WHEN 'ACTIVE' THEN 0 WHEN 'UPCOMING' THEN 1 ELSE 2 END, g.id DESC
    `).all() as unknown as ChitGroupRow[];
  }

  findById(id: number): ChitGroupRow | undefined {
    const db = getDb();
    return db.prepare(`
      SELECT g.*,
        (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id) AS enrolled_members
      FROM chit_groups g
      WHERE g.id = ?
    `).get(id) as unknown as ChitGroupRow | undefined;
  }

  findMembers(groupId: number) {
    const db = getDb();
    return db.prepare(`
      SELECT gm.id AS enrollment_id, gm.ticket_number, gm.has_won, gm.won_cycle, gm.joined_at,
             m.id AS member_id, m.full_name, m.phone, m.email, m.kyc_status, m.reliability_score
      FROM group_members gm
      JOIN members m ON m.id = gm.member_id
      WHERE gm.group_id = ?
      ORDER BY gm.ticket_number ASC
    `).all(groupId);
  }

  create(input: {
    name: string;
    code: string;
    chit_value: number;
    monthly_installment: number;
    total_members: number;
    duration_months: number;
    commission_rate: number;
    min_bid_percent: number;
    max_bid_percent: number;
    auction_day: number;
    grace_days: number;
    late_fee_percent: number;
    start_date: string;
  }): ChitGroupRow {
    const db = getDb();
    const res = db.prepare(`
      INSERT INTO chit_groups
        (name, code, chit_value, monthly_installment, total_members, duration_months, current_cycle, commission_rate, min_bid_percent, max_bid_percent, auction_day, grace_days, late_fee_percent, status, start_date)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?)
    `).run(
      input.name,
      input.code,
      input.chit_value,
      input.monthly_installment,
      input.total_members,
      input.duration_months,
      input.commission_rate,
      input.min_bid_percent,
      input.max_bid_percent,
      input.auction_day,
      input.grace_days,
      input.late_fee_percent,
      input.start_date,
    );

    const groupId = Number(res.lastInsertRowid);
    // Automatically open Cycle 1 auction for the new group
    const start = new Date(input.start_date);
    const auctionDate = new Date(start.getFullYear(), start.getMonth(), input.auction_day)
      .toISOString()
      .slice(0, 10);

    db.prepare(`
      INSERT INTO auctions (group_id, cycle_number, auction_date, status, foreman_commission, winner_payout)
      VALUES (?, 1, ?, 'OPEN', ?, ?)
    `).run(
      groupId,
      auctionDate,
      Math.round((input.chit_value * input.commission_rate) / 100),
      input.chit_value,
    );

    return this.findById(groupId)!;
  }

  enrollMember(groupId: number, memberId: number): void {
    const db = getDb();
    const maxRow = db
      .prepare('SELECT COALESCE(MAX(ticket_number), 0) AS max_ticket FROM group_members WHERE group_id = ?')
      .get(groupId) as { max_ticket: number };

    db.prepare(`
      INSERT INTO group_members (group_id, member_id, ticket_number)
      VALUES (?, ?, ?)
    `).run(groupId, memberId, maxRow.max_ticket + 1);
  }
}
