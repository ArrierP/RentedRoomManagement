import { Router } from 'express';
import * as contractController from '../controllers/contract.controller';
import { authenticate, requireRole } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  contractQuerySchema,
  createContractSchema,
  liquidateContractSchema,
  renewContractSchema,
} from '../validators/contract.validator';
import { idParamSchema } from '../validators/room.validator';

const router = Router();

router.use(authenticate, requireRole('LANDLORD'));

router.get('/', validate({ query: contractQuerySchema }), contractController.list);
router.get('/:id', validate({ params: idParamSchema }), contractController.getOne);
router.post('/', validate({ body: createContractSchema }), contractController.create);
router.patch('/:id/renew', validate({ params: idParamSchema, body: renewContractSchema }), contractController.renew);
router.post('/:id/liquidate', validate({ params: idParamSchema, body: liquidateContractSchema }), contractController.liquidate);

export default router;
