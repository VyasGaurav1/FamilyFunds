import { AppEvent, TransactionNormalizedEvent } from '../../events/types';
import { prisma } from '../../utils/db';

export class ConfidenceEngine {
  private eventBus: any;

  constructor(eventBus: any) {
    this.eventBus = eventBus;
    this.registerListeners();
  }

  private registerListeners() {
    this.eventBus.on('TransactionNormalized', async (event: TransactionNormalizedEvent) => {
      try {
        await this.handleTransactionNormalized(event);
      } catch (error) {
        console.error('[ConfidenceEngine] Failed to score transaction:', error);
      }
    });
  }

  private async handleTransactionNormalized(event: TransactionNormalizedEvent) {
    const data = event.payload;
    let confidenceScore = 0;
    const explainabilityReasons: string[] = [];

    // 1. Source Trust
    let sourceTrustScore = 0.5; // Default neutral
    const sourceTrust = await prisma.sourceTrust.findUnique({
      where: { providerName: data.source }
    });

    if (sourceTrust) {
      sourceTrustScore = sourceTrust.trustScore;
      if (sourceTrustScore >= 0.9) {
        explainabilityReasons.push('✔ Trusted provider');
        confidenceScore += 30; // Max 30 from source
      } else if (sourceTrustScore >= 0.7) {
        explainabilityReasons.push('✔ Reliable provider');
        confidenceScore += 20;
      } else {
        explainabilityReasons.push('⚠ Untrusted or new provider');
        confidenceScore += 10;
      }
    } else {
      explainabilityReasons.push('⚠ Unknown provider (assuming manual or new)');
      confidenceScore += 25; // Manual is generally trusted but unverified
    }

    // 2. Merchant Knowledge
    const merchantKb = await prisma.merchantKnowledgeBase.findFirst({
      where: {
        OR: [
          { merchantName: data.merchant },
          { aliases: { array_contains: data.merchant } }
        ]
      }
    });

    if (merchantKb) {
      explainabilityReasons.push('✔ Merchant recognized');
      confidenceScore += 40; // High weight for known merchant

      // Historical transaction match (amount similarity)
      if (merchantKb.averageAmount > 0) {
        const diff = Math.abs(merchantKb.averageAmount - data.amount);
        const percentDiff = diff / merchantKb.averageAmount;
        if (percentDiff < 0.2) {
          explainabilityReasons.push('✔ Matches historical spending pattern');
          confidenceScore += 20;
        } else {
          explainabilityReasons.push('⚠ Unusual amount for this merchant');
          confidenceScore += 5;
        }
      } else {
        confidenceScore += 10;
      }
    } else {
      explainabilityReasons.push('⚠ Unknown merchant');
      confidenceScore += 15;
    }

    // 3. Completeness / Reference
    if (data.referenceNumber) {
      explainabilityReasons.push('✔ Reference verified');
      confidenceScore += 10;
    }

    // Cap at 100
    confidenceScore = Math.min(100, confidenceScore);

    // Note: Duplicate checking happens NEXT in the pipeline, 
    // we just pass the scored event down.

    this.eventBus.publish({
      eventType: 'TransactionScored',
      parentId: event.parentId,
      childId: event.childId,
      triggerSource: 'IntelligenceCore_ConfidenceEngine',
      payload: {
        merchant: data.merchant,
        amount: data.amount,
        timestamp: data.timestamp,
        source: data.source,
        confidenceScore,
        explainabilityReasons,
        isDuplicate: false, // Default to false, DuplicateEngine will mutate or create new event
        normalizedData: data
      }
    });
  }
}
