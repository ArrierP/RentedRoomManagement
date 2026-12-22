import { NextFunction, Request, Response } from 'express';
import * as reportService from '../services/report.service';

export async function overview(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await reportService.getOverview();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function revenue(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const year = req.query.year ? Number(req.query.year) : undefined;
    const data = await reportService.getRevenue(year);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
