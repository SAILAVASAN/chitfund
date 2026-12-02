import { z } from 'zod';
import { getDb } from '../../db/database.js';
import { AppError } from '../../middleware/errorHandler.js';

const recordPaymentSchema = z.object({
  payment_method: z.enum(['UPI', 'NEFT', 'RTGS', 'CASH', 'CHEQUE']).default('UPI'),
  amount: z.number().int().positive().optional(),
});

export class PaymentsService {
  listInstallments(filters?: { status?: string; groupId?: number }) {
    const db = getDb();
    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (filters?.status && filters.status !== 'ALL') {
      conditions.push('i.status = ?');
      params.push(filters.status);
    }
    if (filters?.groupId) {
      conditions.push('i.group_id = ?');
      params.push(filters.groupId);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    return db
      .prepare(`
        SELECT i.*, g.name AS group_name, g.code AS group_code,
               m.full_name AS member_name, m.phone AS member_phone
        FROM installments i
        JOIN chit_groups g ON g.id = i.group_id
        JOIN members m ON m.id = i.member_id
        ${where}
        ORDER BY CASE i.status WHEN 'OVERDUE' THEN 0 WHEN 'PENDING' THEN 1 ELSE 2 END, i.due_date ASC, i.id DESC
      `)
      .all(...params);
  }

  recordPayment(installmentId: number, payload: unknown) {
    const parsed = recordPaymentSchema.parse(payload);
    const db = getDb();
    const inst = db.prepare('SELECT * FROM installments WHERE id = ?').get(installmentId) as
      | { id: number; member_id: number; net_payable: number; status: string }
      | undefined;

    if (!inst) {
      throw new AppError(404, 'Installment not found', 'INSTALLMENT_NOT_FOUND');
    }
    if (inst.status === 'PAID') {
      throw new AppError(400, 'Installment is already paid', 'ALREADY_PAID');
    }

    const paidAmount = parsed.amount ?? inst.net_payable;
    const receiptNo = `RCP-${Date.now().toString().slice(-6)}-${installmentId}`;

    db.exec('BEGIN');
    try {
      db.prepare(`
        UPDATE installments
        SET paid_amount = ?,
            paid_at = datetime('now'),
            payment_method = ?,
            receipt_no = ?,
            status = 'PAID'
        WHERE id = ?
      `).run(paidAmount, parsed.payment_method, receiptNo, installmentId);

      db.prepare(`
        UPDATE members
        SET reliability_score = MIN(100, reliability_score + 1)
        WHERE id = ?
      `).run(inst.member_id);

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    return db
      .prepare(`
        SELECT i.*, g.name AS group_name, m.full_name AS member_name
        FROM installments i
        JOIN chit_groups g ON g.id = i.group_id
        JOIN members m ON m.id = i.member_id
        WHERE i.id = ?
      `)
      .get(installmentId);
  }
}
