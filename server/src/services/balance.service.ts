import { eventBus } from '../events/eventBus';
import { TransactionCreatedEvent } from '../events/types';
import { childrenService } from './children.service';

export class BalanceService {
  public async handleTransactionCreated(event: TransactionCreatedEvent) {
    try {
      const childId = event.childId;
      // In a real system where balance is persisted, we would update it here.
      // Currently, it's calculated dynamically via getChildStats.
      // We can pre-warm cache or trigger secondary checks if needed.
      const stats = await childrenService.getChildStats(event.childId!);
      
    } catch (error) {
      console.error('[BalanceService] Error handling TransactionCreated:', error);
    }
  }

  public async handleTransactionUpdated(event: any) {
    console.log(`[BalanceService] Transaction updated, recalculating balance...`);
  }

  public async handleTransactionCorrected(event: any) {
    console.log(`[BalanceService] Transaction corrected, recalculating balance...`);
  }
}

export const balanceService = new BalanceService();
