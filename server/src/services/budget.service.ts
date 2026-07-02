import { eventBus } from '../events/eventBus';
import { TransactionCreatedEvent } from '../events/types';
import { childrenService } from './children.service';

export class BudgetService {
  public async handleTransactionCreated(event: TransactionCreatedEvent) {
    try {
      if (event.payload.type !== 'DEBIT') return;

      const childId = event.childId!;
      const child = await childrenService.getChild(childId, event.parentId);
      
      if (!child || Number(child.monthlyBudget) <= 0) return;

      const monthlyBudget = Number(child.monthlyBudget);
      const monthlySpending = child.monthlySpending; // this incorporates the new transaction since it's already in DB

      // Evaluate budget usage
      const newPct = (monthlySpending / monthlyBudget) * 100;
      // We also need previous spending to not trigger the same alert twice, 
      // but for simplicity in this EDA, we trigger the threshold event if it crosses.
      // We'll calculate previous spending by subtracting the current transaction amount
      const prevSpending = monthlySpending - event.payload.amount;
      const prevPct = (prevSpending / monthlyBudget) * 100;

      let thresholdCrossed = 0;
      if (prevPct < 100 && newPct >= 100) thresholdCrossed = 100;
      else if (prevPct < 90 && newPct >= 90) thresholdCrossed = 90;
      else if (prevPct < 75 && newPct >= 75) thresholdCrossed = 75;

      if (thresholdCrossed > 0) {
        const now = new Date();
        const monthStr = `${now.getFullYear()}-${now.getMonth() + 1}`;
        
        eventBus.publish({
          eventType: 'BudgetThresholdReached',
          parentId: event.parentId,
          childId: event.childId,
          triggerSource: 'BudgetService',
          payload: {
            month: monthStr,
            thresholdPercentage: thresholdCrossed,
            budgetAmount: monthlyBudget,
            spentAmount: monthlySpending
          }
        });
      }
    } catch (error) {
      console.error('[BudgetService] Error handling TransactionCreated:', error);
    }
  }

  public async handleBudgetUpdated(event: any) {
    console.log(`[BudgetService] Budget updated for child ${event.childId}`);
  }
}

export const budgetService = new BudgetService();
