import { query } from '../database/pool';

export async function listInvoices(filters: {
  month?: number;
  year?: number;
  status?: string;
  q?: string;
  tenantUserId?: number;
}) {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.month) {
    params.push(filters.month);
    conditions.push(`i.billing_month = $${params.length}`);
  }
  if (filters.year) {
    params.push(filters.year);
    conditions.push(`i.billing_year = $${params.length}`);
  }
  if (filters.status) {
    params.push(filters.status);
    conditions.push(`i.status = $${params.length}`);
  }
  if (filters.tenantUserId) {
    params.push(filters.tenantUserId);
    conditions.push(`c.tenant_id = $${params.length}`);
  }
  if (filters.q) {
    params.push(`%${filters.q}%`);
    conditions.push(
      `(i.invoice_code ILIKE $${params.length} OR r.room_code ILIKE $${params.length} OR u.full_name ILIKE $${params.length})`
    );
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const res = await query(
    `SELECT i.*, c.contract_code, c.tenant_id, r.room_code, u.full_name AS tenant_name, u.phone AS tenant_phone
     FROM invoices i
     JOIN contracts c ON c.id = i.contract_id
     JOIN rooms r ON r.id = c.room_id
     JOIN users u ON u.id = c.tenant_id
     ${where}
     ORDER BY i.billing_year DESC, i.billing_month DESC, i.created_at DESC`,
    params
  );
  return res.rows;
}

export interface InvoiceRow {
  id: number;
  invoice_code: string;
  contract_id: number;
  contract_code: string;
  tenant_id: number;
  room_code: string;
  tenant_name: string;
  tenant_phone: string;
  billing_month: number;
  billing_year: number;
  room_fee: number;
  service_total: number;
  total_amount: number;
  status: string;
  payment_method: string | null;
  paid_at: string | Date | null;
  created_at: string | Date;
}

export interface InvoiceItemRow {
  id: number;
  invoice_id: number;
  service_id: number | null;
  service_name: string;
  unit: string;
  quantity: string | number;
  unit_price: number;
  amount: number;
}

export async function getInvoiceDetail(id: number) {
  const res = await query<InvoiceRow>(
    `SELECT i.*, c.contract_code, c.tenant_id, r.room_code, u.full_name AS tenant_name, u.phone AS tenant_phone
     FROM invoices i
     JOIN contracts c ON c.id = i.contract_id
     JOIN rooms r ON r.id = c.room_id
     JOIN users u ON u.id = c.tenant_id
     WHERE i.id = $1`,
    [id]
  );
  if (!res.rows[0]) return null;

  const itemsRes = await query<InvoiceItemRow>(
    `SELECT * FROM invoice_items WHERE invoice_id = $1 ORDER BY id ASC`,
    [id]
  );

  return {
    ...res.rows[0],
    items: itemsRes.rows,
  };
}
