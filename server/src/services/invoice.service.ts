import { withTransaction } from '../database/pool';
import * as invoiceModel from '../models/invoice.model';
import { AppError } from '../utils/errors';

export async function listInvoices(filters: {
  month?: number;
  year?: number;
  status?: string;
  q?: string;
}) {
  return invoiceModel.listInvoices(filters);
}

export async function getInvoiceDetail(id: number, requester?: { userId: number; role: string }) {
  const invoice = await invoiceModel.getInvoiceDetail(id);
  if (!invoice) {
    throw new AppError('Không tìm thấy hóa đơn', 404, 'INVOICE_NOT_FOUND');
  }
  if (requester?.role === 'TENANT' && invoice.tenant_id !== requester.userId) {
    throw new AppError('Bạn không có quyền xem hóa đơn này', 403, 'FORBIDDEN');
  }
  return invoice;
}

export async function generateMonthlyInvoice(input: {
  contractId: number;
  billingMonth: number;
  billingYear: number;
}) {
  return withTransaction(async (client) => {
    const contractRes = await client.query<{
      id: number;
      room_id: number;
      room_code: string;
      monthly_rent: number;
      status: string;
    }>(
      `SELECT c.id, c.room_id, r.room_code, c.monthly_rent, c.status
       FROM contracts c
       JOIN rooms r ON r.id = c.room_id
       WHERE c.id = $1 FOR UPDATE OF c`,
      [input.contractId]
    );

    const contract = contractRes.rows[0];
    if (!contract) {
      throw new AppError('Không tìm thấy hợp đồng', 404, 'CONTRACT_NOT_FOUND');
    }
    if (contract.status === 'DA_THANH_LY') {
      throw new AppError('Hợp đồng đã thanh lý, không thể lập hóa đơn', 400, 'CONTRACT_LIQUIDATED');
    }

    // R3: Check duplicate invoice for (contract_id, month, year)
    const dupRes = await client.query(
      `SELECT id FROM invoices WHERE contract_id = $1 AND billing_month = $2 AND billing_year = $3`,
      [input.contractId, input.billingMonth, input.billingYear]
    );
    if (dupRes.rows.length > 0) {
      throw new AppError(
        `Hợp đồng này đã được lập hóa đơn kỳ ${String(input.billingMonth).padStart(2, '0')}/${input.billingYear} (R3)`,
        409,
        'R3_DUPLICATE_INVOICE'
      );
    }

    // UC05/UC04 prerequisite: Meter reading must exist for the period
    const meterRes = await client.query<{
      electric_old: number;
      electric_new: number;
      water_old: number;
      water_new: number;
    }>(
      `SELECT electric_old, electric_new, water_old, water_new
       FROM meter_readings
       WHERE room_id = $1 AND billing_month = $2 AND billing_year = $3`,
      [contract.room_id, input.billingMonth, input.billingYear]
    );
    const meter = meterRes.rows[0];
    if (!meter) {
      throw new AppError(
        `Phòng ${contract.room_code} chưa chốt chỉ số điện nước kỳ ${String(input.billingMonth).padStart(2, '0')}/${input.billingYear}`,
        400,
        'METER_NOT_RECORDED'
      );
    }

    // UC06: Calculate utility & fixed service charges
    const servicesRes = await client.query<{
      id: number;
      code: string;
      name: string;
      unit: string;
      unit_price: number;
      is_metered: boolean;
    }>(
      `SELECT s.id, s.code, s.name, s.unit, COALESCE(cs.custom_price, s.unit_price) AS unit_price, s.is_metered
       FROM contract_services cs
       JOIN services s ON s.id = cs.service_id
       WHERE cs.contract_id = $1 AND s.is_active = TRUE
       ORDER BY s.id ASC`,
      [input.contractId]
    );

    const items: Array<{
      serviceId: number;
      serviceName: string;
      unit: string;
      quantity: number;
      unitPrice: number;
      amount: number;
    }> = [];

    let serviceTotal = 0;

    for (const svc of servicesRes.rows) {
      let quantity = 1;
      if (svc.code === 'ELECTRIC') {
        quantity = meter.electric_new - meter.electric_old;
      } else if (svc.code === 'WATER') {
        quantity = meter.water_new - meter.water_old;
      }
      const amount = Math.round(quantity * svc.unit_price);
      serviceTotal += amount;
      items.push({
        serviceId: svc.id,
        serviceName: svc.name,
        unit: svc.unit,
        quantity,
        unitPrice: svc.unit_price,
        amount,
      });
    }

    const totalAmount = contract.monthly_rent + serviceTotal;
    const roomSuffix = contract.room_code.replace(/[^A-Za-z0-9]/g, '');
    const mm = String(input.billingMonth).padStart(2, '0');
    const yy = String(input.billingYear).slice(-2);
    const invoiceCode = `HD-${mm}${yy}-${roomSuffix}`;

    const invRes = await client.query(
      `INSERT INTO invoices
         (invoice_code, contract_id, billing_month, billing_year, room_fee, service_total, total_amount, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'CHUA_THANH_TOAN')
       RETURNING *`,
      [
        invoiceCode,
        input.contractId,
        input.billingMonth,
        input.billingYear,
        contract.monthly_rent,
        serviceTotal,
        totalAmount,
      ]
    );
    const invoice = invRes.rows[0];

    for (const item of items) {
      await client.query(
        `INSERT INTO invoice_items
           (invoice_id, service_id, service_name, unit, quantity, unit_price, amount)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          invoice.id,
          item.serviceId,
          item.serviceName,
          item.unit,
          item.quantity,
          item.unitPrice,
          item.amount,
        ]
      );
    }

    return invoiceModel.getInvoiceDetail(invoice.id);
  });
}

export async function payInvoice(
  id: number,
  input: { paymentMethod: 'TIEN_MAT' | 'CHUYEN_KHOAN'; paidAmount?: number }
) {
  return withTransaction(async (client) => {
    const res = await client.query<{
      id: number;
      status: string;
      total_amount: number;
    }>(`SELECT id, status, total_amount FROM invoices WHERE id = $1 FOR UPDATE`, [id]);

    const invoice = res.rows[0];
    if (!invoice) {
      throw new AppError('Không tìm thấy hóa đơn', 404, 'INVOICE_NOT_FOUND');
    }
    if (invoice.status === 'DA_THANH_TOAN') {
      throw new AppError('Hóa đơn này đã được thanh toán trước đó', 400, 'ALREADY_PAID');
    }
    // BR07: Must pay full amount
    if (input.paidAmount !== undefined && input.paidAmount < invoice.total_amount) {
      throw new AppError(
        `Số tiền thu (${input.paidAmount.toLocaleString('vi-VN')}đ) nhỏ hơn tổng hóa đơn (${invoice.total_amount.toLocaleString('vi-VN')}đ) (BR07)`,
        400,
        'BR07_INSUFFICIENT_PAYMENT'
      );
    }

    const updated = await client.query(
      `UPDATE invoices
       SET status = 'DA_THANH_TOAN',
           payment_method = $1,
           paid_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [input.paymentMethod, id]
    );

    return updated.rows[0];
  });
}
