import { Normalizer } from './normalizer';
import { ConfidenceEngine } from './confidence-engine';
import { DuplicateEngine } from './duplicate-engine';
import { DecisionEngine } from './decision-engine';
import { LearningEngine } from './learning-engine';

export function register(eventBus: any) {
  // Initialize and register all engines in the Intelligence Core pipeline
  new Normalizer(eventBus);
  new ConfidenceEngine(eventBus);
  new DuplicateEngine(eventBus);
  new DecisionEngine(eventBus);
  new LearningEngine(eventBus);

  console.log('[Module] Intelligence Core registered');
}

import { Request, Response } from 'express';
import { prisma } from '../../utils/db';

export function initRoutes(app: any, eventBus: any) {
  // Unified Financial Inbox API
  app.get('/api/intelligence/inbox', async (req: Request, res: Response) => {
    try {
      // 1. Get Pending Reviews (from Activities with PENDING_REVIEW type)
      const pendingReviews = await prisma.activity.findMany({
        where: { type: 'PENDING_REVIEW' },
        orderBy: { createdAt: 'desc' },
        take: 20
      });

      // 2. Get Insights
      const insights = await prisma.insight.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10
      });

      // 3. Get Notifications
      const notifications = await prisma.notification.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10
      });

      // Assemble chronological inbox
      const inbox = [
        ...pendingReviews.map(pr => ({ ...pr, inboxType: 'PENDING_REVIEW' })),
        ...insights.map(i => ({ ...i, inboxType: 'INSIGHT' })),
        ...notifications.map(n => ({ ...n, inboxType: 'NOTIFICATION' }))
      ].sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      res.json({ success: true, data: inbox });
    } catch (error) {
      console.error('[Intelligence API]', error);
      res.status(500).json({ success: false, error: 'Failed to fetch inbox' });
    }
  });

  // Automation Metrics API
  app.get('/api/intelligence/metrics', async (req: Request, res: Response) => {
    try {
      const today = new Date().toISOString().split('T')[0];
      let metrics = await prisma.automationMetrics.findUnique({
        where: { date: today }
      });
      if (!metrics) {
        metrics = {
          id: 'dummy', date: today, detectedCount: 0, autoImportedCount: 0, 
          reviewedCount: 0, correctedCount: 0, duplicatesPrevented: 0, 
          averageConfidence: 0, timeSavedSeconds: 0
        };
      }
      res.json({ success: true, data: metrics });
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch metrics' });
    }
  });
}
