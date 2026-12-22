import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors';
import { logger } from '../config/logger';

interface PgError extends Error {
  code?: string;
  constraint?: string;
  detail?: string;
}

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      code: err.code,
      message: err.message,
      details: err.details,
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(422).json({
      success: false,
      code: 'VALIDATION_ERROR',
      message: 'Dữ liệu đầu vào không hợp lệ',
      details: err.flatten().fieldErrors,
    });
    return;
  }

  const pgErr = err as PgError;
  if (pgErr.code === '23505') {
    res.status(409).json({
      success: false,
      code: 'CONFLICT',
      message: 'Dữ liệu bị trùng lặp với bản ghi đã tồn tại',
      details: pgErr.constraint,
    });
    return;
  }

  if (pgErr.code === '23503') {
    res.status(400).json({
      success: false,
      code: 'REFERENCE_ERROR',
      message: 'Không thể thực hiện do dữ liệu đang được liên kết ở mục khác',
    });
    return;
  }

  if (pgErr.code === '23514') {
    res.status(400).json({
      success: false,
      code: 'CONSTRAINT_VIOLATION',
      message: 'Dữ liệu vi phạm ràng buộc nghiệp vụ',
    });
    return;
  }

  logger.error({ err, path: req.path, method: req.method }, 'Unhandled error');
  res.status(500).json({
    success: false,
    code: 'INTERNAL_SERVER_ERROR',
    message: 'Đã xảy ra lỗi hệ thống, vui lòng thử lại sau',
  });
}
