import { NextFunction, Request, Response } from 'express';
import * as tenantService from '../services/tenant.service';

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await tenantService.listAll(req.query as { q?: string; roomCode?: string });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listPrimary(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await tenantService.listPrimary();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await tenantService.createTenant(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await tenantService.updateTenant(Number(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function addRoommate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await tenantService.addRoommate(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await tenantService.removeTenant(Number(req.params.id));
    res.json({ success: true, message: 'Đã xóa khách thuê' });
  } catch (err) {
    next(err);
  }
}

export async function updateRoommate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await tenantService.updateRoommate(Number(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function removeRoommate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await tenantService.removeRoommate(Number(req.params.id));
    res.json({ success: true, message: 'Đã xóa người ở ghép' });
  } catch (err) {
    next(err);
  }
}
