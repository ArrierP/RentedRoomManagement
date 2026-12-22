import { NextFunction, Request, Response } from 'express';
import * as invoiceService from '../services/invoice.service';
import { generateInvoicePdfBuffer } from '../services/pdf.service';

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await invoiceService.listInvoices(
      req.query as { month?: number; year?: number; status?: string; q?: string }
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await invoiceService.getInvoiceDetail(Number(req.params.id), req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function generate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await invoiceService.generateMonthlyInvoice(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function pay(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await invoiceService.payInvoice(Number(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function downloadPdf(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const invoice = await invoiceService.getInvoiceDetail(Number(req.params.id), req.user);
    const buffer = await generateInvoicePdfBuffer(invoice);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${invoice.invoice_code}.pdf"`
    );
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}
