import { z } from 'zod';
import { getDb } from '../../db/database.js';
import type { AuthUser } from '../auth/auth.service.js';

const chatSchema = z.object({
  message: z.string().trim().min(2).max(500),
});

export interface AssistantReply {
  reply: string;
  suggestions: string[];
  mode: 'MEMBER' | 'OPERATIONS' | 'COLLECTION';
}

function formatRupees(value: number): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
}

export class IntelligenceService {
  chat(user: AuthUser, payload: unknown): AssistantReply {
    const { message } = chatSchema.parse(payload);
    const text = message.toLowerCase();

    if (user.role === 'MEMBER') {
      if (!user.member_id) {
        return {
          mode: 'MEMBER',
          reply: 'Your member profile is not linked yet. Please contact the foreman or collection agent to complete the link.',
          suggestions: ['Contact support', 'View my profile'],
        };
      }
      return this.memberChat(user.member_id, text);
    }

    if (/due|overdue|collection|member|pay|reminder/i.test(text)) {
      return this.collectionChat(text);
    }
    return this.operationsChat(text);
  }

  private memberChat(memberId: number, text: string): AssistantReply {
    const db = getDb();
    const member = db.prepare('SELECT * FROM members WHERE id = ?').get(memberId) as
      | { full_name: string; reliability_score: number }
      | undefined;

    const installments = db.prepare(`
      SELECT i.*, g.name AS group_name
      FROM installments i JOIN chit_groups g ON g.id = i.group_id
      WHERE i.member_id = ?
      ORDER BY CASE i.status WHEN 'OVERDUE' THEN 0 WHEN 'PENDING' THEN 1 ELSE 2 END, i.due_date ASC
    `).all(memberId) as Array<{ status: string; net_payable: number; paid_amount: number; due_date: string; group_name: string }>;

    const pending = installments.filter((item) => item.status !== 'PAID');
    const overdue = pending.filter((item) => item.status === 'OVERDUE');
    const pendingAmount = pending.reduce((sum, item) => sum + Math.max(0, item.net_payable - item.paid_amount), 0);

    if (/due|pay|payment|amount|balance/i.test(text)) {
      if (pending.length === 0) {
        return { mode: 'MEMBER', reply: 'Great news — you have no pending dues or overdue payments right now.', suggestions: ['View my auctions', 'Check dividend savings', 'Download receipts'] };
      }
      const nearest = pending[0];
      return {
        mode: 'MEMBER',
        reply: `Your total outstanding balance is ${formatRupees(pendingAmount)}${overdue.length ? `, including ${overdue.length} overdue payment${overdue.length > 1 ? 's' : ''}` : ''}. Your next amount due is ${formatRupees(nearest.net_payable - nearest.paid_amount)} for ${nearest.group_name}, due on ${nearest.due_date}.`,
        suggestions: ['Create UPI payment link', 'Why is this due?', 'How can I avoid late fees?'],
      };
    }

    if (/auction|bid|bidding/i.test(text)) {
      const auctions = db.prepare(`
        SELECT a.*, g.name AS group_name
        FROM auctions a JOIN chit_groups g ON g.id = a.group_id
        JOIN group_members gm ON gm.group_id = g.id AND gm.member_id = ?
        WHERE a.status = 'OPEN'
        ORDER BY a.auction_date ASC
      `).all(memberId) as Array<{ id: number; group_name: string; auction_date: string; bid_discount: number }>;
      if (auctions.length === 0) {
        return { mode: 'MEMBER', reply: 'You do not currently have an open auction available for bidding.', suggestions: ['Check my dues', 'View my chit groups'] };
      }
      const first = auctions[0];
      return { mode: 'MEMBER', reply: `${first.group_name} has an open auction dated ${first.auction_date}. The current recorded discount is ${formatRupees(first.bid_discount)}. You can review the live auction room before placing a bid.`, suggestions: ['Explain reverse auction', 'What is a dividend?', 'Check bidding rules'] };
    }

    if (/dividend|saving|payout/i.test(text)) {
      const dividend = installments.reduce((sum, item) => sum + (('dividend_deduction' in item ? Number(item.dividend_deduction) : 0)), 0);
      return { mode: 'MEMBER', reply: `Your recorded dividend savings are ${formatRupees(dividend)}. A dividend reduces the net installment and is normally calculated when an auction is settled.`, suggestions: ['How is dividend calculated?', 'Check my dues', 'View auction history'] };
    }

    if (/score|reliab|credit/i.test(text)) {
      return { mode: 'MEMBER', reply: `Your current reliability score is ${member?.reliability_score ?? 0}/100. Paying dues before the deadline and avoiding overdue penalties helps maintain or improve it.`, suggestions: ['How to improve my score?', 'Check my dues', 'Payment history'] };
    }

    if (/late|penalty|grace/i.test(text)) {
      return { mode: 'MEMBER', reply: 'Late fees are applied after the configured grace period for the chit group. The exact penalty depends on the group’s late-fee percentage and due date. I can show you the outstanding amount, but no payment or penalty can be changed automatically.', suggestions: ['Check my overdue dues', 'Create UPI payment link', 'Contact collection agent'] };
    }

    return {
      mode: 'MEMBER',
      reply: `Hello${member ? ` ${member.full_name.split(' ')[0]}` : ''}. I can help with dues, UPI payments, dividend savings, auction details, and your reliability score.`,
      suggestions: ['Check my dues', 'View open auctions', 'Explain dividend', 'My reliability score'],
    };
  }

  private collectionChat(text: string): AssistantReply {
    const db = getDb();
    const overdue = db.prepare(`
      SELECT i.*, m.full_name AS member_name, g.name AS group_name
      FROM installments i JOIN members m ON m.id = i.member_id JOIN chit_groups g ON g.id = i.group_id
      WHERE i.status = 'OVERDUE'
      ORDER BY i.net_payable DESC
      LIMIT 5
    `).all() as Array<{ member_name: string; group_name: string; net_payable: number; paid_amount: number }>;

    const total = overdue.reduce((sum, item) => sum + Math.max(0, item.net_payable - item.paid_amount), 0);
    if (/report|summary|today|overview/i.test(text)) {
      const activeGroups = db.prepare("SELECT COUNT(*) AS count FROM chit_groups WHERE status='ACTIVE'").get() as { count: number };
      return { mode: 'COLLECTION', reply: `There are ${activeGroups.count} active groups and ${overdue.length} top overdue cases shown for prioritization. The listed overdue exposure is ${formatRupees(total)}.`, suggestions: ['Show priority members', 'Send collection reminders', 'Open overdue ledger'] };
    }

    if (overdue.length === 0) {
      return { mode: 'COLLECTION', reply: 'No overdue installments are currently recorded. Collection activity is on track.', suggestions: ['View pending dues', 'Collection summary', 'Open automation'] };
    }

    const names = overdue.slice(0, 3).map((item) => item.member_name).join(', ');
    return {
      mode: 'COLLECTION',
      reply: `The highest-priority overdue follow-up currently includes ${names}. The top overdue list represents ${formatRupees(total)} of outstanding exposure. Start with the member having the largest outstanding amount and send a polite WhatsApp reminder.`,
      suggestions: ['Show priority members', 'Draft reminder message', 'Open collections ledger'],
    };
  }

  private operationsChat(text: string): AssistantReply {
    const db = getDb();
    const groups = db.prepare("SELECT COUNT(*) AS count FROM chit_groups WHERE status='ACTIVE'").get() as { count: number };
    const openAuctions = db.prepare("SELECT COUNT(*) AS count FROM auctions WHERE status='OPEN'").get() as { count: number };
    const dues = db.prepare("SELECT COALESCE(SUM(net_payable-paid_amount),0) AS amount FROM installments WHERE status!='PAID'").get() as { amount: number };

    return {
      mode: 'OPERATIONS',
      reply: `Current operations: ${groups.count} active groups, ${openAuctions.count} open auction${openAuctions.count === 1 ? '' : 's'}, and ${formatRupees(dues.amount)} in outstanding dues. I can prioritize collections, summarize automation, or explain live auction activity.`,
      suggestions: ['Show collection priorities', 'Summarize auctions', 'Review automation health'],
    };
  }
}
