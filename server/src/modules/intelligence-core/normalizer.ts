import { AppEvent, TransactionDetectedEvent } from '../../events/types';

export class Normalizer {
  private eventBus: any;

  constructor(eventBus: any) {
    this.eventBus = eventBus;
    this.registerListeners();
  }

  private registerListeners() {
    this.eventBus.on('TransactionDetected', async (event: TransactionDetectedEvent) => {
      try {
        await this.handleTransactionDetected(event);
      } catch (error) {
        console.error('[Normalizer] Failed to normalize transaction:', error);
      }
    });
  }

  private async handleTransactionDetected(event: TransactionDetectedEvent) {
    const { rawPayload, sourceProvider } = event.payload;

    // A real normalizer would have source-specific logic, but we abstract it.
    // Assuming rawPayload already provides some basic mapped fields, or we extract them.
    
    // Normalize data
    const merchant = this.extractMerchant(rawPayload, sourceProvider);
    const amount = this.extractAmount(rawPayload, sourceProvider);
    const currency = rawPayload.currency || 'INR';
    const referenceNumber = rawPayload.referenceNumber || rawPayload.ref || null;
    const paymentMethod = rawPayload.paymentMethod || null;
    const timestamp = rawPayload.timestamp || new Date().toISOString();
    const description = rawPayload.description || `Extracted from ${sourceProvider}`;

    // Publish Normalized event
    this.eventBus.publish({
      eventType: 'TransactionNormalized',
      parentId: event.parentId,
      childId: event.childId,
      triggerSource: 'IntelligenceCore_Normalizer',
      payload: {
        merchant,
        amount,
        currency,
        referenceNumber,
        paymentMethod,
        timestamp,
        source: sourceProvider,
        description,
        rawPayload
      }
    });
  }

  private extractMerchant(rawPayload: any, source: string): string {
    if (rawPayload.merchant) return rawPayload.merchant;
    if (source === 'SMS' && rawPayload.sender) return rawPayload.sender;
    return 'Unknown Merchant';
  }

  private extractAmount(rawPayload: any, source: string): number {
    if (rawPayload.amount) return Number(rawPayload.amount);
    return 0; // Default or flagged for error
  }
}
