import { Request, Response } from 'express';
import { FinancialSourceProvider } from '../fsal/provider.interface';

export class SMSProvider implements FinancialSourceProvider {
  private eventBus: any;

  constructor(eventBus: any) {
    this.eventBus = eventBus;
  }

  getProviderType(): string {
    return 'SMS';
  }

  async initialize(): Promise<void> {
    console.log('[SMSProvider] Initialized');
  }

  async authenticate(): Promise<boolean> {
    return true; // SMS usually relies on mobile app permission, inherently true if pinged
  }

  async detectTransactions(): Promise<boolean> {
    return true; 
  }

  normalize(rawPayload: any): any {
    // Basic extraction logic
    const amountMatch = rawPayload.smsText?.match(/(?:Rs\.?|INR)\s*(\d+(?:\.\d+)?)/i);
    const amount = amountMatch ? parseFloat(amountMatch[1]) : 0;
    
    return {
      merchant: rawPayload.sender || 'Unknown',
      amount,
      rawPayload
    };
  }

  publish(normalizedData: any, childId: string, parentId: string): void {
    if (normalizedData.amount > 0) {
      this.eventBus.publish({
        eventType: 'TransactionDetected',
        parentId: parentId || 'system',
        childId: childId,
        triggerSource: 'SMS_Import',
        payload: {
          rawPayload: normalizedData.rawPayload,
          sourceProvider: this.getProviderType()
        }
      });
    }
  }

  async healthCheck(): Promise<boolean> {
    return true;
  }
}

export function register(eventBus: any) {
  // Wait, SourceManager should register this. 
  // For now we just expose the class and let FSAL module handle it or register here if global.
}

export function initRoutes(app: any, eventBus: any) {
  const provider = new SMSProvider(eventBus);
  
  app.post('/api/sms/import', (req: Request, res: Response) => {
    try {
      const { smsText, sender, childId, parentId } = req.body;
      
      if (!smsText || !childId) {
        return res.status(400).json({ error: 'Missing smsText or childId' });
      }

      const normalized = provider.normalize({ smsText, sender });
      provider.publish(normalized, childId, parentId);

      res.status(200).json({ success: true, amountExtracted: normalized.amount });
    } catch (error) {
      console.error('[SMS Import]', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });
}
