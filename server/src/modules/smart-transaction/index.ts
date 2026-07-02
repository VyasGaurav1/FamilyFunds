export function register(eventBus: any) {
  eventBus.on('TransactionCreated', (event: any) => {
    try {
      const { payload } = event;
      if (!payload || !payload.description) return;

      // Extremely simple merchant extraction for MVP
      // In a real system, this would use NLP or regex against common names
      let merchant = payload.description.split(' ')[0].trim();
      
      // Clean up common prepositions or useless words
      if (['Paid', 'To', 'At', 'For', 'Purchase'].includes(merchant)) {
        merchant = payload.description.split(' ')[1]?.trim() || merchant;
      }

      console.log(`[SmartTransactionEngine] Extracted merchant "${merchant}" from "${payload.description}"`);

      // Publish MerchantDetected
      eventBus.publish({
        eventType: 'MerchantDetected',
        parentId: event.parentId,
        childId: event.childId,
        triggerSource: 'Smart_Transaction_Engine',
        payload: {
          transactionId: payload.transactionId || event.eventId,
          merchant
        }
      });
      
    } catch (err) {
      console.error('[SmartTransactionEngine] Error processing transaction:', err);
    }
  });
}
