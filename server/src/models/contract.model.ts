import { PoolClient } from 'pg';
import { query } from '../database/pool';

export async function listContracts(filters: { status?: string; q?: string }) {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.status) {
    params.push(filters.status);
    conditions.push(`c.status = $${params.length}`);
  }
  if (filters.q) {
    params.push(`%${filters.q}%`);
    conditions.push(
      `(c.contract_code ILIKE $${params.length} OR r.room_code ILIKE $${params.length} OR u.full_name ILIKE $${params.length})`
    );
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const res = await query(
    `SELECT c.*, r.room_code, r.max_occupants, u.full_name AS tenant_name, u.phone AS tenant_phone, u.cccd AS tenant_cccd,
            (1 + COALESCE(rm.cnt, 0))::int AS current_occupants
     FROM contracts c
     JOIN rooms r ON r.id = c.room_id
     JOIN users u ON u.id = c.tenant_id
     LEFT JOIN (SELECT contract_id, COUNT(*)::int AS cnt FROM roommates GROUP BY contract_id) rm ON rm.contract_id = c.id
     ${where}
     ORDER BY c.created_at DESC`,
    params
  );
  return res.rows;
}

export async function getContractDetail(id: number) {
  const res = await query(
    `SELECT c.*, r.room_code, r.area_m2, r.max_occupants, u.full_name AS tenant_name, u.phone AS tenant_phone, u.cccd AS tenant_cccd
     FROM contracts c
     JOIN rooms r ON r.id = c.room_id
     JOIN users u ON u.id = c.tenant_id
     WHERE c.id = $1`,
    [id]
  );
  if (!res.rows[0]) return null;

  const roommates = await query(
    `SELECT * FROM roommates WHERE contract_id = $1 ORDER BY created_at ASC`,
    [id]
  );
  const services = await query(
    `SELECT s.id, s.code, s.name, s.unit, COALESCE(cs.custom_price, s.unit_price) AS unit_price, s.is_metered
     FROM contract_services cs
     JOIN services s ON s.id = cs.service_id
     WHERE cs.contract_id = $1`,
    [id]
  );

  return {
    ...res.rows[0],
    roommates: roommates.rows,
    services: services.rows,
  };
}

export async function getActiveContractForTenant(tenantUserId: number) {
  const res = await query(
    `SELECT c.id FROM contracts c
     WHERE c.tenant_id = $1 AND c.status IN ('HIEU_LUC', 'SAP_HET_HAN')
     ORDER BY c.created_at DESC LIMIT 1`,
    [tenantUserId]
  );
  if (!res.rows[0]) return null;
  return getContractDetail(res.rows[0].id);
}

export async function lockRoomForContract(client: PoolClient, roomId: number) {
  const res = await client.query<{ id: number; status: string; room_code: string }>(
    `SELECT id, status, room_code FROM rooms WHERE id = $1 FOR UPDATE`,
    [roomId]
  );
  return res.rows[0] ?? null;
}

export async function insertContract(
  client: PoolClient,
  data: {
    contractCode: string;
    roomId: number;
    tenantId: number;
    startDate: string;
    endDate: string;
    monthlyRent: number;
    depositAmount: number;
  }
) {
  const res = await client.query(
    `INSERT INTO contracts (contract_code, room_id, tenant_id, start_date, end_date, monthly_rent, deposit_amount, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'HIEU_LUC')
     RETURNING *`,
    [
      data.contractCode,
      data.roomId,
      data.tenantId,
      data.startDate,
      data.endDate,
      data.monthlyRent,
      data.depositAmount,
    ]
  );
  return res.rows[0];
}
