import { NextFunction, Request, Response } from 'express';
import * as roomService from '../services/room.service';

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await roomService.listRooms(req.query as { status?: string; q?: string });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await roomService.getRoomById(Number(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await roomService.createRoom(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await roomService.updateRoom(Number(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await roomService.deleteRoom(Number(req.params.id));
    res.json({ success: true, message: 'Đã xóa phòng trọ' });
  } catch (err) {
    next(err);
  }
}
