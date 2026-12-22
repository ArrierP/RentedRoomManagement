import { NextFunction, Request, Response } from 'express';
import * as contractService from '../services/contract.service';

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await contractService.listContracts(req.query as { status?: string; q?: string });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await contractService.getContractById(Number(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await contractService.createContract(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function renew(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await contractService.renewContract(Number(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function liquidate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await contractService.liquidateContract(Number(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
