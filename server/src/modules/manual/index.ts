import { FinancialSourceProvider } from '../fsal/provider.interface';

export class ManualProvider implements FinancialSourceProvider {
  private eventBus: any;

  constructor(eventBus: any) {
    this.eventBus = eventBus;
  }

  getProviderType(): string { return 'MANUAL'; }
  async initialize(): Promise<void> {}
  async authenticate(): Promise<boolean> { return true; }
  async detectTransactions(): Promise<boolean> { return true; }

  normalize(rawPayload: any): any {
    return {
      merchant: rawPayload.merchant || 'Manual Entry',
      amount: rawPayload.amount || 0,
      rawPayload
    };
  }

  publish(normalizedData: any, childId: string, parentId: string): void {
    this.eventBus.publish({
      eventType: 'TransactionDetected',
      parentId: parentId || 'system',
      childId: childId,
      triggerSource: 'Manual_Provider',
      payload: { rawPayload: normalizedData.rawPayload, sourceProvider: this.getProviderType() }
    });
  }

  async healthCheck(): Promise<boolean> { return true; }
}

export function register(eventBus: any) {}
export function initRoutes(app: any, eventBus: any) {}
