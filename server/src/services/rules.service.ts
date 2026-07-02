import { eventBus } from '../events/eventBus';
import { TransactionCreatedEvent } from '../events/types';
import { childrenService } from './children.service';

export class RulesService {
  private readonly LOW_BALANCE_THRESHOLD = 500;
  private readonly LARGE_EXPENSE_THRESHOLD = 1000;

  public async handleTransactionCreated(event: TransactionCreatedEvent) {
    try {
      const { payload, parentId, childId } = event;

      // Large Expense Rule
      if (payload.type === 'DEBIT' && payload.amount >= this.LARGE_EXPENSE_THRESHOLD) {
        eventBus.publish({
          eventType: 'LargeExpenseDetected',
          parentId,
          childId,
          triggerSource: 'RuleEngine',
          payload: {
            transactionId: payload.transactionId,
            amount: payload.amount,
            category: payload.category
          }
        });
      }

      // Low Balance Rule
      if (payload.type === 'DEBIT') {
        const stats = await childrenService.getChildStats(childId!);
        const newBalance = stats.currentBalance;
        const previousBalance = newBalance + payload.amount; // Since transaction is already in DB

        if (newBalance < this.LOW_BALANCE_THRESHOLD && previousBalance >= this.LOW_BALANCE_THRESHOLD) {
          eventBus.publish({
            eventType: 'LowBalanceDetected',
            parentId,
            childId,
            triggerSource: 'RuleEngine',
            payload: {
              balance: newBalance
            }
          });
        }
      }
    } catch (error) {
      console.error('[RulesService] Error handling TransactionCreated:', error);
    }
  }

  public handleGenericEvent(event: any) {
    // Evaluate other rules based on event
  }
}

export const rulesService = new RulesService();
