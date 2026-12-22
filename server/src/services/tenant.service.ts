import bcrypt from 'bcryptjs';
import { withTransaction } from '../database/pool';
import { createAccountRecord } from '../models/auth.model';
import * as tenantModel from '../models/tenant.model';
import { AppError } from '../utils/errors';

export async function listAll(filters: { q?: string; roomCode?: string }) {
  return tenantModel.listTenantsAndRoommates(filters);
}

export async function listPrimary() {
  return tenantModel.listPrimaryTenants();
}

export async function createTenant(input: {
  fullName: string;
  phone: string;
  cccd: string;
  hometown: string;
  dateOfBirth?: string | null;
  createAccount?: boolean;
  password?: string;
}) {
  return withTransaction(async (client) => {
    const tenant = await tenantModel.createTenantUser(client, input);
    if (input.createAccount) {
      const passwordHash = await bcrypt.hash(input.password || '123456', 10);
      await createAccountRecord(client, {
        userId: tenant.id,
        username: input.phone,
        passwordHash,
      });
    }
    return tenant;
  });
}

export async function updateTenant(
  id: number,
  input: Partial<{
    fullName: string;
    phone: string;
    cccd: string;
    hometown: string;
    dateOfBirth: string | null;
  }>
) {
  const updated = await tenantModel.updateTenantUser(id, input);
  if (!updated) {
    throw new AppError('Không tìm thấy khách thuê', 404, 'TENANT_NOT_FOUND');
  }
  return updated;
}

export async function addRoommate(input: {
  contractId: number;
  fullName: string;
  cccd: string;
  phone: string;
  hometown: string;
  relationship: string;
}) {
  return withTransaction(async (client) => {
    const res = await tenantModel.addRoommateWithLock(client, input);
    if (res.error === 'CONTRACT_NOT_FOUND') {
      throw new AppError('Không tìm thấy hợp đồng', 404, 'CONTRACT_NOT_FOUND');
    }
    if (res.error === 'CONTRACT_LIQUIDATED') {
      throw new AppError('Hợp đồng đã thanh lý, không thể thêm người ở ghép', 400, 'CONTRACT_LIQUIDATED');
    }
    if (res.error === 'R2_EXCEEDED') {
      throw new AppError(
        `Phòng đã đạt sức chứa tối đa ${res.maxOccupants} người (R2)`,
        400,
        'R2_CAPACITY_VIOLATION'
      );
    }
    return res.roommate;
  });
}

export async function removeRoommate(id: number) {
  const ok = await tenantModel.deleteRoommate(id);
  if (!ok) {
    throw new AppError('Không tìm thấy người ở ghép', 404, 'ROOMMATE_NOT_FOUND');
  }
}
