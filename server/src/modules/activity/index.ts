import { activityService } from '../../services/activity.service';

export function register(eventBus: any) {
  eventBus.on('TransactionCreated', activityService.handleTransactionCreated.bind(activityService));
  eventBus.on('ChildCreated', activityService.handleChildCreated.bind(activityService));
  eventBus.on('MoneyMovementCreated', activityService.handleMoneyMovementCreated.bind(activityService));

  // Phase 7 Events
  eventBus.on('VerificationRequested', activityService.handleVerificationRequested.bind(activityService));
  eventBus.on('VerificationResolved', activityService.handleVerificationResolved.bind(activityService));
  eventBus.on('WorkflowCreated', activityService.handleWorkflowCreated.bind(activityService));
  eventBus.on('WorkflowCompleted', activityService.handleWorkflowCompleted.bind(activityService));
}
