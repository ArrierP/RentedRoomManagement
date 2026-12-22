import { z } from 'zod';

export const invoiceQuerySchema = z.object({
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  status: z.enum(['CHUA_THANH_TOAN', 'DA_THANH_TOAN']).optional(),
  q: z.string().trim().optional(),
});

export const generateInvoiceSchema = z.object({
  contractId: z.coerce.number().int().positive(),
  billingMonth: z.coerce.number().int().min(1).max(12),
  billingYear: z.coerce.number().int().min(2000).max(2100),
});

export const payInvoiceSchema = z.object({
  paymentMethod: z.enum(['TIEN_MAT', 'CHUYEN_KHOAN']),
  paidAmount: z.coerce.number().int().min(0).optional(),
});
