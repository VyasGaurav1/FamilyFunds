import { insightsService } from '../../services/insights.service';

export function register(eventBus: any) {
  eventBus.on('FinancialHealthChanged', insightsService.handleHealthChanged.bind(insightsService));
}
