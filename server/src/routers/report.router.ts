import { Router } from 'express';
import * as reportController from '../controllers/report.controller';
import { authenticate, requireRole } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate, requireRole('LANDLORD'));

router.get('/overview', reportController.overview);
router.get('/revenue', reportController.revenue);

export default router;
