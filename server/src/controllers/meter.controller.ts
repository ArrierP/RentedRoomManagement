import { NextFunction, Request, Response } from 'express';
import * as meterService from '../services/meter.service';

export async function listServices(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await meterService.listServices();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateService(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await meterService.updateService(Number(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listMeters(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { month, year } = req.query as { month?: number; year?: number };
    const data = await meterService.listMeters(month, year);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function recordMeter(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await meterService.recordMeter(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
