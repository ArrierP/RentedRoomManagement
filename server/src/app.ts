import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { httpLogger } from './config/logger';
import { errorHandler } from './middlewares/error.middleware';
import authRouter from './routers/auth.router';
import contractRouter from './routers/contract.router';
import invoiceRouter from './routers/invoice.router';
import meterRouter from './routers/meter.router';
import portalRouter from './routers/portal.router';
import reportRouter from './routers/report.router';
import roomRouter from './routers/room.router';
import tenantRouter from './routers/tenant.router';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_ORIGIN,
      credentials: true,
    })
  );
  app.use(express.json());
  app.use(httpLogger);

  app.get('/api/v1/health', (_req, res) => {
    res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/rooms', roomRouter);
  app.use('/api/v1/tenants', tenantRouter);
  app.use('/api/v1/contracts', contractRouter);
  app.use('/api/v1/meters', meterRouter);
  app.use('/api/v1/invoices', invoiceRouter);
  app.use('/api/v1/reports', reportRouter);
  app.use('/api/v1/portal', portalRouter);

  app.use((_req, res) => {
    res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'API endpoint không tồn tại' });
  });

  app.use(errorHandler);

  return app;
}
