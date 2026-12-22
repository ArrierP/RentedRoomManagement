import { Router } from 'express';
import * as portalController from '../controllers/portal.controller';
import { authenticate, requireRole } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate, requireRole('TENANT'));

router.get('/dashboard', portalController.myDashboard);

export default router;
