import { prisma } from '../../utils/db';

export function register(eventBus: any) {
  eventBus.on('FinancialPatternDetected', async (event: any) => {
    try {
      const { parentId, childId, payload } = event;

      let content = '';
      if (payload.patternType === 'Weekend_Heavy') {
        content = 'You tend to spend most of your money on weekends. Consider planning weekend budgets in advance to save more.';
      } else {
        content = `Notice: ${payload.description}`;
      }

      const insight = await prisma.insight.create({
        data: {
          parentId,
          childId,
          type: 'RECOMMENDATION',
          content
        }
      });

      eventBus.publish({
        eventType: 'RecommendationGenerated',
        parentId,
        childId,
        triggerSource: 'Recommendation_Engine',
        payload: {
          recommendationId: insight.id,
          type: 'RECOMMENDATION',
          content
        }
      });
    } catch (err) {
      console.error('[RecommendationEngine] Error:', err);
    }
  });
}
