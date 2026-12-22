import { NextFunction, Request, Response } from 'express';
import { getActiveContractForTenant } from '../models/contract.model';
import { listInvoices } from '../models/invoice.model';
import { listMeterReadingsForTenant } from '../models/meter.model';

export async function myDashboard(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const [contract, invoices, meters] = await Promise.all([
      getActiveContractForTenant(userId),
      listInvoices({ tenantUserId: userId }),
      listMeterReadingsForTenant(userId),
    ]);
    res.json({
      success: true,
      data: {
        contract,
        invoices,
        meters,
      },
    });
  } catch (err) {
    next(err);
  }
}
