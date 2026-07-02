import { eventBus } from '../events/eventBus';

export class InsightsService {

  public async handleHealthChanged(event: any) {
    try {
      // Logic to generate new smart insights (e.g., "Health score dropped due to fast spending").
      // Currently, insights generation is done dynamically in getFamilyAnalytics,
      // but in EDA, we can generate them asynchronously here and save to `Insight` model.
      
      console.log(`[InsightsService] Generating new insights for parent ${event.parentId}...`);
    } catch (error) {
      console.error('[InsightsService] Error handling FinancialHealthChanged:', error);
    }
  }
}

export const insightsService = new InsightsService();
