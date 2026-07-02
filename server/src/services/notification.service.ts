import { prisma } from '../utils/db';
import { NotFoundError } from '../utils/errors';
import { eventBus } from '../events/eventBus';
import { 
  BudgetThresholdReachedEvent, 
  LowBalanceDetectedEvent, 
  LargeExpenseDetectedEvent, 
  RuleTriggeredEvent 
} from '../events/types';

export class NotificationService {
  public async createNotificationAndEmit(data: {
    parentId?: string | null;
    childId?: string | null;
    type: string;
    severity: string;
    title: string;
    message: string;
  }) {
    try {
      const notification = await prisma.notification.create({ data });

      eventBus.publish({
        eventType: 'NotificationCreated',
        parentId: data.parentId || 'SYSTEM',
        childId: data.childId || undefined,
        triggerSource: 'NotificationService',
        payload: {
          notificationId: notification.id,
          type: data.type,
          severity: data.severity,
          title: data.title,
          message: data.message
        }
      });
    } catch (error) {
      console.error('[NotificationService] Error creating notification:', error);
    }
  }

  public async handleBudgetAlert(event: BudgetThresholdReachedEvent) {
    const { parentId, childId, payload } = event;
    const severity = payload.thresholdPercentage >= 100 ? 'CRITICAL' : (payload.thresholdPercentage >= 90 ? 'WARNING' : 'INFO');
    
    await this.createNotificationAndEmit({
      parentId,
      childId: childId!,
      type: 'BUDGET_WARNING',
      severity,
      title: `Budget Alert: ${payload.thresholdPercentage}%`,
      message: `Used ${payload.thresholdPercentage}% of the ₹${payload.budgetAmount} budget.`
    });
  }

  public async handleLowBalance(event: LowBalanceDetectedEvent) {
    await this.createNotificationAndEmit({
      parentId: event.parentId,
      childId: event.childId!,
      type: 'LOW_BALANCE',
      severity: 'CRITICAL',
      title: 'Low Balance Alert',
      message: `Only ₹${event.payload.balance} remaining.`
    });
  }

  public async handleLargeExpense(event: LargeExpenseDetectedEvent) {
    await this.createNotificationAndEmit({
      parentId: event.parentId,
      childId: event.childId!,
      type: 'LARGE_EXPENSE',
      severity: 'WARNING',
      title: 'Large Expense',
      message: `Spent ₹${event.payload.amount} on ${event.payload.category}.`
    });
  }

  public async handleRuleTriggered(event: RuleTriggeredEvent) {
    await this.createNotificationAndEmit({
      parentId: event.parentId,
      childId: event.childId!,
      type: 'RULE_TRIGGERED',
      severity: 'INFO',
      title: 'System Rule Triggered',
      message: event.payload.description
    });
  }

  async getNotifications(userId: string, role: 'parent' | 'child', unreadOnly: boolean = false) {
    const whereClause: any = {};
    if (role === 'parent') {
      whereClause.parentId = userId;
    } else {
      whereClause.childId = userId;
    }

    if (unreadOnly) {
      whereClause.isRead = false;
    }

    return await prisma.notification.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        child: {
          select: { name: true, username: true }
        }
      }
    });
  }

  async markAsRead(notificationId: string, userId: string, role: 'parent' | 'child') {
    const notification = await prisma.notification.findUnique({
      where: { id: notificationId }
    });

    if (!notification) {
      throw new NotFoundError('Notification not found');
    }

    if (role === 'parent' && notification.parentId !== userId) {
      throw new NotFoundError('Notification not found');
    }
    if (role === 'child' && notification.childId !== userId) {
      throw new NotFoundError('Notification not found');
    }

    return await prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true }
    });
  }

  async markAllAsRead(userId: string, role: 'parent' | 'child') {
    const whereClause: any = { isRead: false };
    if (role === 'parent') {
      whereClause.parentId = userId;
    } else {
      whereClause.childId = userId;
    }

    return await prisma.notification.updateMany({
      where: whereClause,
      data: { isRead: true }
    });
  }

  // Phase 7 Handlers
  public async handleVerificationRequested(event: any) {
    const { parentId, payload } = event;
    const request = await prisma.verificationRequest.findUnique({
      where: { id: payload.verificationId }
    });
    
    if (!request) return;

    // Send notification to the verifier
    if (request.verifierId) {
      await this.createNotificationAndEmit({
        parentId: parentId === request.verifierId ? parentId : null,
        childId: parentId !== request.verifierId ? request.verifierId : null,
        type: 'VERIFICATION_REQUESTED',
        severity: 'INFO',
        title: 'Verification Required',
        message: `You have a new verification request.`
      });
    }
  }

  public async handleVerificationResolved(event: any) {
    const { payload } = event;
    const request = await prisma.verificationRequest.findUnique({
      where: { id: payload.verificationId }
    });
    
    if (!request || !request.initiatorId) return;

    // Send notification to the initiator that their request was resolved
    await this.createNotificationAndEmit({
      parentId: request.initiatorId,
      childId: request.initiatorId, // It will route correctly based on who it is, or we could look up the user
      type: 'VERIFICATION_RESOLVED',
      severity: 'INFO',
      title: `Verification ${payload.status}`,
      message: `Your verification request was ${payload.status.toLowerCase()}.`
    });
  }

  public async handleWorkflowCreated(event: any) {
    const { payload } = event;
    if (payload.assigneeId) {
      await this.createNotificationAndEmit({
        parentId: payload.assigneeId, 
        childId: payload.assigneeId, 
        type: 'WORKFLOW_CREATED',
        severity: 'INFO',
        title: 'New Request',
        message: `You have received a new ${payload.type.toLowerCase().replace('_', ' ')}.`
      });
    }
  }

  public async handleWorkflowCompleted(event: any) {
    const { payload } = event;
    const workflow = await prisma.workflowRequest.findUnique({
      where: { id: payload.workflowId }
    });
    
    if (workflow) {
      await this.createNotificationAndEmit({
        parentId: workflow.ownerId, 
        childId: workflow.ownerId, 
        type: 'WORKFLOW_COMPLETED',
        severity: 'INFO',
        title: 'Request Updated',
        message: `Your request has been ${payload.status.toLowerCase()}.`
      });
    }
  }

  public async handleTransactionCreated(event: any) {
    const { parentId, childId, payload } = event;
    const child = await prisma.child.findUnique({ where: { id: childId } });
    
    if (child) {
      await this.createNotificationAndEmit({
        parentId,
        childId,
        type: 'TRANSACTION_CREATED',
        severity: 'INFO',
        title: `New Transaction by ${child.name}`,
        message: `${payload.type === 'CREDIT' ? 'Received' : 'Spent'} ${payload.amount} for ${payload.category}.`
      });
    }
  }
}

export const notificationService = new NotificationService();
