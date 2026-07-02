import { AppEvent, UserCorrectionAppliedEvent } from '../../events/types';
import { prisma } from '../../utils/db';

export class LearningEngine {
  private eventBus: any;

  constructor(eventBus: any) {
    this.eventBus = eventBus;
    this.registerListeners();
  }

  private registerListeners() {
    this.eventBus.on('UserCorrectionApplied', async (event: UserCorrectionAppliedEvent) => {
      try {
        await this.handleFeedback(event);
      } catch (error) {
        console.error('[LearningEngine] Failed to process feedback:', error);
      }
    });
  }

  private async handleFeedback(event: UserCorrectionAppliedEvent) {
    const data = event.payload;

    // 1. Log Feedback
    await prisma.feedbackLog.create({
      data: {
        transactionId: data.transactionId,
        correctionType: data.correctionType,
        oldValue: data.oldValue,
        newValue: data.newValue
      }
    });

    // 2. Update Metrics
    const today = new Date().toISOString().split('T')[0];
    await prisma.automationMetrics.upsert({
      where: { date: today },
      update: { correctedCount: { increment: 1 } },
      create: { date: today, correctedCount: 1 }
    });

    // 3. Update Source Trust (decrease trust if corrected)
    if (data.sourceProvider) {
      await prisma.sourceTrust.upsert({
        where: { providerName: data.sourceProvider },
        update: {
          correctionCount: { increment: 1 },
          trustScore: { decrement: 0.01 } // Drop score slightly
        },
        create: {
          providerName: data.sourceProvider,
          trustScore: 0.9,
          correctionCount: 1
        }
      });
    }

    // 4. Update Merchant Knowledge Base if applicable
    if (data.correctionType === 'CATEGORY' && data.oldValue) {
      // Assuming oldValue was the merchant name or we can derive it.
      // For simplicity, we assume we know the merchant from context, 
      // but if we are just correcting category, we would update preferredCategory.
      
      const merchant = data.oldValue; // simplified assumption
      await prisma.merchantKnowledgeBase.updateMany({
        where: { merchantName: merchant },
        data: {
          preferredCategory: data.newValue,
          correctionCount: { increment: 1 }
        }
      });
    }
    
    if (data.correctionType === 'MERCHANT') {
      // User says "this is actually Amazon, not Amzn"
      await prisma.merchantKnowledgeBase.upsert({
        where: { merchantName: data.newValue },
        update: {
          aliases: { push: data.oldValue }
        },
        create: {
          merchantName: data.newValue,
          aliases: [data.oldValue],
          frequency: 1
        }
      });
    }
  }
}
