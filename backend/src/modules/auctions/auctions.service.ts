import { z } from 'zod';
import { getDb } from '../../db/database.js';
import { AppError } from '../../middleware/errorHandler.js';
import { AuctionsRepository } from './auctions.repository.js';

const placeBidSchema = z.object({
  member_id: z.number().int().positive(),
  bid_discount: z.number().int().nonnegative(),
});

const suretySchema = z.object({
  surety_name: z.string().min(2).max(80),
  surety_phone: z.string().min(8).max(20),
});

export class AuctionsService {
  constructor(private readonly repo = new AuctionsRepository()) {}

  listAuctions(groupId?: number) {
    const auctions = this.repo.findAll(groupId);
    return auctions.map((auction) => ({
      ...auction,
      bids: this.repo.findBids(auction.id),
      eligible_members: auction.status === 'OPEN' ? this.repo.findEligibleMembers(auction.group_id) : [],
    }));
  }

  placeBid(auctionId: number, payload: unknown) {
    const parsed = placeBidSchema.parse(payload);
    const auction = this.repo.findById(auctionId);
    if (!auction) {
      throw new AppError(404, 'Auction not found', 'AUCTION_NOT_FOUND');
    }
    if (auction.status !== 'OPEN') {
      throw new AppError(400, 'Auction is already settled or not open', 'AUCTION_CLOSED');
    }

    const db = getDb();
    const enrollment = db
      .prepare(`
        SELECT gm.has_won, m.kyc_status
        FROM group_members gm
        JOIN members m ON m.id = gm.member_id
        WHERE gm.group_id = ? AND gm.member_id = ?
      `)
      .get(auction.group_id, parsed.member_id) as { has_won: number; kyc_status: string } | undefined;

    if (!enrollment) {
      throw new AppError(400, 'Member is not enrolled in this chit group', 'NOT_ENROLLED');
    }
    if (enrollment.kyc_status !== 'VERIFIED') {
      throw new AppError(403, 'Member KYC must be verified before placing bids', 'KYC_REQUIRED');
    }
    if (enrollment.has_won === 1) {
      throw new AppError(400, 'Member has already won a previous cycle in this group', 'ALREADY_WON');
    }

    const minDiscount = Math.round((auction.chit_value * auction.min_bid_percent) / 100);
    const maxDiscount = Math.round((auction.chit_value * auction.max_bid_percent) / 100);

    if (parsed.bid_discount < minDiscount || parsed.bid_discount > maxDiscount) {
      throw new AppError(
        400,
        `Bid discount must be between ₹${minDiscount.toLocaleString('en-IN')} and ₹${maxDiscount.toLocaleString('en-IN')}`,
        'BID_OUT_OF_RANGE',
      );
    }

    if (parsed.bid_discount <= auction.bid_discount) {
      throw new AppError(
        400,
        `Bid discount must exceed current highest discount of ₹${auction.bid_discount.toLocaleString('en-IN')}`,
        'BID_TOO_LOW',
      );
    }

    const foremanCommission = Math.round((auction.chit_value * auction.commission_rate) / 100);
    const dividendPool = Math.max(0, parsed.bid_discount - foremanCommission);
    const dividendPerMember = Math.round(dividendPool / auction.total_members);
    const winnerPayout = auction.chit_value - parsed.bid_discount;

    db.exec('BEGIN');
    try {
      db.prepare('INSERT INTO auction_bids (auction_id, member_id, bid_discount) VALUES (?, ?, ?)').run(
        auctionId,
        parsed.member_id,
        parsed.bid_discount,
      );

      db.prepare(`
        UPDATE auctions
        SET bid_discount = ?, foreman_commission = ?, dividend_pool = ?, dividend_per_member = ?, winner_payout = ?
        WHERE id = ?
      `).run(parsed.bid_discount, foremanCommission, dividendPool, dividendPerMember, winnerPayout, auctionId);

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    return this.listAuctions(auction.group_id).find((a) => a.id === auctionId);
  }

  settleAuction(auctionId: number) {
    const auction = this.repo.findById(auctionId);
    if (!auction) {
      throw new AppError(404, 'Auction not found', 'AUCTION_NOT_FOUND');
    }
    if (auction.status !== 'OPEN') {
      throw new AppError(400, 'Auction is already settled', 'AUCTION_ALREADY_SETTLED');
    }

    const db = getDb();
    const topBid = db
      .prepare('SELECT member_id, bid_discount FROM auction_bids WHERE auction_id = ? ORDER BY bid_discount DESC, id ASC LIMIT 1')
      .get(auctionId) as { member_id: number; bid_discount: number } | undefined;

    let winnerMemberId = topBid?.member_id;
    let bidDiscount = topBid?.bid_discount ?? auction.bid_discount;

    if (!winnerMemberId) {
      const eligible = this.repo.findEligibleMembers(auction.group_id);
      if (eligible.length === 0) {
        throw new AppError(400, 'No eligible non-prized members left to settle auction', 'NO_ELIGIBLE_MEMBERS');
      }
      winnerMemberId = eligible[0].id;
      bidDiscount = Math.round((auction.chit_value * auction.min_bid_percent) / 100);
    }

    const foremanCommission = Math.round((auction.chit_value * auction.commission_rate) / 100);
    const dividendPool = Math.max(0, bidDiscount - foremanCommission);
    const dividendPerMember = Math.round(dividendPool / auction.total_members);
    const winnerPayout = auction.chit_value - bidDiscount;

    db.exec('BEGIN');
    try {
      db.prepare(`
        UPDATE auctions
        SET status = 'SETTLED',
            winner_member_id = ?,
            bid_discount = ?,
            foreman_commission = ?,
            dividend_pool = ?,
            dividend_per_member = ?,
            winner_payout = ?,
            settled_at = datetime('now')
        WHERE id = ?
      `).run(winnerMemberId, bidDiscount, foremanCommission, dividendPool, dividendPerMember, winnerPayout, auctionId);

      db.prepare('UPDATE group_members SET has_won = 1, won_cycle = ? WHERE group_id = ? AND member_id = ?').run(
        auction.cycle_number,
        auction.group_id,
        winnerMemberId,
      );

      const nextCycle = auction.cycle_number + 1;
      if (nextCycle <= auction.duration_months) {
        db.prepare('UPDATE chit_groups SET current_cycle = ? WHERE id = ?').run(nextCycle, auction.group_id);

        const nextAuctionDate = new Date(auction.auction_date);
        nextAuctionDate.setMonth(nextAuctionDate.getMonth() + 1);
        const nextAuctionDateStr = nextAuctionDate.toISOString().slice(0, 10);

        db.prepare(`
          INSERT OR IGNORE INTO auctions (group_id, cycle_number, auction_date, status, foreman_commission, winner_payout)
          VALUES (?, ?, ?, 'OPEN', ?, ?)
        `).run(auction.group_id, nextCycle, nextAuctionDateStr, foremanCommission, auction.chit_value);

        const autoInstRule = db
          .prepare("SELECT enabled FROM automation_rules WHERE rule_key = 'AUTO_INSTALLMENTS'")
          .get() as { enabled: number } | undefined;

        if (autoInstRule?.enabled === 1) {
          const enrolled = db
            .prepare('SELECT member_id FROM group_members WHERE group_id = ?')
            .all(auction.group_id) as Array<{ member_id: number }>;

          const dueDate = new Date(nextAuctionDate);
          dueDate.setDate(Math.max(1, auction.auction_day - 5));
          const dueDateStr = dueDate.toISOString().slice(0, 10);
          const netPayable = Math.max(0, auction.monthly_installment - dividendPerMember);

          const insertInst = db.prepare(`
            INSERT OR IGNORE INTO installments
              (group_id, member_id, cycle_number, base_amount, dividend_deduction, penalty_amount, net_payable, due_date, status)
            VALUES (?, ?, ?, ?, ?, 0, ?, ?, 'PENDING')
          `);

          for (const gm of enrolled) {
            insertInst.run(
              auction.group_id,
              gm.member_id,
              nextCycle,
              auction.monthly_installment,
              dividendPerMember,
              netPayable,
              dueDateStr,
            );
          }

          db.prepare("UPDATE automation_rules SET last_run_at = datetime('now'), run_count = run_count + 1 WHERE rule_key = 'AUTO_INSTALLMENTS'").run();
          db.prepare(`
            INSERT INTO automation_logs (rule_key, action_type, target_summary, status, details)
            VALUES ('AUTO_INSTALLMENTS', 'CYCLE_GENERATED', ?, 'SUCCESS', ?)
          `).run(
            `${auction.group_name} • Cycle ${nextCycle}`,
            `Auto-generated ${enrolled.length} installments with ₹${dividendPerMember.toLocaleString('en-IN')} dividend deduction each.`,
          );
        }
      } else {
        db.prepare("UPDATE chit_groups SET status = 'COMPLETED' WHERE id = ?").run(auction.group_id);
      }

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    return this.repo.findById(auctionId);
  }

  verifySurety(auctionId: number, payload: unknown) {
    const parsed = suretySchema.parse(payload);
    const auction = this.repo.findById(auctionId);
    if (!auction) {
      throw new AppError(404, 'Auction not found', 'AUCTION_NOT_FOUND');
    }
    if (auction.status !== 'SETTLED') {
      throw new AppError(400, 'Auction must be settled before verifying surety', 'NOT_SETTLED');
    }

    const db = getDb();
    db.prepare(`
      UPDATE auctions
      SET payout_status = 'SURETY_VERIFIED',
          surety_name = ?,
          surety_phone = ?
      WHERE id = ?
    `).run(parsed.surety_name, parsed.surety_phone, auctionId);

    return this.repo.findById(auctionId);
  }

  disbursePayout(auctionId: number) {
    const auction = this.repo.findById(auctionId);
    if (!auction) {
      throw new AppError(404, 'Auction not found', 'AUCTION_NOT_FOUND');
    }
    if (auction.status !== 'SETTLED') {
      throw new AppError(400, 'Auction must be settled before disbursing payout', 'NOT_SETTLED');
    }
    if (auction.payout_status === 'PENDING_SURETY') {
      throw new AppError(400, 'Surety/guarantor must be verified before releasing payout', 'SURETY_REQUIRED');
    }
    if (auction.payout_status === 'DISBURSED') {
      throw new AppError(400, 'Payout already disbursed', 'ALREADY_DISBURSED');
    }

    const db = getDb();
    if (auction.winner_member_id) {
      const winner = db
        .prepare('SELECT kyc_status FROM members WHERE id = ?')
        .get(auction.winner_member_id) as { kyc_status: string } | undefined;
      if (!winner || winner.kyc_status !== 'VERIFIED') {
        throw new AppError(403, 'Winner KYC must be verified before releasing payout', 'KYC_REQUIRED');
      }
    }

    db.prepare(`
      UPDATE auctions
      SET payout_status = 'DISBURSED',
          disbursed_at = datetime('now')
      WHERE id = ?
    `).run(auctionId);

    return this.repo.findById(auctionId);
  }
}
