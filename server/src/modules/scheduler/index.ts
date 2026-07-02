import cron from 'node-cron';
import { prisma } from '../../utils/db';

export function register(eventBus: any) {
  // Daily Financial Review (Runs every day at 8:00 AM)
  cron.schedule('0 8 * * *', () => {
    console.log('[Scheduler] Emitting DailyFinancialReview event');
    eventBus.publish({
      eventType: 'DailyFinancialReview',
      parentId: 'system', // Target would typically be dynamically resolved or broadcast globally
      triggerSource: 'Scheduled_Event',
      payload: {
        timestamp: new Date().toISOString()
      }
    });
  });

  // Weekly Summary (Runs every Sunday at 9:00 AM)
  cron.schedule('0 9 * * 0', () => {
    console.log('[Scheduler] Emitting WeeklySummary event');
    eventBus.publish({
      eventType: 'WeeklySummary',
      parentId: 'system',
      triggerSource: 'Scheduled_Event',
      payload: {
        timestamp: new Date().toISOString()
      }
    });
  });

  // Monthly Report (Runs on the 1st of every month at 9:00 AM)
  cron.schedule('0 9 1 * *', () => {
    console.log('[Scheduler] Emitting MonthlyReportRequested event');
    eventBus.publish({
      eventType: 'MonthlyReportRequested',
      parentId: 'system',
      triggerSource: 'Scheduled_Event',
      payload: {
        timestamp: new Date().toISOString()
      }
    });
  });

  // Daily DB Cleanup (Runs every day at 3:00 AM)
  cron.schedule('0 3 * * *', async () => {
    console.log('[Scheduler] Running 30-day SystemEventLog cleanup');
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const result = await prisma.systemEventLog.deleteMany({
        where: {
          createdAt: {
            lt: thirtyDaysAgo
          }
        }
      });
      console.log(`[Scheduler] Deleted ${result.count} old system event logs`);
    } catch (err) {
      console.error('[Scheduler] Failed to cleanup event logs:', err);
    }
  });
}
