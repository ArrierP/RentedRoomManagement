import { PoolClient } from 'pg';
import { query } from '../database/pool';

export interface UnifiedOccupantRow {
  record_id: number;
  kind: 'TENANT' | 'ROOMMATE';
  full_name: string;
  role_label: string;
  cccd: string;
  phone: string;
  hometown: string;
  room_code: string | null;
  contract_id: number | null;
  has_account: boolean;
}

export async function listTenantsAndRoommates(filters: {
  q?: string;
  roomCode?: string;
}): Promise<UnifiedOccupantRow[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.roomCode) {
    params.push(filters.roomCode);
    conditions.push(`room_code = $${params.length}`);
  }
  if (filters.q) {
    params.push(`%${filters.q}%`);
    conditions.push(
      `(full_name ILIKE $${params.length} OR cccd ILIKE $${params.length} OR phone ILIKE $${params.length} OR COALESCE(room_code, '') ILIKE $${params.length})`
    );
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const res = await query<UnifiedOccupantRow>(
    `SELECT * FROM (
       SELECT u.id AS record_id,
              'TENANT'::text AS kind,
              u.full_name,
              'Khách thuê chính'::text AS role_label,
              u.cccd,
              u.phone,
              COALESCE(u.hometown, '') AS hometown,
              r.room_code,
              c.id AS contract_id,
              (a.id IS NOT NULL) AS has_account
       FROM users u
       LEFT JOIN accounts a ON a.user_id = u.id
       LEFT JOIN contracts c ON c.tenant_id = u.id AND c.status IN ('HIEU_LUC', 'SAP_HET_HAN')
       LEFT JOIN rooms r ON r.id = c.room_id
       WHERE u.role = 'TENANT'

       UNION ALL

       SELECT rm.id AS record_id,
              'ROOMMATE'::text AS kind,
              rm.full_name,
              'Người ở ghép'::text AS role_label,
              rm.cccd,
              rm.phone,
              COALESCE(rm.hometown, '') AS hometown,
              r.room_code,
              c.id AS contract_id,
              FALSE AS has_account
       FROM roommates rm
       JOIN contracts c ON c.id = rm.contract_id AND c.status IN ('HIEU_LUC', 'SAP_HET_HAN')
       JOIN rooms r ON r.id = c.room_id
     ) AS combined
     ${where}
     ORDER BY room_code NULLS LAST, kind DESC, full_name ASC`,
    params
  );

  return res.rows;
}

export async function listPrimaryTenants() {
  const res = await query(
    `SELECT id, full_name, phone, cccd, hometown, date_of_birth
     FROM users
     WHERE role = 'TENANT'
     ORDER BY full_name ASC`
  );
  return res.rows;
}

export async function createTenantUser(
  client: PoolClient,
  data: {
    fullName: string;
    phone: string;
    cccd: string;
    hometown: string;
    dateOfBirth?: string | null;
  }
) {
  const res = await client.query<{
    id: number;
    full_name: string;
    phone: string;
    cccd: string;
    hometown: string;
  }>(
    `INSERT INTO users (full_name, phone, cccd, hometown, date_of_birth, role)
     VALUES ($1, $2, $3, $4, $5, 'TENANT')
     RETURNING id, full_name, phone, cccd, hometown`,
    [data.fullName, data.phone, data.cccd, data.hometown, data.dateOfBirth || null]
  );
  return res.rows[0];
}

export async function updateTenantUser(
  id: number,
  data: Partial<{
    fullName: string;
    phone: string;
    cccd: string;
    hometown: string;
    dateOfBirth: string | null;
  }>
) {
  const fields: string[] = [];
  const params: unknown[] = [];
  const map: Record<string, unknown> = {
    full_name: data.fullName,
    phone: data.phone,
    cccd: data.cccd,
    hometown: data.hometown,
    date_of_birth: data.dateOfBirth,
  };

  for (const [col, val] of Object.entries(map)) {
    if (val !== undefined) {
      params.push(val);
      fields.push(`${col} = $${params.length}`);
    }
  }
  if (fields.length === 0) {
    const existing = await query(`SELECT * FROM users WHERE id = $1 AND role = 'TENANT'`, [id]);
    return existing.rows[0] ?? null;
  }

  params.push(id);
  const res = await query(
    `UPDATE users SET ${fields.join(', ')}, updated_at = NOW()
     WHERE id = $${params.length} AND role = 'TENANT'
     RETURNING id, full_name, phone, cccd, hometown, date_of_birth`,
    params
  );
  return res.rows[0] ?? null;
}

export async function addRoommateWithLock(
  client: PoolClient,
  data: {
    contractId: number;
    fullName: string;
    cccd: string;
    phone: string;
    hometown: string;
    relationship: string;
  }
) {
  // Lock contract & room row for R2 check
  const contractRes = await client.query<{
    id: number;
    status: string;
    max_occupants: number;
  }>(
    `SELECT c.id, c.status, r.max_occupants
     FROM contracts c
     JOIN rooms r ON r.id = c.room_id
     WHERE c.id = $1
     FOR UPDATE OF c, r`,
    [data.contractId]
  );

  const contract = contractRes.rows[0];
  if (!contract) {
    return { error: 'CONTRACT_NOT_FOUND' as const };
  }
  if (contract.status === 'DA_THANH_LY') {
    return { error: 'CONTRACT_LIQUIDATED' as const };
  }

  const countRes = await client.query<{ cnt: number }>(
    `SELECT COUNT(*)::int AS cnt FROM roommates WHERE contract_id = $1`,
    [data.contractId]
  );
  const totalOccupants = 1 + countRes.rows[0].cnt;
  if (totalOccupants + 1 > contract.max_occupants) {
    return {
      error: 'R2_EXCEEDED' as const,
      maxOccupants: contract.max_occupants,
    };
  }

  const inserted = await client.query(
    `INSERT INTO roommates (contract_id, full_name, cccd, phone, hometown, relationship)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      data.contractId,
      data.fullName,
      data.cccd,
      data.phone,
      data.hometown,
      data.relationship,
    ]
  );

  return { roommate: inserted.rows[0] };
}

export async function updateRoommate(
  id: number,
  data: Partial<{
    fullName: string;
    cccd: string;
    phone: string;
    hometown: string;
    relationship: string;
  }>
) {
  const fields: string[] = [];
  const params: unknown[] = [];
  const map: Record<string, unknown> = {
    full_name: data.fullName,
    cccd: data.cccd,
    phone: data.phone,
    hometown: data.hometown,
    relationship: data.relationship,
  };
  for (const [col, val] of Object.entries(map)) {
    if (val !== undefined) {
      params.push(val);
      fields.push(`${col} = $${params.length}`);
    }
  }
  if (fields.length === 0) {
    const existing = await query(`SELECT * FROM roommates WHERE id = $1`, [id]);
    return existing.rows[0] ?? null;
  }
  params.push(id);
  const res = await query(
    `UPDATE roommates SET ${fields.join(', ')} WHERE id = $${params.length} RETURNING *`,
    params
  );
  return res.rows[0] ?? null;
}

export async function deleteRoommate(id: number): Promise<boolean> {
  const res = await query(`DELETE FROM roommates WHERE id = $1`, [id]);
  return (res.rowCount ?? 0) > 0;
}
