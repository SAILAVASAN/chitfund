import { z } from 'zod';
import { AppError } from '../../middleware/errorHandler.js';
import { MembersRepository } from './members.repository.js';

const createMemberSchema = z.object({
  full_name: z.string().min(2).max(80),
  phone: z.string().min(8).max(20),
  email: z.string().email(),
  kyc_status: z.enum(['VERIFIED', 'PENDING', 'REJECTED']).default('PENDING'),
  pan_number: z.string().max(16).optional(),
  address: z.string().max(160).optional(),
});

export class MembersService {
  constructor(private readonly repo = new MembersRepository()) {}

  listMembers() {
    return this.repo.findAll();
  }

  createMember(payload: unknown) {
    const parsed = createMemberSchema.parse(payload);
    try {
      return this.repo.create(parsed);
    } catch {
      throw new AppError(409, 'Member with this phone number already exists', 'DUPLICATE_MEMBER');
    }
  }

  updateKyc(id: number, status: unknown) {
    const kyc = z.enum(['VERIFIED', 'PENDING', 'REJECTED']).parse(status);
    const updated = this.repo.updateKyc(id, kyc);
    if (!updated) {
      throw new AppError(404, 'Member not found', 'MEMBER_NOT_FOUND');
    }
    return updated;
  }
}
