import { z } from 'zod';

export const meterQuerySchema = z.object({
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});

export const recordMeterSchema = z
  .object({
    roomId: z.coerce.number().int().positive(),
    billingMonth: z.coerce.number().int().min(1).max(12),
    billingYear: z.coerce.number().int().min(2000).max(2100),
    electricOld: z.coerce.number().int().min(0),
    electricNew: z.coerce.number().int().min(0),
    waterOld: z.coerce.number().int().min(0),
    waterNew: z.coerce.number().int().min(0),
  })
  .refine((d) => d.electricNew >= d.electricOld, {
    message: 'Chỉ số điện mới phải lớn hơn hoặc bằng chỉ số cũ (BR03)',
    path: ['electricNew'],
  })
  .refine((d) => d.waterNew >= d.waterOld, {
    message: 'Chỉ số nước mới phải lớn hơn hoặc bằng chỉ số cũ (BR03)',
    path: ['waterNew'],
  });

export const updateServiceSchema = z.object({
  unitPrice: z.coerce.number().int().min(0),
  isActive: z.boolean().optional(),
});
