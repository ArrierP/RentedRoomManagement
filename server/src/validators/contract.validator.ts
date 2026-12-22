import { z } from 'zod';

export const createContractSchema = z
  .object({
    roomId: z.coerce.number().int().positive(),
    tenantId: z.coerce.number().int().positive(),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày bắt đầu phải có dạng YYYY-MM-DD'),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày kết thúc phải có dạng YYYY-MM-DD'),
    monthlyRent: z.coerce.number().int().min(0),
    depositAmount: z.coerce.number().int().min(0),
    serviceIds: z.array(z.coerce.number().int().positive()).optional(),
  })
  .refine((data) => new Date(data.endDate) > new Date(data.startDate), {
    message: 'Ngày kết thúc phải lớn hơn ngày bắt đầu (BR08)',
    path: ['endDate'],
  });

export const renewContractSchema = z.object({
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày kết thúc mới phải có dạng YYYY-MM-DD'),
  monthlyRent: z.coerce.number().int().min(0).optional(),
});

export const liquidateContractSchema = z.object({
  liquidationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày thanh lý phải có dạng YYYY-MM-DD'),
  deductionAmount: z.coerce.number().int().min(0).default(0),
  note: z.string().trim().max(500).optional().default(''),
});

export const contractQuerySchema = z.object({
  status: z.enum(['HIEU_LUC', 'SAP_HET_HAN', 'DA_THANH_LY']).optional(),
  q: z.string().trim().optional(),
});
