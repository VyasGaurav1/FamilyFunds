import { balanceService } from '../../services/balance.service';

export function register(eventBus: any) {
  eventBus.on('TransactionCreated', balanceService.handleTransactionCreated.bind(balanceService));
  eventBus.on('TransactionUpdated', balanceService.handleTransactionUpdated.bind(balanceService));
  eventBus.on('TransactionCorrected', balanceService.handleTransactionCorrected.bind(balanceService));
}
