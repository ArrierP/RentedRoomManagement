import { query } from '../database/pool';

export async function getOverviewReport() {
  const roomStats = await query<{
    total_rooms: number;
    occupied_rooms: number;
    empty_rooms: number;
    maintenance_rooms: number;
    leaving_soon_rooms: number;
  }>(`
    SELECT
      COUNT(*)::int AS total_rooms,
      COUNT(*) FILTER (WHERE status IN ('DANG_THUE', 'SAP_TRA'))::int AS occupied_rooms,
      COUNT(*) FILTER (WHERE status = 'TRONG')::int AS empty_rooms,
      COUNT(*) FILTER (WHERE status = 'BAO_TRI')::int AS maintenance_rooms,
      COUNT(*) FILTER (WHERE status = 'SAP_TRA')::int AS leaving_soon_rooms
    FROM rooms
  `);

  const invoiceStats = await query<{
    collected_total: number;
    unpaid_total: number;
    unpaid_count: number;
  }>(`
    SELECT
      COALESCE(SUM(total_amount) FILTER (WHERE status = 'DA_THANH_TOAN'), 0)::int AS collected_total,
      COALESCE(SUM(total_amount) FILTER (WHERE status = 'CHUA_THANH_TOAN'), 0)::int AS unpaid_total,
      COUNT(*) FILTER (WHERE status = 'CHUA_THANH_TOAN')::int AS unpaid_count
    FROM invoices
  `);

  const expiringContracts = await query(`
    SELECT c.id, c.contract_code, r.room_code, u.full_name AS tenant_name, c.end_date, c.status
    FROM contracts c
    JOIN rooms r ON r.id = c.room_id
    JOIN users u ON u.id = c.tenant_id
    WHERE c.status IN ('HIEU_LUC', 'SAP_HET_HAN')
      AND c.end_date <= (CURRENT_DATE + INTERVAL '45 days')
    ORDER BY c.end_date ASC
    LIMIT 10
  `);

  return {
    rooms: roomStats.rows[0],
    finance: invoiceStats.rows[0],
    expiringContracts: expiringContracts.rows,
  };
}

export async function getMonthlyRevenue(year: number) {
  const res = await query<{
    billing_month: number;
    collected: number;
    unpaid: number;
  }>(
    `SELECT billing_month,
            COALESCE(SUM(total_amount) FILTER (WHERE status = 'DA_THANH_TOAN'), 0)::int AS collected,
            COALESCE(SUM(total_amount) FILTER (WHERE status = 'CHUA_THANH_TOAN'), 0)::int AS unpaid
     FROM invoices
     WHERE billing_year = $1
     GROUP BY billing_month
     ORDER BY billing_month ASC`,
    [year]
  );
  return res.rows;
}
