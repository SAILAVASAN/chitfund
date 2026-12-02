import { z } from 'zod';
import { AppError } from '../../middleware/errorHandler.js';
import { GroupsRepository } from './groups.repository.js';

export const createGroupSchema = z.object({
  name: z.string().min(3).max(80),
  code: z.string().min(3).max(24).optional(),
  chit_value: z.number().int().positive(),
  total_members: z.number().int().min(4).max(100),
  duration_months: z.number().int().min(4).max(100).optional(),
  commission_rate: z.number().min(1).max(10).default(5),
  min_bid_percent: z.number().min(1).max(20).default(5),
  max_bid_percent: z.number().min(10).max(45).default(35),
  auction_day: z.number().int().min(1).max(28).default(10),
  grace_days: z.number().int().min(1).max(15).default(5),
  late_fee_percent: z.number().min(0.5).max(10).default(2),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export class GroupsService {
  constructor(private readonly repo = new GroupsRepository()) {}

  listGroups() {
    return this.repo.findAll();
  }

  getGroupDetails(id: number) {
    const group = this.repo.findById(id);
    if (!group) {
      throw new AppError(404, 'Chit group not found', 'GROUP_NOT_FOUND');
    }
    const members = this.repo.findMembers(id);
    return { ...group, members };
  }

  createGroup(payload: unknown) {
    const parsed = createGroupSchema.parse(payload);
    const duration = parsed.duration_months ?? parsed.total_members;
    const monthlyInstallment = Math.round(parsed.chit_value / parsed.total_members);
    const code =
      parsed.code?.toUpperCase() ??
      `CHT-${parsed.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'GRP'}-${Math.floor(100 + Math.random() * 900)}`;

    return this.repo.create({
      name: parsed.name,
      code,
      chit_value: parsed.chit_value,
      monthly_installment: monthlyInstallment,
      total_members: parsed.total_members,
      duration_months: duration,
      commission_rate: parsed.commission_rate,
      min_bid_percent: parsed.min_bid_percent,
      max_bid_percent: parsed.max_bid_percent,
      auction_day: parsed.auction_day,
      grace_days: parsed.grace_days,
      late_fee_percent: parsed.late_fee_percent,
      start_date: parsed.start_date,
    });
  }

  enrollMember(groupId: number, memberId: number) {
    const group = this.repo.findById(groupId);
    if (!group) {
      throw new AppError(404, 'Chit group not found', 'GROUP_NOT_FOUND');
    }
    if ((group.enrolled_members ?? 0) >= group.total_members) {
      throw new AppError(400, 'Group is already at full capacity', 'GROUP_FULL');
    }
    try {
      this.repo.enrollMember(groupId, memberId);
    } catch {
      throw new AppError(400, 'Member already enrolled or invalid member ID', 'ENROLLMENT_FAILED');
    }
    return this.getGroupDetails(groupId);
  }
}
