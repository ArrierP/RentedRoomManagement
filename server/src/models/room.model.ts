import { query } from '../database/pool';

export interface RoomListRow {
  id: number;
  room_code: string;
  area_m2: string;
  base_price: number;
  max_occupants: number;
  status: string;
  description: string;
  active_contract_id: number | null;
  tenant_id: number | null;
  tenant_name: string | null;
  current_occupants: number;
}

export async function listRooms(filters: { status?: string; q?: string }): Promise<RoomListRow[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.status) {
    params.push(filters.status);
    conditions.push(`r.status = $${params.length}`);
  }
  if (filters.q) {
    params.push(`%${filters.q}%`);
    conditions.push(`(r.room_code ILIKE $${params.length} OR COALESCE(u.full_name, '') ILIKE $${params.length})`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const res = await query<RoomListRow>(
    `SELECT r.id, r.room_code, r.area_m2, r.base_price, r.max_occupants, r.status, r.description,
            c.id AS active_contract_id,
            c.tenant_id,
            u.full_name AS tenant_name,
            CASE WHEN c.id IS NULL THEN 0 ELSE (1 + COALESCE(rm.cnt, 0))::int END AS current_occupants
     FROM rooms r
     LEFT JOIN contracts c ON c.room_id = r.id AND c.status IN ('HIEU_LUC', 'SAP_HET_HAN')
     LEFT JOIN users u ON u.id = c.tenant_id
     LEFT JOIN (
       SELECT contract_id, COUNT(*)::int AS cnt FROM roommates GROUP BY contract_id
     ) rm ON rm.contract_id = c.id
     ${where}
     ORDER BY r.room_code ASC`,
    params
  );
  return res.rows;
}

export async function getRoomById(id: number) {
  const res = await query<RoomListRow>(
    `SELECT r.id, r.room_code, r.area_m2, r.base_price, r.max_occupants, r.status, r.description,
            c.id AS active_contract_id,
            c.tenant_id,
            u.full_name AS tenant_name,
            CASE WHEN c.id IS NULL THEN 0 ELSE (1 + COALESCE(rm.cnt, 0))::int END AS current_occupants
     FROM rooms r
     LEFT JOIN contracts c ON c.room_id = r.id AND c.status IN ('HIEU_LUC', 'SAP_HET_HAN')
     LEFT JOIN users u ON u.id = c.tenant_id
     LEFT JOIN (
       SELECT contract_id, COUNT(*)::int AS cnt FROM roommates GROUP BY contract_id
     ) rm ON rm.contract_id = c.id
     WHERE r.id = $1`,
    [id]
  );
  return res.rows[0] ?? null;
}

export async function createRoom(data: {
  roomCode: string;
  areaM2: number;
  basePrice: number;
  maxOccupants: number;
  status: string;
  description: string;
}) {
  const res = await query(
    `INSERT INTO rooms (room_code, area_m2, base_price, max_occupants, status, description)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [data.roomCode, data.areaM2, data.basePrice, data.maxOccupants, data.status, data.description]
  );
  return res.rows[0];
}

export async function updateRoom(
  id: number,
  data: Partial<{
    roomCode: string;
    areaM2: number;
    basePrice: number;
    maxOccupants: number;
    status: string;
    description: string;
  }>
) {
  const fields: string[] = [];
  const params: unknown[] = [];

  const map: Record<string, unknown> = {
    room_code: data.roomCode,
    area_m2: data.areaM2,
    base_price: data.basePrice,
    max_occupants: data.maxOccupants,
    status: data.status,
    description: data.description,
  };

  for (const [col, val] of Object.entries(map)) {
    if (val !== undefined) {
      params.push(val);
      fields.push(`${col} = $${params.length}`);
    }
  }

  if (fields.length === 0) return getRoomById(id);

  params.push(id);
  const res = await query(
    `UPDATE rooms SET ${fields.join(', ')}, updated_at = NOW() WHERE id = $${params.length} RETURNING *`,
    params
  );
  return res.rows[0] ?? null;
}

export async function deleteRoom(id: number): Promise<boolean> {
  const res = await query(`DELETE FROM rooms WHERE id = $1`, [id]);
  return (res.rowCount ?? 0) > 0;
}
