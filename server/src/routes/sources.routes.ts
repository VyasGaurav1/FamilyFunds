import { Router } from 'express';
import { prisma } from '../utils/db';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();

// GET /api/sources/health - aggregated health across all FSAL providers
router.get('/health', authenticate, requireRole('parent'), async (req, res) => {
  try {
    const parentId = req.user!.userId;

    // Fetch all sources for this parent
    const sources = await prisma.financialSource.findMany({
      where: { parentId },
      orderBy: { createdAt: 'desc' },
    });

    // Aggregate metrics
    const totalSources = sources.length;
    const connectedSources = sources.filter(s => s.status === 'CONNECTED' || s.status === 'READY').length;
    const failedSources = sources.filter(s => s.status === 'DISCONNECTED').length;

    // Recent event log counts per source type
    const eventCounts = await prisma.systemEventLog.groupBy({
      by: ['triggerSource'],
      _count: { id: true },
      where: {
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } // Last 24h
      }
    });

    const enrichedSources = sources.map(s => {
      const sourceType = s.providerType;
      const eventCount = eventCounts.find(e => e.triggerSource === sourceType)?._count?.id ?? 0;
      return {
        ...s,
        statsProcessedToday: eventCount,
      };
    });

    res.json({
      success: true,
      data: {
        sources: enrichedSources,
        summary: {
          total: totalSources,
          connected: connectedSources,
          failed: failedSources,
          healthScore: totalSources > 0 ? Math.round((connectedSources / totalSources) * 100) : 0
        }
      }
    });
  } catch (error) {
    console.error('[Sources Health Error]', error);
    res.status(500).json({ success: false, message: 'Failed to fetch source health' });
  }
});

export default router;
