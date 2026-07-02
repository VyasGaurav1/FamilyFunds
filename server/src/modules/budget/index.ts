import { budgetService } from '../../services/budget.service';

export function register(eventBus: any) {
  eventBus.on('TransactionCreated', budgetService.handleTransactionCreated.bind(budgetService));
  eventBus.on('BudgetUpdated', budgetService.handleBudgetUpdated.bind(budgetService));
}
