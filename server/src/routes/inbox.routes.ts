import { Router } from 'express';
import { prisma } from '../utils/db';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { eventBus } from '../events/eventBus';

const router = Router();

// Get inbox items
router.get('/', authenticate, requireRole('parent'), async (req, res) => {
  try {
    const parentId = req.user!.userId;
    const items = await prisma.actionItem.findMany({
      where: { 
        parentId,
        status: 'PENDING'
      },
      orderBy: { createdAt: 'desc' }
    });



    res.json({ success: true, data: items });
  } catch (error) {
    console.error('[Inbox API Error]', error);
    res.status(500).json({ success: false, message: 'Failed to fetch inbox items' });
  }
});

// Resolve item
router.post('/:id/resolve', authenticate, requireRole('parent'), async (req, res) => {
  try {
    const { id } = req.params;
    const { resolution, overrideData } = req.body; // resolution: 'RESOLVED', 'DISMISSED'

    const item = await prisma.actionItem.update({
      where: { id: id as string },
      data: {
        status: resolution,
        resolvedAt: new Date()
      }
    });

    // Capture User Feedback for Intelligence Engine
    if (overrideData) {
      eventBus.emit('UserFeedbackReceived', {
        parentId: req.user!.userId,
        actionItemId: id as string,
        itemType: item.type,
        resolution,
        overrideData,
        contextPayload: item.contextPayload,
        timestamp: new Date().toISOString()
      });
    }

    res.json({ success: true, data: item });
  } catch (error) {
    console.error('[Inbox API Error]', error);
    res.status(500).json({ success: false, message: 'Failed to resolve item' });
  }
});

export default router;
