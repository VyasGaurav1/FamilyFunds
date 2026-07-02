export interface FinancialSourceProvider {
  /** Uniquely identifies the provider (e.g., 'SMS', 'OCR', 'BANK_SYNC') */
  getProviderType(): string;

  /** Initialize the provider with necessary configuration */
  initialize(config?: any): Promise<void>;

  /** Authenticate with external service if required */
  authenticate(credentials?: any): Promise<boolean>;

  /** 
   * Trigger detection of transactions. 
   * Returns true if successful. 
   * Internal mechanism should call publish().
   */
  detectTransactions(): Promise<boolean>;

  /** Normalize raw source data into a standardized payload */
  normalize(rawPayload: any): any;

  /** Publish the standardized TransactionDetectedEvent to the Event Bus */
  publish(normalizedData: any, childId: string, parentId: string): void;

  /** Return true if healthy and connected */
  healthCheck(): Promise<boolean>;
}
