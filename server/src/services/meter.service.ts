import * as meterModel from '../models/meter.model';
import { AppError } from '../utils/errors';

export async function listServices() {
  return meterModel.listServices();
}

export async function updateService(
  id: number,
  input: { unitPrice: number; isActive?: boolean }
) {
  const updated = await meterModel.updateService(id, input);
  if (!updated) {
    throw new AppError('Không tìm thấy dịch vụ', 404, 'SERVICE_NOT_FOUND');
  }
  return updated;
}

export async function listMeters(month?: number, year?: number) {
  const now = new Date();
  const m = month ?? now.getMonth() + 1;
  const y = year ?? now.getFullYear();
  return {
    month: m,
    year: y,
    items: await meterModel.listMetersByPeriod(m, y),
  };
}

export async function recordMeter(input: {
  roomId: number;
  billingMonth: number;
  billingYear: number;
  electricOld: number;
  electricNew: number;
  waterOld: number;
  waterNew: number;
}) {
  const activeContract = await meterModel.getActiveContractByRoom(input.roomId);
  if (!activeContract) {
    throw new AppError(
      'Phòng này chưa có hợp đồng hiệu lực để ghi chỉ số',
      400,
      'NO_ACTIVE_CONTRACT'
    );
  }
  return meterModel.upsertMeterReading({
    ...input,
    contractId: activeContract.id,
  });
}
