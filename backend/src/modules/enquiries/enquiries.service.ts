import { z } from 'zod';
import { getDb } from '../../db/database.js';
import { AppError } from '../../middleware/errorHandler.js';

const createEnquirySchema = z.object({
  full_name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(8).max(20),
  email: z.string().trim().email().optional().or(z.literal('')),
  preferred_chit_value: z.string().trim().min(2).max(40).default('₹10L'),
  message: z.string().trim().max(500).optional(),
});

export class EnquiriesService {
  createEnquiry(payload: unknown) {
    const parsed = createEnquirySchema.parse(payload);
    const db = getDb();
    const res = db
      .prepare(`
        INSERT INTO enquiries (full_name, phone, email, preferred_chit_value, message, status)
        VALUES (?, ?, ?, ?, ?, 'NEW')
      `)
      .run(
        parsed.full_name,
        parsed.phone,
        parsed.email || null,
        parsed.preferred_chit_value,
        parsed.message || null,
      );

    return db.prepare('SELECT * FROM enquiries WHERE id = ?').get(Number(res.lastInsertRowid));
  }

  listEnquiries() {
    const db = getDb();
    return db.prepare('SELECT * FROM enquiries ORDER BY id DESC LIMIT 50').all();
  }

  updateStatus(id: number, status: unknown) {
    const nextStatus = z.enum(['NEW', 'CONTACTED', 'CONVERTED']).parse(status);
    const db = getDb();
    const res = db.prepare('UPDATE enquiries SET status = ? WHERE id = ?').run(nextStatus, id);
    if (res.changes === 0) {
      throw new AppError(404, 'Enquiry not found', 'ENQUIRY_NOT_FOUND');
    }
    return db.prepare('SELECT * FROM enquiries WHERE id = ?').get(id);
  }
}
