export interface BaseEvent {
  eventId: string;
  eventType: string;
  version: number;
  timestamp: string;
  parentId: string;
  childId?: string;
  metadata?: Record<string, any>;
  triggerSource: string;
  correlationId?: string;
  causationId?: string;
}

export interface TransactionCreatedEvent extends BaseEvent {
  eventType: 'TransactionCreated';
  payload: {
    transactionId: string;
    type: 'CREDIT' | 'DEBIT';
    amount: number;
    category: string;
    description: string;
  };
}

export interface TransactionUpdatedEvent extends BaseEvent {
  eventType: 'TransactionUpdated';
  payload: {
    transactionId: string;
    updates: Record<string, any>;
  };
}

export interface TransactionCorrectedEvent extends BaseEvent {
  eventType: 'TransactionCorrected';
  payload: {
    transactionId: string;
    correctionDetails: string;
  };
}

export interface BudgetUpdatedEvent extends BaseEvent {
  eventType: 'BudgetUpdated';
  payload: {
    budgetId: string;
    month: string;
    newAmount: number;
  };
}

export interface BudgetThresholdReachedEvent extends BaseEvent {
  eventType: 'BudgetThresholdReached';
  payload: {
    month: string;
    thresholdPercentage: number;
    budgetAmount: number;
    spentAmount: number;
  };
}

export interface LowBalanceDetectedEvent extends BaseEvent {
  eventType: 'LowBalanceDetected';
  payload: {
    balance: number;
  };
}

export interface LargeExpenseDetectedEvent extends BaseEvent {
  eventType: 'LargeExpenseDetected';
  payload: {
    transactionId: string;
    amount: number;
    category: string;
  };
}

export interface ChildCreatedEvent extends BaseEvent {
  eventType: 'ChildCreated';
  payload: {
    name: string;
    username: string;
  };
}

export interface ChildUpdatedEvent extends BaseEvent {
  eventType: 'ChildUpdated';
  payload: {
    updates: Record<string, any>;
  };
}

export interface MonthlyReportGeneratedEvent extends BaseEvent {
  eventType: 'MonthlyReportGenerated';
  payload: {
    month: string;
    reportId: string;
  };
}

export interface FinancialHealthChangedEvent extends BaseEvent {
  eventType: 'FinancialHealthChanged';
  payload: {
    oldScore: number;
    newScore: number;
    reasons: string[];
  };
}

export interface RuleTriggeredEvent extends BaseEvent {
  eventType: 'RuleTriggered';
  payload: {
    ruleId: string;
    description: string;
  };
}

export interface NotificationCreatedEvent extends BaseEvent {
  eventType: 'NotificationCreated';
  payload: {
    notificationId: string;
    type: string;
    severity: string;
    title: string;
    message: string;
  };
}

export interface DailyFinancialReviewEvent extends BaseEvent {
  eventType: 'DailyFinancialReview';
  payload: { timestamp: string };
}

export interface WeeklySummaryEvent extends BaseEvent {
  eventType: 'WeeklySummary';
  payload: { timestamp: string };
}

export interface MonthlyReportRequestedEvent extends BaseEvent {
  eventType: 'MonthlyReportRequested';
  payload: { timestamp: string };
}

export interface ActivityLoggedEvent extends BaseEvent {
  eventType: 'ActivityLogged';
  payload: { title: string; type: string };
}

export interface CriticalOpsAlertEvent extends BaseEvent {
  eventType: 'CriticalOpsAlert';
  payload: { alertType: string; description: string };
}

// Phase 3 Intelligence Events
export interface MerchantDetectedEvent extends BaseEvent {
  eventType: 'MerchantDetected';
  payload: { transactionId: string; merchant: string };
}

export interface CategoryDetectedEvent extends BaseEvent {
  eventType: 'CategoryDetected';
  payload: { transactionId: string; merchant: string; category: string; confidence: number };
}

export interface CategoryReviewRequiredEvent extends BaseEvent {
  eventType: 'CategoryReviewRequired';
  payload: { transactionId: string; merchant: string; suggestedCategory: string; confidence: number };
}

export interface RecurringTransactionDetectedEvent extends BaseEvent {
  eventType: 'RecurringTransactionDetected';
  payload: { merchant: string; amount: number; interval: string; nextExpectedDate: string };
}

export interface FinancialPatternDetectedEvent extends BaseEvent {
  eventType: 'FinancialPatternDetected';
  payload: { patternType: string; description: string; impact: string };
}

export interface RecommendationGeneratedEvent extends BaseEvent {
  eventType: 'RecommendationGenerated';
  payload: { recommendationId: string; type: string; content: string };
}

export interface DuplicateTransactionDetectedEvent extends BaseEvent {
  eventType: 'DuplicateTransactionDetected';
  payload: { transactionId: string; suspectedDuplicateId: string; amount: number; merchant: string };
}

// Phase 3.5 Intelligence Core Events
export interface TransactionDetectedEvent extends BaseEvent {
  eventType: 'TransactionDetected';
  payload: { 
    rawPayload: any; 
    sourceProvider: string; 
  };
}

export interface TransactionNormalizedEvent extends BaseEvent {
  eventType: 'TransactionNormalized';
  payload: {
    merchant: string;
    amount: number;
    currency: string;
    referenceNumber?: string;
    paymentMethod?: string;
    timestamp: string;
    source: string;
    description: string;
    rawPayload: any;
  };
}

export interface TransactionScoredEvent extends BaseEvent {
  eventType: 'TransactionScored';
  payload: {
    merchant: string;
    amount: number;
    timestamp: string;
    source: string;
    confidenceScore: number;
    explainabilityReasons: string[];
    isDuplicate: boolean;
    duplicateOf?: string;
    normalizedData: any;
  };
}

export interface UserCorrectionAppliedEvent extends BaseEvent {
  eventType: 'UserCorrectionApplied';
  payload: {
    transactionId?: string;
    correctionType: string;
    oldValue: string;
    newValue: string;
    sourceProvider: string;
  };
}

export interface DuplicateEngineProcessedEvent extends BaseEvent {
  eventType: 'DuplicateEngineProcessed';
  payload: any; // Using any for brevity since it's an internal pipe event
}


// Phase 7 Financial Operating System Events
export interface AccountCreatedEvent extends BaseEvent {
  eventType: 'AccountCreated';
  payload: { accountId: string; ownerId?: string; classification: string; type: string; name: string };
}

export interface MoneyMovementCreatedEvent extends BaseEvent {
  eventType: 'MoneyMovementCreated';
  payload: { movementId: string; type: string; amount: number; sourceProvider: string; businessReason: string };
}

export interface MoneyMovementAppliedEvent extends BaseEvent {
  eventType: 'MoneyMovementApplied';
  payload: { movementId: string; status: string };
}

export interface LedgerUpdatedEvent extends BaseEvent {
  eventType: 'LedgerUpdated';
  payload: { accountId: string; movementId: string; amount: number; type: string };
}

export interface VerificationRequestedEvent extends BaseEvent {
  eventType: 'VerificationRequested';
  payload: { verificationId: string; targetId: string; targetType: string; verificationType: string };
}

export interface VerificationResolvedEvent extends BaseEvent {
  eventType: 'VerificationResolved';
  payload: { verificationId: string; status: string; responsePayload: any };
}

export interface WorkflowCreatedEvent extends BaseEvent {
  eventType: 'WorkflowCreated';
  payload: { workflowId: string; type: string; ownerId: string };
}

export interface WorkflowCompletedEvent extends BaseEvent {
  eventType: 'WorkflowCompleted';
  payload: { workflowId: string; status: string };
}

export interface WorkflowCommentAddedEvent extends BaseEvent {
  eventType: 'WorkflowCommentAdded';
  payload: { workflowId: string; commentId: string; authorId: string };
}

export interface TemplateExecutedEvent extends BaseEvent {
  eventType: 'TemplateExecuted';
  payload: { templateId: string; movementId: string };
}

// Union of all events
export type AppEvent =
  | TransactionCreatedEvent
  | TransactionUpdatedEvent
  | TransactionCorrectedEvent
  | BudgetUpdatedEvent
  | BudgetThresholdReachedEvent
  | LowBalanceDetectedEvent
  | LargeExpenseDetectedEvent
  | ChildCreatedEvent
  | ChildUpdatedEvent
  | MonthlyReportGeneratedEvent
  | FinancialHealthChangedEvent
  | RuleTriggeredEvent
  | NotificationCreatedEvent
  | DailyFinancialReviewEvent
  | WeeklySummaryEvent
  | MonthlyReportRequestedEvent
  | ActivityLoggedEvent
  | CriticalOpsAlertEvent
  | MerchantDetectedEvent
  | CategoryDetectedEvent
  | CategoryReviewRequiredEvent
  | RecurringTransactionDetectedEvent
  | FinancialPatternDetectedEvent
  | RecommendationGeneratedEvent
  | DuplicateTransactionDetectedEvent
  | TransactionDetectedEvent
  | TransactionNormalizedEvent
  | TransactionScoredEvent
  | DuplicateEngineProcessedEvent
  | UserCorrectionAppliedEvent
  | AccountCreatedEvent
  | MoneyMovementCreatedEvent
  | MoneyMovementAppliedEvent
  | LedgerUpdatedEvent
  | VerificationRequestedEvent
  | VerificationResolvedEvent
  | WorkflowCreatedEvent
  | WorkflowCompletedEvent
  | WorkflowCommentAddedEvent
  | TemplateExecutedEvent;
