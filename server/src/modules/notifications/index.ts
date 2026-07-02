import { notificationService } from '../../services/notification.service';
import { notificationQueue } from './queue';

export function register(eventBus: any) {
  eventBus.on('BudgetThresholdReached', notificationService.handleBudgetAlert.bind(notificationService));
  eventBus.on('LowBalanceDetected', notificationService.handleLowBalance.bind(notificationService));
  eventBus.on('LargeExpenseDetected', notificationService.handleLargeExpense.bind(notificationService));
  eventBus.on('RuleTriggered', notificationService.handleRuleTriggered.bind(notificationService));

  // Phase 7 Events
  eventBus.on('VerificationRequested', notificationService.handleVerificationRequested.bind(notificationService));
  eventBus.on('VerificationResolved', notificationService.handleVerificationResolved.bind(notificationService));
  eventBus.on('WorkflowCreated', notificationService.handleWorkflowCreated.bind(notificationService));
  eventBus.on('WorkflowCompleted', notificationService.handleWorkflowCompleted.bind(notificationService));

  // Listen for transactions to send push notifications
  eventBus.on('TransactionCreated', notificationService.handleTransactionCreated.bind(notificationService));

  // Forward created notifications to the delivery queue
  eventBus.on('NotificationCreated', (event: any) => {
    notificationQueue.enqueue({
      type: 'PUSH',
      payload: event
    });
  });
}
