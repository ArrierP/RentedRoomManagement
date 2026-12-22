import { query } from '../database/pool';

export async function listServices() {
  const res = await query(`SELECT * FROM services ORDER BY id ASC`);
  return res.rows;
}

export async function updateService(
  id: number,
  data: { unitPrice: number; isActive?: boolean }
) {
  const res = await query(
    `UPDATE services
     SET unit_price = $1, is_active = COALESCE($2, is_active)
     WHERE id = $3
     RETURNING *`,
    [data.unitPrice, data.isActive ?? null, id]
  );
  return res.rows[0] ?? null;
}

export async function listMetersByPeriod(month: number, year: number) {
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;

  const res = await query(
    `SELECT r.id AS room_id, r.room_code,
            c.id AS contract_id, u.full_name AS tenant_name,
            mr.id AS reading_id,
            COALESCE(mr.electric_old, prev.electric_new, 0) AS electric_old,
            mr.electric_new,
            COALESCE(mr.water_old, prev.water_new, 0) AS water_old,
            mr.water_new,
            mr.recorded_at
     FROM rooms r
     JOIN contracts c ON c.room_id = r.id AND c.status IN ('HIEU_LUC', 'SAP_HET_HAN')
     JOIN users u ON u.id = c.tenant_id
     LEFT JOIN meter_readings mr
       ON mr.room_id = r.id AND mr.billing_month = $1 AND mr.billing_year = $2
     LEFT JOIN meter_readings prev
       ON prev.room_id = r.id AND prev.billing_month = $3 AND prev.billing_year = $4
     ORDER BY r.room_code ASC`,
    [month, year, prevMonth, prevYear]
  );
  return res.rows;
}

export async function getActiveContractByRoom(roomId: number) {
  const res = await query<{ id: number }>(
    `SELECT id FROM contracts WHERE room_id = $1 AND status IN ('HIEU_LUC', 'SAP_HET_HAN') LIMIT 1`,
    [roomId]
  );
  return res.rows[0] ?? null;
}

export async function upsertMeterReading(data: {
  roomId: number;
  contractId: number;
  billingMonth: number;
  billingYear: number;
  electricOld: number;
  electricNew: number;
  waterOld: number;
  waterNew: number;
}) {
  const res = await query(
    `INSERT INTO meter_readings
       (room_id, contract_id, billing_month, billing_year, electric_old, electric_new, water_old, water_new)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (room_id, billing_month, billing_year)
     DO UPDATE SET
       contract_id = EXCLUDED.contract_id,
       electric_old = EXCLUDED.electric_old,
       electric_new = EXCLUDED.electric_new,
       water_old = EXCLUDED.water_old,
       water_new = EXCLUDED.water_new,
       recorded_at = NOW()
     RETURNING *`,
    [
      data.roomId,
      data.contractId,
      data.billingMonth,
      data.billingYear,
      data.electricOld,
      data.electricNew,
      data.waterOld,
      data.waterNew,
    ]
  );
  return res.rows[0];
}

export async function listMeterReadingsForTenant(tenantUserId: number) {
  const res = await query(
    `SELECT mr.*, r.room_code
     FROM meter_readings mr
     JOIN contracts c ON c.id = mr.contract_id
     JOIN rooms r ON r.id = mr.room_id
     WHERE c.tenant_id = $1
     ORDER BY mr.billing_year DESC, mr.billing_month DESC`,
    [tenantUserId]
  );
  return res.rows;
}
