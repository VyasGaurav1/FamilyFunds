import { Request, Response } from 'express';
import { FinancialSourceProvider } from '../fsal/provider.interface';

export class OCRProvider implements FinancialSourceProvider {
  private eventBus: any;

  constructor(eventBus: any) {
    this.eventBus = eventBus;
  }

  getProviderType(): string {
    return 'OCR';
  }

  async initialize(): Promise<void> {
    console.log('[OCRProvider] Initialized');
  }

  async authenticate(): Promise<boolean> {
    return true;
  }

  async detectTransactions(): Promise<boolean> {
    return true;
  }

  normalize(rawPayload: any): any {
    return {
      merchant: rawPayload.merchant || 'Scanned Receipt',
      amount: rawPayload.totalAmount || 0,
      rawPayload
    };
  }

  publish(normalizedData: any, childId: string, parentId: string): void {
    this.eventBus.publish({
      eventType: 'TransactionDetected',
      parentId: parentId || 'system',
      childId: childId,
      triggerSource: 'OCR_Receipt',
      payload: {
        rawPayload: normalizedData.rawPayload,
        sourceProvider: this.getProviderType()
      }
    });
  }

  async healthCheck(): Promise<boolean> {
    // OCR could fail if the external Vision API is down
    return true;
  }
}

export function register(eventBus: any) {}

export function initRoutes(app: any, eventBus: any) {
  const provider = new OCRProvider(eventBus);

  app.post('/api/ocr/receipt', (req: Request, res: Response) => {
    try {
      const { extractedData, childId, parentId } = req.body;
      
      if (!extractedData || !childId) {
        return res.status(400).json({ error: 'Missing OCR data or childId' });
      }

      const normalized = provider.normalize(extractedData);
      provider.publish(normalized, childId, parentId);

      res.status(200).json({ success: true, message: 'Receipt processed into transaction pipeline' });
    } catch (error) {
      console.error('[OCR Module]', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });
}
