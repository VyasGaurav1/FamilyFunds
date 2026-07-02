import { Router } from 'express';
import { prisma } from '../utils/db';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { eventBus } from '../events/eventBus';

const router = Router();

// GET /api/observability/events - list all system events
router.get('/events', authenticate, requireRole('parent'), async (req, res) => {
  try {
    const parentId = req.user!.userId;
    const { limit = '50', type } = req.query;

    const where: any = {};
    if (type) where.eventType = type as string;

    const events = await prisma.systemEventLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit as string, 10),
    });
    res.json({ success: true, data: events });
  } catch (error) {
    console.error('[Observability Error]', error);
    res.status(500).json({ success: false, message: 'Failed to fetch events' });
  }
});

// GET /api/observability/trace/:correlationId - trace an event chain
router.get('/trace/:correlationId', authenticate, requireRole('parent'), async (req, res) => {
  try {
    const { correlationId } = req.params;
    const events = await prisma.systemEventLog.findMany({
      where: { correlationId: correlationId as string },
      orderBy: { createdAt: 'asc' },
    });
    res.json({ success: true, data: events });
  } catch (error) {
    console.error('[Observability Trace Error]', error);
    res.status(500).json({ success: false, message: 'Failed to fetch trace' });
  }
});

// POST /api/observability/replay/:eventId - replay an event
router.post('/replay/:eventId', authenticate, requireRole('parent'), async (req, res) => {
  try {
    const { eventId } = req.params;
    const event = await prisma.systemEventLog.findFirst({ where: { eventId: eventId as string } });

    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    // Re-emit the event via event bus
    eventBus.emit(event.eventType, {
      ...(event.payload as any),
      _replayed: true,
      _originalEventId: eventId,
      _replayedAt: new Date().toISOString(),
    });

    res.json({ success: true, message: `Event ${event.eventType} replayed successfully` });
  } catch (error) {
    console.error('[Replay Error]', error);
    res.status(500).json({ success: false, message: 'Failed to replay event' });
  }
});

// POST /api/observability/simulate/scenario - run a scenario
router.post('/simulate/scenario', authenticate, requireRole('parent'), async (req, res) => {
  try {
    const { scenario } = req.body;
    const parentId = req.user!.userId;

    // Get a child to use in scenarios
    const children = await prisma.child.findMany({ where: { parent: { id: parentId } }, take: 1 });
    const child = children[0];

    const fired: string[] = [];

    const fire = (type: string, payload: any) => {
      eventBus.emit(type, payload);
      fired.push(type);
    };

    switch (scenario) {
      case 'ALLOWANCE_CYCLE':
        fire('AllowanceDue', { parentId, childId: child?.id, amount: 500 });
        setTimeout(() => fire('AllowancePaid', { parentId, childId: child?.id, amount: 500 }), 500);
        break;

      case 'BUDGET_BREACH':
        fire('BudgetThresholdReached', { parentId, childId: child?.id, threshold: 80, category: 'Food' });
        setTimeout(() => fire('BudgetExceeded', { parentId, childId: child?.id, category: 'Food' }), 500);
        break;

      case 'DUPLICATE_DETECTION':
        fire('DuplicateTransactionDetected', { parentId, childId: child?.id, amount: 150, merchant: 'Swiggy' });
        break;

      case 'GOAL_PROGRESS':
        fire('GoalProgressUpdated', { parentId, childId: child?.id, goalName: 'New Phone', progress: 75 });
        setTimeout(() => fire('GoalCompleted', { parentId, childId: child?.id, goalName: 'New Phone' }), 1000);
        break;

      case 'FRAUD_ALERT':
        fire('AnomalyDetected', { parentId, childId: child?.id, reason: 'Unusual location spend', amount: 2500 });
        break;

      default:
        return res.status(400).json({ success: false, message: `Unknown scenario: ${scenario}` });
    }

    res.json({ success: true, message: `Scenario "${scenario}" fired`, events: fired });
  } catch (error) {
    console.error('[Simulation Error]', error);
    res.status(500).json({ success: false, message: 'Simulation failed' });
  }
});

export default router;
