import { z } from 'zod';

export const roomStatusEnum = z.enum(['TRONG', 'DANG_THUE', 'SAP_TRA', 'BAO_TRI']);

export const createRoomSchema = z.object({
  roomCode: z.string().trim().min(1, 'Mã phòng không được để trống').max(30),
  areaM2: z.coerce.number().positive('Diện tích phải lớn hơn 0'),
  basePrice: z.coerce.number().int().min(0, 'Giá thuê không hợp lệ'),
  maxOccupants: z.coerce.number().int().min(1, 'Số người tối đa phải >= 1').max(20),
  status: roomStatusEnum.optional().default('TRONG'),
  description: z.string().trim().max(500).optional().default(''),
  tenantId: z.coerce.number().int().positive().nullable().optional(),
});

export const updateRoomSchema = createRoomSchema.partial();

export const roomQuerySchema = z.object({
  status: roomStatusEnum.optional(),
  q: z.string().trim().optional(),
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});
