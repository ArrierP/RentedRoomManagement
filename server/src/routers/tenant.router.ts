import { Router } from 'express';
import * as tenantController from '../controllers/tenant.controller';
import { authenticate, requireRole } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { idParamSchema } from '../validators/room.validator';
import {
  createRoommateSchema,
  createTenantSchema,
  tenantQuerySchema,
  updateRoommateSchema,
  updateTenantSchema,
} from '../validators/tenant.validator';

const router = Router();

router.use(authenticate, requireRole('LANDLORD'));

router.get('/', validate({ query: tenantQuerySchema }), tenantController.list);
router.get('/primary', tenantController.listPrimary);
router.post('/', validate({ body: createTenantSchema }), tenantController.create);
router.patch('/:id', validate({ params: idParamSchema, body: updateTenantSchema }), tenantController.update);
router.delete('/:id', validate({ params: idParamSchema }), tenantController.remove);
router.post('/roommates', validate({ body: createRoommateSchema }), tenantController.addRoommate);
router.patch('/roommates/:id', validate({ params: idParamSchema, body: updateRoommateSchema }), tenantController.updateRoommate);
router.delete('/roommates/:id', validate({ params: idParamSchema }), tenantController.removeRoommate);

export default router;
