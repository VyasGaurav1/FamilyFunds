import { analyticsService } from '../../services/analytics.service';

export function register(eventBus: any) {
  eventBus.on('TransactionCreated', analyticsService.handleTransactionCreated.bind(analyticsService));
  eventBus.on('BudgetUpdated', analyticsService.handleBudgetUpdated.bind(analyticsService));
}
