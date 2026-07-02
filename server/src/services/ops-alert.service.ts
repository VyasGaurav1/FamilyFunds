import { prisma } from '../utils/db';
import { eventBus } from '../events/eventBus';

export class OpsAlertService {
  
  public async triggerCriticalAlert(alertType: string, description: string) {
    console.error(`[CRITICAL ALERT] ${alertType}: ${description}`);
    
    // Log to OpsTimeline for history
    await prisma.opsTimeline.create({
      data: {
        eventType: `ALERT_${alertType}`,
        description,
        status: 'CRITICAL',
        operatorId: 'SYSTEM'
      }
    });

    // Create OpsAlert for lifecycle tracking
    await prisma.opsAlert.create({
      data: {
        type: alertType,
        description,
        severity: 'CRITICAL',
        status: 'OPEN'
      }
    });

    // In a real environment, this might trigger PagerDuty or Slack webhooks
    eventBus.publish({
      eventType: 'CriticalOpsAlert',
      triggerSource: 'SYSTEM',
      parentId: 'SYSTEM',
      payload: {
        alertType,
        description
      }
    });
  }

  public async evaluateMetricsAndAlert() {
    // E.g., if crash rate > 5%, trigger alert.
    // This could run periodically as well.
  }
}

export const opsAlertService = new OpsAlertService();
