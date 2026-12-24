import { PoolClient } from 'pg';
import { withTransaction } from '../database/pool';
import * as roomModel from '../models/room.model';
import { AppError } from '../utils/errors';

async function assignTenantWithContract(
  client: PoolClient,
  roomId: number,
  tenantId: number,
  monthlyRent: number
) {
  const tenantRes = await client.query(
    `SELECT id FROM users WHERE id = $1 AND role = 'TENANT'`,
    [tenantId]
  );
  if (!tenantRes.rows[0]) {
    throw new AppError('Không tìm thấy khách thuê', 404, 'TENANT_NOT_FOUND');
  }

  const today = new Date();
  const nextYear = new Date(today.getTime() + 365 * 86400000);
  const startDate = today.toISOString().slice(0, 10);
  const endDate = nextYear.toISOString().slice(0, 10);
  const contractCode = `HD-${Date.now().toString().slice(-5)}`;

  const contractRes = await client.query<{ id: number }>(
    `INSERT INTO contracts
       (contract_code, room_id, tenant_id, start_date, end_date, monthly_rent, deposit_amount, status)
     VALUES ($1, $2, $3, $4, $5, $6, $6, 'HIEU_LUC')
     RETURNING id`,
    [contractCode, roomId, tenantId, startDate, endDate, monthlyRent]
  );

  const svcs = await client.query<{ id: number }>(
    `SELECT id FROM services WHERE is_active = TRUE`
  );
  for (const s of svcs.rows) {
    await client.query(
      `INSERT INTO contract_services (contract_id, service_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [contractRes.rows[0].id, s.id]
    );
  }

  await client.query(
    `UPDATE rooms SET status = 'DANG_THUE', updated_at = NOW() WHERE id = $1`,
    [roomId]
  );
}

export async function listRooms(filters: { status?: string; q?: string }) {
  return roomModel.listRooms(filters);
}

export async function getRoomById(id: number) {
  const room = await roomModel.getRoomById(id);
  if (!room) {
    throw new AppError('Không tìm thấy phòng trọ', 404, 'ROOM_NOT_FOUND');
  }
  return room;
}

export async function createRoom(input: {
  roomCode: string;
  areaM2: number;
  basePrice: number;
  maxOccupants: number;
  status: string;
  description: string;
  tenantId?: number | null;
}) {
  return withTransaction(async (client) => {
    const res = await client.query<{ id: number; base_price: number }>(
      `INSERT INTO rooms (room_code, area_m2, base_price, max_occupants, status, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        input.roomCode,
        input.areaM2,
        input.basePrice,
        input.maxOccupants,
        input.tenantId ? 'DANG_THUE' : input.status,
        input.description,
      ]
    );
    const room = res.rows[0];
    if (input.tenantId) {
      await assignTenantWithContract(client, room.id, input.tenantId, input.basePrice);
    }
    return room;
  });
}

export async function updateRoom(
  id: number,
  input: Partial<{
    roomCode: string;
    areaM2: number;
    basePrice: number;
    maxOccupants: number;
    status: string;
    description: string;
    tenantId: number | null;
  }>
) {
  const existing = await roomModel.getRoomById(id);
  if (!existing) {
    throw new AppError('Không tìm thấy phòng trọ', 404, 'ROOM_NOT_FOUND');
  }
  if (
    input.maxOccupants !== undefined &&
    input.maxOccupants < existing.current_occupants
  ) {
    throw new AppError(
      `Sức chứa tối đa không thể nhỏ hơn số người đang ở hiện tại (${existing.current_occupants})`,
      400,
      'R2_CAPACITY_VIOLATION'
    );
  }

  return withTransaction(async (client) => {
    const updated = await roomModel.updateRoom(id, input);

    if (input.tenantId !== undefined) {
      if (input.tenantId === null && existing.active_contract_id) {
        await client.query(
          `UPDATE contracts
           SET status = 'DA_THANH_LY', liquidation_date = CURRENT_DATE,
               liquidation_note = 'Gỡ khách thuê khi chỉnh sửa phòng', updated_at = NOW()
           WHERE id = $1`,
          [existing.active_contract_id]
        );
        if (input.status !== 'BAO_TRI') {
          await client.query(
            `UPDATE rooms SET status = 'TRONG', updated_at = NOW() WHERE id = $1`,
            [id]
          );
        }
      } else if (typeof input.tenantId === 'number') {
        if (existing.active_contract_id) {
          const tenantRes = await client.query(
            `SELECT id FROM users WHERE id = $1 AND role = 'TENANT'`,
            [input.tenantId]
          );
          if (!tenantRes.rows[0]) {
            throw new AppError('Không tìm thấy khách thuê', 404, 'TENANT_NOT_FOUND');
          }
          await client.query(
            `UPDATE contracts SET tenant_id = $1, updated_at = NOW() WHERE id = $2`,
            [input.tenantId, existing.active_contract_id]
          );
        } else {
          await assignTenantWithContract(
            client,
            id,
            input.tenantId,
            input.basePrice ?? existing.base_price
          );
        }
      }
    }

    return updated;
  });
}

export async function deleteRoom(id: number) {
  const existing = await roomModel.getRoomById(id);
  if (!existing) {
    throw new AppError('Không tìm thấy phòng trọ', 404, 'ROOM_NOT_FOUND');
  }
  if (existing.active_contract_id) {
    throw new AppError('Không thể xóa phòng đang có hợp đồng hiệu lực', 400, 'ROOM_IN_USE');
  }
  await roomModel.deleteRoom(id);
}
