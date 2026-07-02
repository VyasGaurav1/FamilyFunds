import { Router } from 'express';
import { prisma } from '../../utils/db';
import { authenticate, requireRole } from '../../middleware/auth.middleware';

// Note: As per user feedback, we protect this behind 'parent' role 
// since there's no dedicated admin role yet, but it's meant for developers/admins.

const router = Router();

// Event Inspector API
router.get('/events', authenticate, requireRole('parent'), async (req, res) => {
  try {
    const events = await prisma.systemEventLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100 // Limit for the UI
    });
    res.json({ success: true, data: events });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch events' });
  }
});

export function initRoutes(app: any) {
  app.use('/api/observability', router);
}
