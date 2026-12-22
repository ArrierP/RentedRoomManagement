import { z } from 'zod';

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Vui lòng nhập email hoặc số điện thoại'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(120),
  username: z.string().trim().min(3, 'Tên đăng nhập tối thiểu 3 ký tự').max(120),
  phone: z.string().trim().regex(/^(0|\+84)[0-9]{9}$/, 'Số điện thoại không hợp lệ'),
  cccd: z.string().trim().regex(/^[0-9]{12}$/, 'CCCD phải gồm đúng 12 chữ số').optional(),
  hometown: z.string().trim().max(200).optional().default(''),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự').max(100),
  role: z.enum(['LANDLORD', 'TENANT']).optional().default('LANDLORD'),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
