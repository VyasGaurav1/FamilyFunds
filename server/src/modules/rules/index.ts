import { rulesService } from '../../services/rules.service';

export function register(eventBus: any) {
  eventBus.on('TransactionCreated', rulesService.handleTransactionCreated.bind(rulesService));
  eventBus.on('BudgetUpdated', rulesService.handleGenericEvent.bind(rulesService));
}
