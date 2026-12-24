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
  roomId?: number | null;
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
    if (input.roomId) {
      const roomRes = await client.query<{ id: number; status: string; base_price: number; room_code: string }>(
        `SELECT id, status, base_price, room_code FROM rooms WHERE id = $1 FOR UPDATE`,
        [input.roomId]
      );
      const room = roomRes.rows[0];
      if (!room) {
        throw new AppError('Không tìm thấy phòng trọ', 404, 'ROOM_NOT_FOUND');
      }
      if (room.status !== 'TRONG') {
        throw new AppError(`Phòng ${room.room_code} hiện không ở trạng thái Trống (BR02)`, 400, 'BR02_ROOM_NOT_EMPTY');
      }
      const today = new Date();
      const nextYear = new Date(today.getTime() + 365 * 86400000);
      const contractCode = `HD-${Date.now().toString().slice(-5)}`;
      const cRes = await client.query<{ id: number }>(
        `INSERT INTO contracts (contract_code, room_id, tenant_id, start_date, end_date, monthly_rent, deposit_amount, status)
         VALUES ($1, $2, $3, $4, $5, $6, $6, 'HIEU_LUC') RETURNING id`,
        [contractCode, room.id, tenant.id, today.toISOString().slice(0, 10), nextYear.toISOString().slice(0, 10), room.base_price]
      );
      const svcs = await client.query<{ id: number }>(`SELECT id FROM services WHERE is_active = TRUE`);
      for (const s of svcs.rows) {
        await client.query(`INSERT INTO contract_services (contract_id, service_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [cRes.rows[0].id, s.id]);
      }
      await client.query(`UPDATE rooms SET status = 'DANG_THUE', updated_at = NOW() WHERE id = $1`, [room.id]);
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

export async function removeTenant(id: number) {
  return withTransaction(async (client) => {
    const active = await client.query(
      `SELECT id FROM contracts WHERE tenant_id = $1 AND status IN ('HIEU_LUC', 'SAP_HET_HAN') LIMIT 1`,
      [id]
    );
    if (active.rows.length > 0) {
      throw new AppError(
        'Khách thuê đang có hợp đồng hiệu lực, vui lòng thanh lý hợp đồng trước khi xóa',
        400,
        'TENANT_IN_ACTIVE_CONTRACT'
      );
    }
    const del = await client.query(`DELETE FROM users WHERE id = $1 AND role = 'TENANT'`, [id]);
    if ((del.rowCount ?? 0) === 0) {
      throw new AppError('Không tìm thấy khách thuê', 404, 'TENANT_NOT_FOUND');
    }
  });
}

export async function updateRoommate(
  id: number,
  input: Partial<{
    fullName: string;
    cccd: string;
    phone: string;
    hometown: string;
    relationship: string;
  }>
) {
  const updated = await tenantModel.updateRoommate(id, input);
  if (!updated) {
    throw new AppError('Không tìm thấy người ở ghép', 404, 'ROOMMATE_NOT_FOUND');
  }
  return updated;
}

export async function removeRoommate(id: number) {
  const ok = await tenantModel.deleteRoommate(id);
  if (!ok) {
    throw new AppError('Không tìm thấy người ở ghép', 404, 'ROOMMATE_NOT_FOUND');
  }
}
