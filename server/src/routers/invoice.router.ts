import { Router } from 'express';
import * as invoiceController from '../controllers/invoice.controller';
import { authenticate, requireRole } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  generateInvoiceSchema,
  invoiceQuerySchema,
  payInvoiceSchema,
} from '../validators/invoice.validator';
import { idParamSchema } from '../validators/room.validator';

const router = Router();

router.use(authenticate);

// Both LANDLORD and TENANT can view detail & download PDF (service enforces ownership for TENANT)
router.get('/:id', validate({ params: idParamSchema }), invoiceController.getOne);
router.get('/:id/pdf', validate({ params: idParamSchema }), invoiceController.downloadPdf);

// Landlord-only invoice management
router.get('/', requireRole('LANDLORD'), validate({ query: invoiceQuerySchema }), invoiceController.list);
router.post('/generate', requireRole('LANDLORD'), validate({ body: generateInvoiceSchema }), invoiceController.generate);
router.post('/:id/pay', requireRole('LANDLORD'), validate({ params: idParamSchema, body: payInvoiceSchema }), invoiceController.pay);

export default router;
