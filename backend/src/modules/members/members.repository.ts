import { getDb } from '../../db/database.js';

export class MembersRepository {
  findAll() {
    const db = getDb();
    return db.prepare(`
      SELECT m.*,
        (SELECT COUNT(*) FROM group_members gm WHERE gm.member_id = m.id) AS active_groups,
        (SELECT COALESCE(SUM(net_payable - paid_amount), 0) FROM installments i WHERE i.member_id = m.id AND i.status != 'PAID') AS pending_dues,
        (SELECT status FROM member_invites mi WHERE mi.member_id = m.id ORDER BY mi.id DESC LIMIT 1) AS last_invite_status,
        (SELECT created_at FROM member_invites mi WHERE mi.member_id = m.id ORDER BY mi.id DESC LIMIT 1) AS last_invite_at
      FROM members m
      ORDER BY m.reliability_score DESC, m.id DESC
    `).all();
  }

  findById(id: number) {
    const db = getDb();
    return db.prepare('SELECT * FROM members WHERE id = ?').get(id);
  }

  create(input: {
    full_name: string;
    phone: string;
    email: string;
    kyc_status: 'VERIFIED' | 'PENDING' | 'REJECTED';
    pan_number?: string;
    address?: string;
  }) {
    const db = getDb();
    const res = db.prepare(`
      INSERT INTO members (full_name, phone, email, kyc_status, pan_number, address, reliability_score)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      input.full_name,
      input.phone,
      input.email,
      input.kyc_status,
      input.pan_number ?? null,
      input.address ?? null,
      input.kyc_status === 'VERIFIED' ? 90 : 80,
    );
    return this.findById(Number(res.lastInsertRowid));
  }

  updateKyc(id: number, kycStatus: 'VERIFIED' | 'PENDING' | 'REJECTED') {
    const db = getDb();
    db.prepare('UPDATE members SET kyc_status = ? WHERE id = ?').run(kycStatus, id);
    return this.findById(id);
  }
}
