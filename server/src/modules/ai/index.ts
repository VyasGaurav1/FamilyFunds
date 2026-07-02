export function register(eventBus: any) {
  eventBus.on('TransactionCreated', (event: any) => {
    const { amount, category, description, type } = event.payload;

    if (type !== 'DEBIT') return;

    // Static Rules Engine for Insights (MVP alternative to LLM)
    setTimeout(() => {
      const numAmount = Number(amount);
      
      if (numAmount > 1000) {
        eventBus.publish({
          eventType: 'FinancialHealthChanged',
          parentId: event.parentId,
          childId: event.childId,
          triggerSource: 'Rules_Engine',
          payload: {
            insight: `Large expense detected (₹${numAmount}). Consider reviewing this transaction.`,
            type: 'WARNING'
          }
        });
      } else if (category === 'Entertainment' && numAmount > 500) {
        eventBus.publish({
          eventType: 'FinancialHealthChanged',
          parentId: event.parentId,
          childId: event.childId,
          triggerSource: 'Rules_Engine',
          payload: {
            insight: 'High spending in Entertainment. Ensure it aligns with your budget.',
            type: 'INFO'
          }
        });
      }
    }, 100);
  });
}
