import { Request, Response } from 'express';

export function register(eventBus: any) {
  // Webhooks primarily publish events, they don't necessarily subscribe.
}

export function initRoutes(app: any, eventBus: any) {
  // Example Webhook for a Bank API
  app.post('/api/webhooks/bank', (req: Request, res: Response) => {
    try {
      const payload = req.body;
      
      // Basic validation
      if (!payload.accountId || !payload.amount) {
        return res.status(400).json({ error: 'Invalid payload' });
      }

      // Publish to Event Bus
      eventBus.publish({
        eventType: 'TransactionCreated',
        parentId: payload.parentId || 'system',
        childId: payload.accountId,
        triggerSource: 'Webhook_Bank',
        payload: {
          type: payload.amount < 0 ? 'DEBIT' : 'CREDIT',
          amount: Math.abs(payload.amount),
          category: payload.category || 'Uncategorized',
          description: payload.description || 'Bank sync',
        }
      });

      res.status(200).json({ success: true, message: 'Webhook processed' });
    } catch (error) {
      console.error('[Webhooks]', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });
}
