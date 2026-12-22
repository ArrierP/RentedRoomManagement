import { Router } from 'express';
import * as roomController from '../controllers/room.controller';
import { authenticate, requireRole } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  createRoomSchema,
  idParamSchema,
  roomQuerySchema,
  updateRoomSchema,
} from '../validators/room.validator';

const router = Router();

router.use(authenticate, requireRole('LANDLORD'));

router.get('/', validate({ query: roomQuerySchema }), roomController.list);
router.get('/:id', validate({ params: idParamSchema }), roomController.getOne);
router.post('/', validate({ body: createRoomSchema }), roomController.create);
router.patch('/:id', validate({ params: idParamSchema, body: updateRoomSchema }), roomController.update);
router.delete('/:id', validate({ params: idParamSchema }), roomController.remove);

export default router;
