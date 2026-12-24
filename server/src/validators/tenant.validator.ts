import { z } from 'zod';

const phoneRegex = /^(0|\+84)[0-9]{9}$/;
const cccdRegex = /^[0-9]{12}$/;

export const createTenantSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(120),
  phone: z.string().trim().regex(phoneRegex, 'Số điện thoại không hợp lệ'),
  cccd: z.string().trim().regex(cccdRegex, 'CCCD phải gồm đúng 12 chữ số'),
  hometown: z.string().trim().max(200).optional().default(''),
  dateOfBirth: z.string().optional().nullable(),
  roomId: z.coerce.number().int().positive().nullable().optional(),
  createAccount: z.boolean().optional().default(false),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự').optional(),
});

export const updateTenantSchema = createTenantSchema
  .omit({ createAccount: true, password: true, roomId: true })
  .partial();

export const updateRoommateSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(120).optional(),
  cccd: z.string().trim().regex(cccdRegex, 'CCCD phải gồm đúng 12 chữ số').optional(),
  phone: z.string().trim().regex(phoneRegex, 'Số điện thoại không hợp lệ').optional(),
  hometown: z.string().trim().max(200).optional(),
  relationship: z.string().trim().max(60).optional(),
});

export const createRoommateSchema = z.object({
  contractId: z.coerce.number().int().positive(),
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(120),
  cccd: z.string().trim().regex(cccdRegex, 'CCCD phải gồm đúng 12 chữ số'),
  phone: z.string().trim().regex(phoneRegex, 'Số điện thoại không hợp lệ'),
  hometown: z.string().trim().max(200).optional().default(''),
  relationship: z.string().trim().max(60).optional().default('Bạn ở ghép'),
});

export const tenantQuerySchema = z.object({
  q: z.string().trim().optional(),
  roomCode: z.string().trim().optional(),
});
