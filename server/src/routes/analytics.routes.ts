import { Router } from 'express';
import { analyticsController } from '../controllers/analytics.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/family', requireRole('parent'), analyticsController.getFamilyAnalytics);
router.get('/monthly-report', requireRole('parent'), analyticsController.getMonthlyReport);

export default router;
