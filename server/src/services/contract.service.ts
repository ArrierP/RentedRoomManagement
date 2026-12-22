import { withTransaction } from '../database/pool';
import * as contractModel from '../models/contract.model';
import { AppError } from '../utils/errors';

export async function listContracts(filters: { status?: string; q?: string }) {
  return contractModel.listContracts(filters);
}

export async function getContractById(id: number) {
  const detail = await contractModel.getContractDetail(id);
  if (!detail) {
    throw new AppError('Không tìm thấy hợp đồng', 404, 'CONTRACT_NOT_FOUND');
  }
  return detail;
}

export async function createContract(input: {
  roomId: number;
  tenantId: number;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  depositAmount: number;
  serviceIds?: number[];
}) {
  return withTransaction(async (client) => {
    const room = await contractModel.lockRoomForContract(client, input.roomId);
    if (!room) {
      throw new AppError('Không tìm thấy phòng trọ', 404, 'ROOM_NOT_FOUND');
    }
    // BR02: Room must be TRONG
    if (room.status !== 'TRONG') {
      throw new AppError(
        `Phòng ${room.room_code} hiện không ở trạng thái Trống (BR02)`,
        400,
        'BR02_ROOM_NOT_EMPTY'
      );
    }

    const tenantRes = await client.query(`SELECT id FROM users WHERE id = $1 AND role = 'TENANT'`, [
      input.tenantId,
    ]);
    if (!tenantRes.rows[0]) {
      throw new AppError('Không tìm thấy khách thuê', 404, 'TENANT_NOT_FOUND');
    }

    const contractCode = `HD-${Date.now().toString().slice(-5)}`;
    const contract = await contractModel.insertContract(client, {
      contractCode,
      roomId: input.roomId,
      tenantId: input.tenantId,
      startDate: input.startDate,
      endDate: input.endDate,
      monthlyRent: input.monthlyRent,
      depositAmount: input.depositAmount,
    });

    // BR01: Update room status to DANG_THUE
    await client.query(`UPDATE rooms SET status = 'DANG_THUE', updated_at = NOW() WHERE id = $1`, [
      input.roomId,
    ]);

    let serviceIds = input.serviceIds;
    if (!serviceIds || serviceIds.length === 0) {
      const svcs = await client.query<{ id: number }>(
        `SELECT id FROM services WHERE is_active = TRUE`
      );
      serviceIds = svcs.rows.map((s) => s.id);
    }
    for (const sid of serviceIds) {
      await client.query(
        `INSERT INTO contract_services (contract_id, service_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [contract.id, sid]
      );
    }

    return contract;
  });
}

export async function renewContract(
  id: number,
  input: { endDate: string; monthlyRent?: number }
) {
  return withTransaction(async (client) => {
    const existingRes = await client.query<{
      id: number;
      room_id: number;
      start_date: string;
      status: string;
      monthly_rent: number;
    }>(`SELECT id, room_id, start_date, status, monthly_rent FROM contracts WHERE id = $1 FOR UPDATE`, [id]);

    const contract = existingRes.rows[0];
    if (!contract) {
      throw new AppError('Không tìm thấy hợp đồng', 404, 'CONTRACT_NOT_FOUND');
    }
    if (contract.status === 'DA_THANH_LY') {
      throw new AppError('Không thể gia hạn hợp đồng đã thanh lý', 400, 'CONTRACT_LIQUIDATED');
    }
    if (new Date(input.endDate) <= new Date(contract.start_date)) {
      throw new AppError('Ngày kết thúc mới phải lớn hơn ngày bắt đầu (BR08)', 400, 'BR08_INVALID_DATES');
    }

    const updated = await client.query(
      `UPDATE contracts
       SET end_date = $1, monthly_rent = $2, status = 'HIEU_LUC', updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [input.endDate, input.monthlyRent ?? contract.monthly_rent, id]
    );

    await client.query(
      `UPDATE rooms SET status = 'DANG_THUE', updated_at = NOW() WHERE id = $1 AND status = 'SAP_TRA'`,
      [contract.room_id]
    );

    return updated.rows[0];
  });
}

export async function liquidateContract(
  id: number,
  input: { liquidationDate: string; deductionAmount: number; note: string }
) {
  return withTransaction(async (client) => {
    const existingRes = await client.query<{
      id: number;
      room_id: number;
      deposit_amount: number;
      status: string;
    }>(`SELECT id, room_id, deposit_amount, status FROM contracts WHERE id = $1 FOR UPDATE`, [id]);

    const contract = existingRes.rows[0];
    if (!contract) {
      throw new AppError('Không tìm thấy hợp đồng', 404, 'CONTRACT_NOT_FOUND');
    }
    if (contract.status === 'DA_THANH_LY') {
      throw new AppError('Hợp đồng này đã được thanh lý trước đó', 400, 'ALREADY_LIQUIDATED');
    }

    const refundAmount = contract.deposit_amount - input.deductionAmount;

    const updated = await client.query(
      `UPDATE contracts
       SET status = 'DA_THANH_LY',
           liquidation_date = $1,
           deduction_amount = $2,
           refund_amount = $3,
           liquidation_note = $4,
           updated_at = NOW()
       WHERE id = $5
       RETURNING *`,
      [input.liquidationDate, input.deductionAmount, refundAmount, input.note, id]
    );

    // BR06: Update room status back to TRONG
    await client.query(`UPDATE rooms SET status = 'TRONG', updated_at = NOW() WHERE id = $1`, [
      contract.room_id,
    ]);

    return updated.rows[0];
  });
}
