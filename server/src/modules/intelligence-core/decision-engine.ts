import { AppEvent } from '../../events/types';
import { prisma } from '../../utils/db';

export class DecisionEngine {
  private eventBus: any;

  constructor(eventBus: any) {
    this.eventBus = eventBus;
    this.registerListeners();
  }

  private registerListeners() {
    this.eventBus.on('DuplicateEngineProcessed', async (event: any) => {
      try {
        await this.handleDecision(event);
      } catch (error) {
        console.error('[DecisionEngine] Failed to process decision:', error);
      }
    });
  }

  private async handleDecision(event: any) {
    const data = event.payload;
    const { confidenceScore, isDuplicate } = data;

    // Track metrics
    const today = new Date().toISOString().split('T')[0];
    await prisma.automationMetrics.upsert({
      where: { date: today },
      update: {
        detectedCount: { increment: 1 },
        averageConfidence: {
          // Simplistic running average approximation for demo purposes
          increment: (confidenceScore - 50) / 10 
        }
      },
      create: {
        date: today,
        detectedCount: 1,
        averageConfidence: confidenceScore
      }
    });

    if (isDuplicate && confidenceScore < 85) {
      // It's a duplicate and low confidence, log it and prevent it
      await prisma.automationMetrics.update({
        where: { date: today },
        data: { duplicatesPrevented: { increment: 1 } }
      });
      // We route it to Pending Import for manual review (Conflict)
      await this.routeToPendingImport(event, 'DUPLICATE_CONFLICT');
      return;
    }

    if (confidenceScore >= 98) {
      // HIGH CONFIDENCE: Auto Create
      await this.autoCreateTransaction(event, today);
    } else if (confidenceScore >= 85) {
      // MEDIUM CONFIDENCE: Auto Create + Notification (Undo)
      await this.autoCreateTransaction(event, today);
      this.eventBus.publish({
        eventType: 'NotificationCreated',
        parentId: event.parentId,
        childId: event.childId,
        triggerSource: 'IntelligenceCore_DecisionEngine',
        payload: {
          notificationId: `undo_${Date.now()}`,
          type: 'AUTO_IMPORT_MEDIUM_CONFIDENCE',
          severity: 'INFO',
          title: 'Transaction Auto-Imported',
          message: `${data.merchant} (${data.amount}). Review if incorrect.`
        }
      });
    } else {
      // LOW CONFIDENCE: Smart Import Center
      await this.routeToPendingImport(event, 'LOW_CONFIDENCE');
      await prisma.automationMetrics.update({
        where: { date: today },
        data: { reviewedCount: { increment: 1 } }
      });
    }
  }

  private async autoCreateTransaction(event: any, todayStr: string) {
    const data = event.payload;
    
    // Publish TransactionCreated directly
    this.eventBus.publish({
      eventType: 'TransactionCreated',
      parentId: event.parentId,
      childId: event.childId,
      triggerSource: 'IntelligenceCore_DecisionEngine',
      payload: {
        type: 'DEBIT', // Simplifying, normalizer would determine this
        amount: data.amount,
        category: data.normalizedData.category || 'Auto Imported',
        description: data.merchant,
      }
    });

    await prisma.automationMetrics.update({
      where: { date: todayStr },
      data: { 
        autoImportedCount: { increment: 1 },
        timeSavedSeconds: { increment: 45 } // Assume 45 seconds saved per manual entry
      }
    });
  }

  private async routeToPendingImport(event: any, reason: string) {
    // In Phase 4 we will create a PendingImport record. 
    // For Phase 3.5 we just log it as an Activity so it appears in the Financial Inbox as a "Pending Review" item.
    
    this.eventBus.publish({
      eventType: 'ActivityLogged',
      parentId: event.parentId,
      childId: event.childId,
      triggerSource: 'IntelligenceCore_DecisionEngine',
      payload: {
        type: 'PENDING_REVIEW',
        title: `Needs Review: ${event.payload.merchant} (${event.payload.amount})`,
        description: `Reason: ${reason} (Confidence: ${event.payload.confidenceScore}%)`
      }
    });
  }
}
