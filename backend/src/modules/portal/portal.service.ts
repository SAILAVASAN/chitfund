import { z } from 'zod';
import { getDb } from '../../db/database.js';
import { AppError } from '../../middleware/errorHandler.js';
import { AuctionsService } from '../auctions/auctions.service.js';
import { IntegrationsService } from '../integrations/integrations.service.js';

const memberBidSchema = z.object({
  bid_discount: z.number().int().nonnegative(),
});

export class PortalService {
  private readonly auctions = new AuctionsService();
  private readonly integrations = new IntegrationsService();

  getMemberPortal(memberId: number) {
    const db = getDb();
    const member = db.prepare('SELECT * FROM members WHERE id = ?').get(memberId);
    if (!member) {
      throw new AppError(404, 'Member profile not found', 'MEMBER_NOT_FOUND');
    }

    const groups = db
      .prepare(`
        SELECT g.*, gm.ticket_number, gm.has_won, gm.won_cycle
        FROM group_members gm
        JOIN chit_groups g ON g.id = gm.group_id
        WHERE gm.member_id = ?
        ORDER BY g.id DESC
      `)
      .all(memberId);

    const openAuctions = db
      .prepare(`
        SELECT a.*, g.name AS group_name, g.code AS group_code, g.chit_value,
               g.monthly_installment, g.total_members, g.commission_rate,
               g.min_bid_percent, g.max_bid_percent,
               gm.ticket_number, gm.has_won
        FROM auctions a
        JOIN chit_groups g ON g.id = a.group_id
        JOIN group_members gm ON gm.group_id = a.group_id AND gm.member_id = ?
        WHERE a.status = 'OPEN'
        ORDER BY a.auction_date ASC
      `)
      .all(memberId);

    const installments = db
      .prepare(`
        SELECT i.*, g.name AS group_name, g.code AS group_code,
               m.full_name AS member_name, m.phone AS member_phone
        FROM installments i
        JOIN chit_groups g ON g.id = i.group_id
        JOIN members m ON m.id = i.member_id
        WHERE i.member_id = ?
        ORDER BY CASE i.status WHEN 'OVERDUE' THEN 0 WHEN 'PENDING' THEN 1 ELSE 2 END, i.due_date ASC, i.id DESC
      `)
      .all(memberId) as Array<{
        paid_amount: number;
        dividend_deduction: number;
        net_payable: number;
        status: string;
      }>;

    const totalPaid = installments.reduce((sum, i) => sum + (i.paid_amount || 0), 0);
    const totalDividendSaved = installments.reduce((sum, i) => sum + (i.dividend_deduction || 0), 0);
    const pendingDues = installments
      .filter((i) => i.status !== 'PAID')
      .reduce((sum, i) => sum + Math.max(0, i.net_payable - i.paid_amount), 0);

    return {
      member,
      summary: {
        total_paid: totalPaid,
        total_dividend_saved: totalDividendSaved,
        pending_dues: pendingDues,
        enrolled_groups: groups.length,
      },
      groups,
      open_auctions: openAuctions,
      installments,
    };
  }

  placeMemberBid(memberId: number, auctionId: number, payload: unknown) {
    const parsed = memberBidSchema.parse(payload);
    return this.auctions.placeBid(auctionId, {
      member_id: memberId,
      bid_discount: parsed.bid_discount,
    });
  }

  createMemberPayLink(memberId: number, installmentId: number) {
    const db = getDb();
    const inst = db
      .prepare('SELECT id, member_id FROM installments WHERE id = ?')
      .get(installmentId) as { id: number; member_id: number } | undefined;

    if (!inst || inst.member_id !== memberId) {
      throw new AppError(404, 'Installment not found for your account', 'INSTALLMENT_NOT_FOUND');
    }
    return this.integrations.getOrCreatePaymentLink(installmentId);
  }
}

