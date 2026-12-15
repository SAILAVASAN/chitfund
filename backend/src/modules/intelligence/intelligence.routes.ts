import { Router } from 'express';
import { requireAuth } from '../../middleware/authMiddleware.js';
import { IntelligenceService } from './intelligence.service.js';

const service = new IntelligenceService();
export const intelligenceRouter = Router();

intelligenceRouter.post('/public', (req, res) => {
  const q = typeof req.body?.message === 'string' ? req.body.message.toLowerCase() : '';
  let reply =
    'ChitFlow Pro automates chit groups (₹2L to ₹25L), live reverse auctions, dividend sharing, WhatsApp/UPI reminders, and PDF receipts. You can try the Chit Calculator or submit an Enquiry below!';
  if (q.includes('auction') || q.includes('bid')) {
    reply =
      'In a live reverse auction, KYC-verified non-prized members bid a discount (e.g. 5%–35%). The highest discount wins the pot minus discount, and the remaining pool (after 5% foreman commission) is shared equally as a dividend among all members!';
  } else if (q.includes('dividend')) {
    reply =
      'Dividends are auto-calculated when an auction settles: (Winning Bid Discount − Foreman Commission) ÷ Total Members. Each member’s next monthly installment is automatically reduced by their dividend.';
  } else if (q.includes('kyc') || q.includes('join') || q.includes('enquir')) {
    reply =
      'To join a chit group, submit the Enquiry form on this page or ask your foreman for an invite link (/setup/<token>). Once your KYC is verified, you can bid in auctions and pay via UPI.';
  } else if (q.includes('demo') || q.includes('login')) {
    reply =
      'Click "Open Live Demo" or "Sign In" at the top right — there are 1-click demo accounts for Administrator, Collection Agent, and Member Portal!';
  }
  res.json({
    success: true,
    data: {
      reply,
      suggestions: ['How do live auctions work?', 'How is dividend calculated?', 'How do I join a chit group?', 'How to try the live demo?'],
      mode: 'PUBLIC',
    },
  });
});

intelligenceRouter.post('/chat', requireAuth, (req, res) => {
  if (!req.user) {
    res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
    return;
  }
  const data = service.chat(req.user, req.body);
  res.json({ success: true, data });
});
