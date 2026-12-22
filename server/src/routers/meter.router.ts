import { Router } from 'express';
import * as meterController from '../controllers/meter.controller';
import { authenticate, requireRole } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  meterQuerySchema,
  recordMeterSchema,
  updateServiceSchema,
} from '../validators/meter.validator';
import { idParamSchema } from '../validators/room.validator';

const router = Router();

router.use(authenticate, requireRole('LANDLORD'));

router.get('/', validate({ query: meterQuerySchema }), meterController.listMeters);
router.post('/', validate({ body: recordMeterSchema }), meterController.recordMeter);
router.get('/services', meterController.listServices);
router.patch('/services/:id', validate({ params: idParamSchema, body: updateServiceSchema }), meterController.updateService);

export default router;
