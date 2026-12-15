import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { env } from '../config/env.js';

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  const dir = path.dirname(env.dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  dbInstance = new DatabaseSync(env.dbPath);
  dbInstance.exec('PRAGMA journal_mode = WAL;');
  dbInstance.exec('PRAGMA foreign_keys = ON;');
  initSchema(dbInstance);
  seedIfEmpty(dbInstance);
  return dbInstance;
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS chit_groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE,
      chit_value INTEGER NOT NULL,
      monthly_installment INTEGER NOT NULL,
      total_members INTEGER NOT NULL,
      duration_months INTEGER NOT NULL,
      current_cycle INTEGER NOT NULL DEFAULT 1,
      commission_rate REAL NOT NULL DEFAULT 5.0,
      min_bid_percent REAL NOT NULL DEFAULT 5.0,
      max_bid_percent REAL NOT NULL DEFAULT 35.0,
      auction_day INTEGER NOT NULL DEFAULT 10,
      grace_days INTEGER NOT NULL DEFAULT 5,
      late_fee_percent REAL NOT NULL DEFAULT 2.0,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      start_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL,
      kyc_status TEXT NOT NULL DEFAULT 'PENDING',
      pan_number TEXT,
      reliability_score INTEGER NOT NULL DEFAULT 92,
      address TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS group_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL REFERENCES chit_groups(id) ON DELETE CASCADE,
      member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      ticket_number INTEGER NOT NULL,
      has_won INTEGER NOT NULL DEFAULT 0,
      won_cycle INTEGER,
      joined_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(group_id, member_id),
      UNIQUE(group_id, ticket_number)
    );

    CREATE TABLE IF NOT EXISTS auctions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL REFERENCES chit_groups(id) ON DELETE CASCADE,
      cycle_number INTEGER NOT NULL,
      auction_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'OPEN',
      winner_member_id INTEGER REFERENCES members(id),
      bid_discount INTEGER NOT NULL DEFAULT 0,
      foreman_commission INTEGER NOT NULL DEFAULT 0,
      dividend_pool INTEGER NOT NULL DEFAULT 0,
      dividend_per_member INTEGER NOT NULL DEFAULT 0,
      winner_payout INTEGER NOT NULL DEFAULT 0,
      settled_at TEXT,
      UNIQUE(group_id, cycle_number)
    );

    CREATE TABLE IF NOT EXISTS auction_bids (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      auction_id INTEGER NOT NULL REFERENCES auctions(id) ON DELETE CASCADE,
      member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      bid_discount INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS installments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL REFERENCES chit_groups(id) ON DELETE CASCADE,
      member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      cycle_number INTEGER NOT NULL,
      base_amount INTEGER NOT NULL,
      dividend_deduction INTEGER NOT NULL DEFAULT 0,
      penalty_amount INTEGER NOT NULL DEFAULT 0,
      net_payable INTEGER NOT NULL,
      due_date TEXT NOT NULL,
      paid_amount INTEGER NOT NULL DEFAULT 0,
      paid_at TEXT,
      payment_method TEXT,
      receipt_no TEXT,
      status TEXT NOT NULL DEFAULT 'PENDING',
      UNIQUE(group_id, member_id, cycle_number)
    );

    CREATE TABLE IF NOT EXISTS automation_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rule_key TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      config_json TEXT NOT NULL DEFAULT '{}',
      last_run_at TEXT,
      run_count INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS automation_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rule_key TEXT NOT NULL,
      action_type TEXT NOT NULL,
      target_summary TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'SUCCESS',
      details TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'STAFF',
      member_id INTEGER REFERENCES members(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payment_links (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      installment_id INTEGER NOT NULL REFERENCES installments(id) ON DELETE CASCADE,
      link_code TEXT NOT NULL UNIQUE,
      upi_uri TEXT NOT NULL,
      short_url TEXT NOT NULL,
      amount INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      gateway_ref TEXT,
      paid_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notification_dispatches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      installment_id INTEGER REFERENCES installments(id) ON DELETE SET NULL,
      member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      channel TEXT NOT NULL,
      recipient_phone TEXT NOT NULL,
      message_body TEXT NOT NULL,
      payment_link_url TEXT,
      provider_mode TEXT NOT NULL DEFAULT 'SANDBOX',
      delivery_status TEXT NOT NULL DEFAULT 'DELIVERED',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS member_invites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      email TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'SANDBOX',
      provider_message_id TEXT,
      error_message TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payment_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider TEXT NOT NULL,
      provider_event_id TEXT NOT NULL UNIQUE,
      provider_payment_id TEXT,
      payment_link_id INTEGER REFERENCES payment_links(id) ON DELETE SET NULL,
      installment_id INTEGER REFERENCES installments(id) ON DELETE SET NULL,
      amount INTEGER,
      status TEXT NOT NULL,
      payload_json TEXT,
      processed_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      actor_email TEXT,
      action TEXT NOT NULL,
      entity_type TEXT,
      entity_id TEXT,
      status TEXT NOT NULL DEFAULT 'SUCCESS',
      details TEXT,
      ip_address TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS login_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      failed_attempts INTEGER NOT NULL DEFAULT 0,
      locked_until TEXT,
      last_attempt_at TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS enquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      preferred_chit_value TEXT NOT NULL DEFAULT '₹10L',
      message TEXT,
      status TEXT NOT NULL DEFAULT 'NEW',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const cols = db.prepare('PRAGMA table_info(auctions)').all() as Array<{ name: string }>;
  const colNames = new Set(cols.map((c) => c.name));
  if (!colNames.has('payout_status')) {
    db.exec("ALTER TABLE auctions ADD COLUMN payout_status TEXT NOT NULL DEFAULT 'PENDING_SURETY';");
    db.exec('ALTER TABLE auctions ADD COLUMN surety_name TEXT;');
    db.exec('ALTER TABLE auctions ADD COLUMN surety_phone TEXT;');
    db.exec('ALTER TABLE auctions ADD COLUMN disbursed_at TEXT;');
    db.exec("UPDATE auctions SET payout_status = 'DISBURSED', surety_name = 'Verified Guarantor', disbursed_at = settled_at WHERE status = 'SETTLED' AND cycle_number <= 3;");
  }

  const userCols = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
  if (!userCols.some((c) => c.name === 'member_id')) {
    db.exec('ALTER TABLE users ADD COLUMN member_id INTEGER REFERENCES members(id) ON DELETE SET NULL;');
  }

  const paymentLinkCols = db.prepare('PRAGMA table_info(payment_links)').all() as Array<{ name: string }>;
  const paymentLinkNames = new Set(paymentLinkCols.map((column) => column.name));
  if (!paymentLinkNames.has('provider')) {
    db.exec("ALTER TABLE payment_links ADD COLUMN provider TEXT NOT NULL DEFAULT 'UPI_DEMO';");
  }
  if (!paymentLinkNames.has('provider_link_id')) {
    db.exec('ALTER TABLE payment_links ADD COLUMN provider_link_id TEXT;');
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function seedUsersIfEmpty(db: DatabaseSync): void {
  const insertUser = db.prepare(
    'INSERT OR IGNORE INTO users (name, email, password_hash, role, member_id) VALUES (?, ?, ?, ?, ?)',
  );
  insertUser.run('Rajesh Khanna (Foreman)', 'admin@chitflow.in', hashPassword('admin123'), 'ADMIN', null);
  insertUser.run('Neha Verma (Collection Agent)', 'agent@chitflow.in', hashPassword('agent123'), 'STAFF', null);

  const memberExists = db.prepare('SELECT id FROM members WHERE id = 6').get() as { id: number } | undefined;
  if (memberExists) {
    insertUser.run('Ananya Kulkarni (Member)', 'member@chitflow.in', hashPassword('member123'), 'MEMBER', 6);
  }
}

function seedIfEmpty(db: DatabaseSync): void {
  const row = db.prepare('SELECT COUNT(*) AS count FROM chit_groups').get() as { count: number };
  if (row.count > 0) {
    seedUsersIfEmpty(db);
    return;
  }

  db.exec('BEGIN');
  try {
    const insertGroup = db.prepare(`
      INSERT INTO chit_groups
        (name, code, chit_value, monthly_installment, total_members, duration_months, current_cycle, commission_rate, min_bid_percent, max_bid_percent, auction_day, grace_days, late_fee_percent, status, start_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertGroup.run('Prestige Gold 10L', 'CHT-GLD-10', 1000000, 50000, 20, 20, 6, 5.0, 5.0, 35.0, 10, 5, 2.0, 'ACTIVE', '2026-07-01');
    insertGroup.run('Velocity Silver 5L', 'CHT-SLV-05', 500000, 25000, 20, 20, 4, 5.0, 5.0, 30.0, 15, 5, 2.0, 'ACTIVE', '2026-09-01');
    insertGroup.run('Apex Platinum 25L', 'CHT-PLT-25', 2500000, 100000, 25, 25, 3, 5.0, 5.0, 35.0, 5, 3, 2.5, 'ACTIVE', '2026-10-01');
    insertGroup.run('Starter Express 2L', 'CHT-STR-02', 200000, 20000, 10, 10, 10, 5.0, 5.0, 25.0, 20, 5, 1.5, 'COMPLETED', '2026-03-01');

    const insertMember = db.prepare(`
      INSERT INTO members (full_name, phone, email, kyc_status, pan_number, reliability_score, address)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const seedMembers: Array<[string, string, string, string, string, number, string]> = [
      ['Aarav Sharma', '+91 98765 43210', 'aarav.sharma@example.com', 'VERIFIED', 'ABCPS1234K', 98, 'Indiranagar, Bengaluru'],
      ['Priya Nair', '+91 98201 55432', 'priya.nair@example.com', 'VERIFIED', 'BKLPN8821M', 96, 'Bandra West, Mumbai'],
      ['Rohan Mehta', '+91 99001 77812', 'rohan.mehta@example.com', 'VERIFIED', 'CMRPM4410D', 94, 'Jubilee Hills, Hyderabad'],
      ['Sneha Iyer', '+91 98450 22319', 'sneha.iyer@example.com', 'VERIFIED', 'DLPSI9912A', 99, 'Adyar, Chennai'],
      ['Vikram Reddy', '+91 97004 11223', 'vikram.reddy@example.com', 'VERIFIED', 'EFVPR3301H', 88, 'Banjara Hills, Hyderabad'],
      ['Ananya Kulkarni', '+91 98112 66543', 'ananya.k@example.com', 'PENDING', 'GHPAK7712P', 85, 'Kothrud, Pune'],
      ['Karthik Subramanian', '+91 94440 88991', 'karthik.s@example.com', 'VERIFIED', 'IJPSK5543R', 95, 'T. Nagar, Chennai'],
      ['Meera Deshmukh', '+91 98220 33445', 'meera.d@example.com', 'VERIFIED', 'KLPMD2219N', 91, 'Shivajinagar, Pune'],
      ['Siddharth Verma', '+91 98100 99887', 'siddharth.v@example.com', 'VERIFIED', 'MNPSV6678Q', 79, 'Gurugram, NCR'],
      ['Divya Krishnan', '+91 98401 44556', 'divya.k@example.com', 'PENDING', 'OPQDK1123T', 90, 'Koramangala, Bengaluru'],
    ];

    for (const m of seedMembers) {
      insertMember.run(...m);
    }

    const insertGM = db.prepare(`
      INSERT INTO group_members (group_id, member_id, ticket_number, has_won, won_cycle)
      VALUES (?, ?, ?, ?, ?)
    `);

    // Group 1 (Prestige Gold 10L) - 8 members enrolled
    insertGM.run(1, 1, 1, 1, 1);
    insertGM.run(1, 2, 2, 1, 2);
    insertGM.run(1, 3, 3, 1, 3);
    insertGM.run(1, 4, 4, 1, 4);
    insertGM.run(1, 5, 5, 1, 5);
    insertGM.run(1, 6, 6, 0, null);
    insertGM.run(1, 7, 7, 0, null);
    insertGM.run(1, 8, 8, 0, null);

    // Group 2 (Velocity Silver 5L) - 6 members enrolled
    insertGM.run(2, 2, 1, 1, 1);
    insertGM.run(2, 4, 2, 1, 2);
    insertGM.run(2, 6, 3, 1, 3);
    insertGM.run(2, 8, 4, 0, null);
    insertGM.run(2, 9, 5, 0, null);
    insertGM.run(2, 10, 6, 0, null);

    // Group 3 (Apex Platinum 25L) - 5 members enrolled
    insertGM.run(3, 1, 1, 1, 1);
    insertGM.run(3, 3, 2, 1, 2);
    insertGM.run(3, 5, 3, 0, null);
    insertGM.run(3, 7, 4, 0, null);
    insertGM.run(3, 9, 5, 0, null);

    // Group 4 (Completed)
    insertGM.run(4, 1, 1, 1, 1);
    insertGM.run(4, 2, 2, 1, 2);

    const insertAuction = db.prepare(`
      INSERT INTO auctions
        (group_id, cycle_number, auction_date, status, winner_member_id, bid_discount, foreman_commission, dividend_pool, dividend_per_member, winner_payout, settled_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Settled historical auctions for Group 1
    insertAuction.run(1, 1, '2026-07-10', 'SETTLED', 1, 250000, 50000, 200000, 10000, 750000, '2026-07-10T11:30:00Z');
    insertAuction.run(1, 2, '2026-08-10', 'SETTLED', 2, 210000, 50000, 160000, 8000, 790000, '2026-08-10T11:30:00Z');
    insertAuction.run(1, 3, '2026-09-10', 'SETTLED', 3, 190000, 50000, 140000, 7000, 810000, '2026-09-10T11:30:00Z');
    insertAuction.run(1, 4, '2026-10-10', 'SETTLED', 4, 170000, 50000, 120000, 6000, 830000, '2026-10-10T11:30:00Z');
    insertAuction.run(1, 5, '2026-11-10', 'SETTLED', 5, 150000, 50000, 100000, 5000, 850000, '2026-11-10T11:30:00Z');
    // Live OPEN auction for Group 1 Cycle 6
    insertAuction.run(1, 6, '2026-12-10', 'OPEN', null, 130000, 50000, 80000, 4000, 870000, null);

    // Auctions for Group 2
    insertAuction.run(2, 1, '2026-09-15', 'SETTLED', 2, 125000, 25000, 100000, 5000, 375000, '2026-09-15T11:00:00Z');
    insertAuction.run(2, 2, '2026-10-15', 'SETTLED', 4, 105000, 25000, 80000, 4000, 395000, '2026-10-15T11:00:00Z');
    insertAuction.run(2, 3, '2026-11-15', 'SETTLED', 6, 85000, 25000, 60000, 3000, 415000, '2026-11-15T11:00:00Z');
    insertAuction.run(2, 4, '2026-12-15', 'OPEN', null, 75000, 25000, 50000, 2500, 425000, null);

    // Auctions for Group 3
    insertAuction.run(3, 1, '2026-10-05', 'SETTLED', 1, 625000, 125000, 500000, 20000, 1875000, '2026-10-05T12:00:00Z');
    insertAuction.run(3, 2, '2026-11-05', 'SETTLED', 3, 525000, 125000, 400000, 16000, 1975000, '2026-11-05T12:00:00Z');
    insertAuction.run(3, 3, '2026-12-05', 'OPEN', null, 425000, 125000, 300000, 12000, 2075000, null);

    // Seed bids on open auctions
    const insertBid = db.prepare(`INSERT INTO auction_bids (auction_id, member_id, bid_discount) VALUES (?, ?, ?)`);
    insertBid.run(6, 6, 110000);
    insertBid.run(6, 7, 130000);
    insertBid.run(10, 8, 65000);
    insertBid.run(10, 9, 75000);
    insertBid.run(13, 5, 425000);

    // Seed installments across cycles
    const insertInst = db.prepare(`
      INSERT INTO installments
        (group_id, member_id, cycle_number, base_amount, dividend_deduction, penalty_amount, net_payable, due_date, paid_amount, paid_at, payment_method, receipt_no, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Group 1 Cycle 5 (Paid) & Cycle 6 (Mixed Paid / Pending / Overdue)
    for (let m = 1; m <= 8; m++) {
      insertInst.run(1, m, 5, 50000, 6000, 0, 44000, '2026-11-05', 44000, '2026-11-04T10:15:00Z', 'UPI', `RCP-105-${m}`, 'PAID');
      if (m <= 5) {
        insertInst.run(1, m, 6, 50000, 5000, 0, 45000, '2026-12-05', 45000, '2026-12-01T09:30:00Z', 'NEFT', `RCP-106-${m}`, 'PAID');
      } else if (m === 6) {
        insertInst.run(1, m, 6, 50000, 5000, 900, 45900, '2026-11-25', 0, null, null, null, 'OVERDUE');
      } else {
        insertInst.run(1, m, 6, 50000, 5000, 0, 45000, '2026-12-05', 0, null, null, null, 'PENDING');
      }
    }

    // Group 2 Cycle 4
    const g2Members = [2, 4, 6, 8, 9, 10];
    g2Members.forEach((m, idx) => {
      if (idx < 4) {
        insertInst.run(2, m, 4, 25000, 3000, 0, 22000, '2026-12-10', 22000, '2026-12-01T14:20:00Z', 'UPI', `RCP-204-${m}`, 'PAID');
      } else if (idx === 4) {
        insertInst.run(2, m, 4, 25000, 3000, 440, 22440, '2026-11-20', 0, null, null, null, 'OVERDUE');
      } else {
        insertInst.run(2, m, 4, 25000, 3000, 0, 22000, '2026-12-10', 0, null, null, null, 'PENDING');
      }
    });

    // Group 3 Cycle 3
    const g3Members = [1, 3, 5, 7, 9];
    g3Members.forEach((m, idx) => {
      if (idx < 3) {
        insertInst.run(3, m, 3, 100000, 16000, 0, 84000, '2026-12-04', 84000, '2026-12-01T16:00:00Z', 'RTGS', `RCP-303-${m}`, 'PAID');
      } else {
        insertInst.run(3, m, 3, 100000, 16000, 0, 84000, '2026-12-04', 0, null, null, null, 'PENDING');
      }
    });

    // Automation Rules
    const insertRule = db.prepare(`
      INSERT INTO automation_rules (rule_key, name, description, enabled, config_json, last_run_at, run_count)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertRule.run(
      'AUTO_PENALTY',
      'Overdue Penalty & Grace Engine',
      'Automatically marks unpaid installments past grace days as OVERDUE and applies configured late fee %.',
      1,
      JSON.stringify({ checkIntervalMinutes: 60 }),
      '2026-12-02T07:00:00Z',
      14,
    );
    insertRule.run(
      'AUTO_REMINDERS',
      'Smart Payment Reminder Dispatch',
      'Sends automated WhatsApp/SMS payment reminders for installments due within 3 days or overdue.',
      1,
      JSON.stringify({ daysBeforeDue: 3, channels: ['WhatsApp', 'SMS'] }),
      '2026-12-02T07:00:00Z',
      28,
    );
    insertRule.run(
      'AUTO_INSTALLMENTS',
      'Monthly Installment Generator',
      'Automatically generates next cycle installments with dividend deductions once an auction settles.',
      1,
      JSON.stringify({ autoGenerateOnSettle: true }),
      '2026-11-15T11:05:00Z',
      10,
    );
    insertRule.run(
      'AUTO_RELIABILITY',
      'Member Reliability Scoring',
      'Continuously recalculates member credit/reliability scores based on on-time vs overdue payment history.',
      1,
      JSON.stringify({ onTimeBonus: 1, overduePenalty: 4 }),
      '2026-12-02T07:00:00Z',
      14,
    );

    const insertLog = db.prepare(`
      INSERT INTO automation_logs (rule_key, action_type, target_summary, status, details)
      VALUES (?, ?, ?, ?, ?)
    `);

    insertLog.run('AUTO_PENALTY', 'PENALTY_APPLIED', 'Ananya Kulkarni • Prestige Gold 10L (Cycle 6)', 'SUCCESS', 'Applied ₹900 late fee (2.0%) after 5-day grace period.');
    insertLog.run('AUTO_REMINDERS', 'REMINDER_SENT', '5 Pending & Overdue Installments', 'SUCCESS', 'Dispatched WhatsApp + SMS payment links with dynamic UPI QR.');
    insertLog.run('AUTO_INSTALLMENTS', 'CYCLE_GENERATED', 'Velocity Silver 5L • Cycle 4', 'SUCCESS', 'Generated 6 installments with ₹3,000 dividend deduction each.');
    insertLog.run('AUTO_RELIABILITY', 'SCORE_UPDATED', 'All Active Members (10)', 'SUCCESS', 'Updated reliability index; 8 members rated 85+.');

    db.exec('COMMIT');
    seedUsersIfEmpty(db);
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
