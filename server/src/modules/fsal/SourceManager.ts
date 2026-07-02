import { FinancialSourceProvider } from './provider.interface';
import { prisma } from '../../utils/db';

export class SourceManager {
  private eventBus: any;
  private providers: Map<string, FinancialSourceProvider> = new Map();

  constructor(eventBus: any) {
    this.eventBus = eventBus;
    
    // Start background health monitor
    setInterval(() => this.monitorHealth(), 60000); // Every minute
  }

  public registerProvider(provider: FinancialSourceProvider) {
    const type = provider.getProviderType();
    this.providers.set(type, provider);
    
    // Pre-register in DB if not exists
    prisma.financialSource.upsert({
      where: { providerType: type },
      update: {},
      create: {
        providerType: type,
        status: 'READY'
      }
    }).catch(err => console.error('[SourceManager] DB sync error:', err));
    
    console.log(`[SourceManager] Registered ${type} provider`);
  }

  public getProvider(type: string): FinancialSourceProvider | undefined {
    return this.providers.get(type);
  }

  public async enableProvider(type: string, isEnabled: boolean) {
    await prisma.financialSource.update({
      where: { providerType: type },
      data: { isEnabled }
    });
  }

  private async monitorHealth() {
    for (const [type, provider] of this.providers.entries()) {
      try {
        const sourceDb = await prisma.financialSource.findUnique({
          where: { providerType: type }
        });

        if (!sourceDb?.isEnabled) continue;

        const isHealthy = await provider.healthCheck();
        const newStatus = isHealthy ? 'CONNECTED' : 'DISCONNECTED';

        if (sourceDb.status !== newStatus) {
          await prisma.financialSource.update({
            where: { providerType: type },
            data: { 
              status: newStatus,
              lastFailure: !isHealthy ? new Date() : sourceDb.lastFailure
            }
          });

          // Source Failover / Alert logic
          if (!isHealthy) {
            this.handleFailover(type);
          }
        }
      } catch (error) {
        console.error(`[SourceManager] Health check failed for ${type}:`, error);
      }
    }
  }

  private handleFailover(failedType: string) {
    let suggestedFallback = 'MANUAL';
    
    if (failedType === 'BANK_SYNC') suggestedFallback = 'SMS';
    else if (failedType === 'SMS') suggestedFallback = 'OCR';
    else if (failedType === 'OCR') suggestedFallback = 'MANUAL';

    this.eventBus.publish({
      eventType: 'NotificationCreated',
      parentId: 'system',
      childId: 'system',
      triggerSource: 'FSAL_SourceManager',
      payload: {
        notificationId: `failover_${failedType}_${Date.now()}`,
        type: 'SOURCE_DISCONNECTED',
        severity: 'WARNING',
        title: `${failedType} Disconnected`,
        message: `Your ${failedType} sync has failed. We recommend using ${suggestedFallback} as a fallback.`
      }
    });
  }
}
