import { getDb } from '../../db/database.js';
import { AppError } from '../../middleware/errorHandler.js';
import { IntegrationsService } from '../integrations/integrations.service.js';

export interface AutomationRuleRow {
  id: number;
  rule_key: string;
  name: string;
  description: string;
  enabled: number;
  config_json: string;
  last_run_at: string | null;
  run_count: number;
}

export class AutomationService {
  getRules() {
    const db = getDb();
    return db.prepare('SELECT * FROM automation_rules ORDER BY id ASC').all() as unknown as AutomationRuleRow[];
  }

  getLogs(limit = 30) {
    const db = getDb();
    return db
      .prepare('SELECT * FROM automation_logs ORDER BY id DESC LIMIT ?')
      .all(limit);
  }

  toggleRule(ruleKey: string, enabled: boolean) {
    const db = getDb();
    const res = db
      .prepare('UPDATE automation_rules SET enabled = ? WHERE rule_key = ?')
      .run(enabled ? 1 : 0, ruleKey);
    if (res.changes === 0) {
      throw new AppError(404, 'Automation rule not found', 'RULE_NOT_FOUND');
    }
    return db.prepare('SELECT * FROM automation_rules WHERE rule_key = ?').get(ruleKey);
  }

  runCycle(triggerSource: 'SCHEDULER' | 'MANUAL' = 'MANUAL') {
    const db = getDb();
    const rules = this.getRules().filter((r) => r.enabled === 1);
    const summary: Array<{ rule_key: string; affected: number; message: string }> = [];

    for (const rule of rules) {
      if (rule.rule_key === 'AUTO_PENALTY') {
        const affected = this.applyOverduePenalties(triggerSource);
        summary.push({
          rule_key: rule.rule_key,
          affected,
          message: affected > 0 ? `Applied late penalties to ${affected} overdue installment(s).` : 'No new overdue installments past grace period.',
        });
      } else if (rule.rule_key === 'AUTO_REMINDERS') {
        const affected = this.dispatchReminders(triggerSource);
        summary.push({
          rule_key: rule.rule_key,
          affected,
          message: affected > 0 ? `Dispatched ${affected} WhatsApp/SMS payment reminder(s).` : 'No upcoming or overdue dues requiring reminders.',
        });
      } else if (rule.rule_key === 'AUTO_RELIABILITY') {
        const affected = this.recalculateReliability(triggerSource);
        summary.push({
          rule_key: rule.rule_key,
          affected,
          message: `Evaluated reliability scores across ${affected} active member(s).`,
        });
      }
    }

    return {
      executed_at: new Date().toISOString(),
      trigger: triggerSource,
      results: summary,
    };
  }

  private applyOverduePenalties(triggerSource: string): number {
    const db = getDb();
    const candidates = db
      .prepare(`
        SELECT i.id, i.net_payable, i.base_amount, i.due_date, g.grace_days, g.late_fee_percent,
               g.name AS group_name, i.cycle_number, m.full_name AS member_name
        FROM installments i
        JOIN chit_groups g ON g.id = i.group_id
        JOIN members m ON m.id = i.member_id
        WHERE i.status = 'PENDING'
          AND date(i.due_date, '+' || g.grace_days || ' days') < date('now')
      `)
      .all() as Array<{
        id: number;
        net_payable: number;
        due_date: string;
        grace_days: number;
        late_fee_percent: number;
        group_name: string;
        cycle_number: number;
        member_name: string;
      }>;

    db.exec('BEGIN');
    try {
      for (const item of candidates) {
        const penalty = Math.round((item.net_payable * item.late_fee_percent) / 100);
        db.prepare(`
          UPDATE installments
          SET status = 'OVERDUE',
              penalty_amount = penalty_amount + ?,
              net_payable = net_payable + ?
          WHERE id = ?
        `).run(penalty, penalty, item.id);

        db.prepare(`
          INSERT INTO automation_logs (rule_key, action_type, target_summary, status, details)
          VALUES ('AUTO_PENALTY', 'PENALTY_APPLIED', ?, 'SUCCESS', ?)
        `).run(
          `${item.member_name} • ${item.group_name} (Cycle ${item.cycle_number})`,
          `[${triggerSource}] Applied ₹${penalty.toLocaleString('en-IN')} late fee (${item.late_fee_percent}%) past ${item.grace_days}-day grace.`,
        );
      }

      db.prepare("UPDATE automation_rules SET last_run_at = datetime('now'), run_count = run_count + 1 WHERE rule_key = 'AUTO_PENALTY'").run();
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    return candidates.length;
  }

  private dispatchReminders(triggerSource: string): number {
    const db = getDb();
    const dues = db
      .prepare(`
        SELECT i.id, i.status, i.net_payable, i.due_date, m.full_name, m.phone, g.name AS group_name
        FROM installments i
        JOIN members m ON m.id = i.member_id
        JOIN chit_groups g ON g.id = i.group_id
        WHERE i.status IN ('OVERDUE', 'PENDING')
          AND date(i.due_date) <= date('now', '+5 days')
      `)
      .all() as Array<{
        id: number;
        status: string;
        net_payable: number;
        due_date: string;
        full_name: string;
        phone: string;
        group_name: string;
      }>;

    db.prepare("UPDATE automation_rules SET last_run_at = datetime('now'), run_count = run_count + 1 WHERE rule_key = 'AUTO_REMINDERS'").run();

    if (dues.length > 0) {
      const integrations = new IntegrationsService();
      for (const due of dues) {
        void integrations.sendReminder(due.id, 'WHATSAPP').catch(() => { });
      }
      const overdueCount = dues.filter((d) => d.status === 'OVERDUE').length;
      const upcomingCount = dues.length - overdueCount;
      db.prepare(`
        INSERT INTO automation_logs (rule_key, action_type, target_summary, status, details)
        VALUES ('AUTO_REMINDERS', 'REMINDER_SENT', ?, 'SUCCESS', ?)
      `).run(
        `${dues.length} Member Dues (${overdueCount} Overdue, ${upcomingCount} Upcoming)`,
        `[${triggerSource}] Generated UPI payment links & dispatched WhatsApp reminders.`,
      );
    }

    return dues.length;
  }

  private recalculateReliability(triggerSource: string): number {
    const db = getDb();
    const members = db.prepare('SELECT id FROM members').all() as Array<{ id: number }>;

    db.exec('BEGIN');
    try {
      for (const m of members) {
        const stats = db
          .prepare(`
            SELECT
              SUM(CASE WHEN status = 'PAID' THEN 1 ELSE 0 END) AS paid_count,
              SUM(CASE WHEN status = 'OVERDUE' THEN 1 ELSE 0 END) AS overdue_count
            FROM installments
            WHERE member_id = ?
          `)
          .get(m.id) as { paid_count: number | null; overdue_count: number | null };

        const paid = stats.paid_count ?? 0;
        const overdue = stats.overdue_count ?? 0;
        const score = Math.max(50, Math.min(100, 90 + paid * 2 - overdue * 6));
        db.prepare('UPDATE members SET reliability_score = ? WHERE id = ?').run(score, m.id);
      }

      db.prepare("UPDATE automation_rules SET last_run_at = datetime('now'), run_count = run_count + 1 WHERE rule_key = 'AUTO_RELIABILITY'").run();
      db.prepare(`
        INSERT INTO automation_logs (rule_key, action_type, target_summary, status, details)
        VALUES ('AUTO_RELIABILITY', 'SCORE_UPDATED', ?, 'SUCCESS', ?)
      `).run(
        `${members.length} Active Members`,
        `[${triggerSource}] Recalculated member credit & reliability index from ledger history.`,
      );
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    return members.length;
  }
}
