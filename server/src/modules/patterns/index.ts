import { prisma } from '../../utils/db';

export function register(eventBus: any) {
  // Pattern engine could analyze on a daily basis
  eventBus.on('DailyFinancialReview', async (event: any) => {
    try {
      const { childId, parentId } = event;
      if (!childId) return;

      const now = new Date();
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(now.getDate() - 30);

      // Analyze spending times
      const txs = await prisma.transaction.findMany({
        where: { childId, type: 'DEBIT', createdAt: { gte: thirtyDaysAgo } }
      });

      let weekendSpends = 0;
      let totalSpends = txs.length;

      txs.forEach(tx => {
        const day = tx.createdAt.getDay();
        if (day === 0 || day === 6) weekendSpends++;
      });

      if (totalSpends > 5 && weekendSpends / totalSpends > 0.6) {
        eventBus.publish({
          eventType: 'FinancialPatternDetected',
          parentId,
          childId,
          triggerSource: 'Pattern_Engine',
          payload: {
            patternType: 'Weekend_Heavy',
            description: 'More than 60% of spending occurs on weekends.',
            impact: 'High'
          }
        });
      }
    } catch (err) {
      console.error('[PatternEngine] Error:', err);
    }
  });
}
