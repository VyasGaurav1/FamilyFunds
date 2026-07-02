import { prisma } from '../../utils/db';
import { Prisma } from '@prisma/client';

export function register(eventBus: any) {
  eventBus.on('TransactionCreated', async (event: any) => {
    try {
      const { payload, childId, parentId } = event;
      
      // Extremely basic logic: look for exact same amount & merchant in the last 45 days
      // For this to work, we'd need the smart-transaction engine to have passed the merchant.
      // But TransactionCreated only has description. We will just use description and amount.
      
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 45);

      const pastTxs = await prisma.transaction.findMany({
        where: {
          childId: childId,
          amount: new Prisma.Decimal(payload.amount),
          description: payload.description,
          createdAt: { gte: thirtyDaysAgo },
          id: { not: payload.transactionId } // exclude current
        }
      });

      if (pastTxs.length > 0) {
        // Potential recurring transaction
        const merchant = payload.description.split(' ')[0]; // simplistic

        // Check if subscription already exists
        const existing = await prisma.subscription.findFirst({
          where: { childId, merchant }
        });

        if (!existing) {
          const nextDate = new Date();
          nextDate.setMonth(nextDate.getMonth() + 1);

          await prisma.subscription.create({
            data: {
              childId,
              merchant,
              amount: new Prisma.Decimal(payload.amount),
              interval: 'MONTHLY',
              nextExpectedDate: nextDate,
              status: 'ACTIVE'
            }
          });

          eventBus.publish({
            eventType: 'RecurringTransactionDetected',
            parentId,
            childId,
            triggerSource: 'Recurring_Engine',
            payload: {
              merchant,
              amount: payload.amount,
              interval: 'MONTHLY',
              nextExpectedDate: nextDate.toISOString()
            }
          });
        }
      }
    } catch (err) {
      console.error('[RecurringEngine] Error:', err);
    }
  });
}
