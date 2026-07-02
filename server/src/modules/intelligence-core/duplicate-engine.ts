import { AppEvent, TransactionScoredEvent } from '../../events/types';
import { prisma } from '../../utils/db';

export class DuplicateEngine {
  private eventBus: any;

  // Simple priority mapping
  private SOURCE_PRIORITY: Record<string, number> = {
    'BANK_SYNC': 1,
    'SMS': 2,
    'EMAIL': 3,
    'OCR': 4,
    'VOICE': 5,
    'MANUAL': 6
  };

  constructor(eventBus: any) {
    this.eventBus = eventBus;
    this.registerListeners();
  }

  private registerListeners() {
    this.eventBus.on('TransactionScored', async (event: TransactionScoredEvent) => {
      try {
        await this.handleTransactionScored(event);
      } catch (error) {
        console.error('[DuplicateEngine] Failed to check duplicates:', error);
      }
    });
  }

  private async handleTransactionScored(event: TransactionScoredEvent) {
    const data = event.payload;
    const { amount, merchant, timestamp, source } = data;
    
    // Time window for duplicate search (e.g., within 48 hours)
    const txTime = new Date(timestamp);
    const timeWindowStart = new Date(txTime.getTime() - 48 * 60 * 60 * 1000);
    const timeWindowEnd = new Date(txTime.getTime() + 48 * 60 * 60 * 1000);

    // Check existing transactions
    const existingTx = await prisma.transaction.findFirst({
      where: {
        childId: event.childId,
        amount: amount,
        createdAt: {
          gte: timeWindowStart,
          lte: timeWindowEnd
        }
      }
    });

    let isDuplicate = false;
    let duplicateOf = undefined;
    let duplicateReason = '';

    if (existingTx) {
      // Fuzzy match merchant
      if (
        existingTx.description.toLowerCase().includes(merchant.toLowerCase()) ||
        merchant.toLowerCase().includes(existingTx.category.toLowerCase()) // simplistic fuzzy match
      ) {
        isDuplicate = true;
        duplicateOf = existingTx.id;
        duplicateReason = 'Matches existing transaction amount and merchant within 48 hours';
      }
    }

    if (isDuplicate) {
      // Check priority. If this new event is from a HIGHER priority source than the existing transaction's source,
      // we might want to "merge" or override. For now, since the platform is simple, we just drop lower priority
      // or flag it.
      
      // Let's assume the new event drops by adding it to explainability reasons and dropping confidence.
      data.explainabilityReasons.push(`⚠ Duplicate detected: ${duplicateReason}`);
      data.confidenceScore -= 50; // Drop confidence to push it to Smart Import Center or rejection
      data.isDuplicate = true;
      data.duplicateOf = duplicateOf;
    }

    // Pass it down the pipeline to the Decision Engine
    this.eventBus.publish({
      eventType: 'DuplicateEngineProcessed',
      parentId: event.parentId,
      childId: event.childId,
      triggerSource: 'IntelligenceCore_DuplicateEngine',
      payload: data // Pass the mutated data along
    });
  }
}
