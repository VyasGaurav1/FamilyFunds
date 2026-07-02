import { Router } from 'express';
import { activityController } from '../controllers/activity.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

// Only parents can view the global activity feed for now
router.get('/', requireRole('parent'), activityController.getParentActivities);

export default router;
