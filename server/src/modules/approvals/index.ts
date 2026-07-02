import { Request, Response } from 'express';
import { prisma } from '../../utils/db';

export function register(eventBus: any) {
  // Listen for ExpenseRequests and trigger Approval workflows if threshold exceeded
  // For now, we handle it via the route directly below.
}

export function initRoutes(app: any, eventBus: any) {
  // Route for a child to request a large expense
  app.post('/api/approvals/request', async (req: Request, res: Response) => {
    try {
      const { parentId, childId, requestedAmount, category, description } = req.body;
      
      const approval = await prisma.approval.create({
        data: {
          parentId,
          childId,
          requestedAmount,
          category,
          description,
          status: 'PENDING'
        }
      });

      // Notify parent via Event Bus
      eventBus.publish({
        eventType: 'NotificationCreated',
        parentId,
        childId,
        triggerSource: 'Approval_Workflow',
        payload: {
          type: 'APPROVAL_REQUEST',
          title: 'Expense Approval Required',
          message: `Child requested ${requestedAmount} for ${category}.`,
          severity: 'INFO'
        }
      });

      res.status(201).json({ success: true, data: approval });
    } catch (error) {
      console.error('[Approvals]', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // Route for parent to approve/reject
  app.post('/api/approvals/:id/decide', async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const { status } = req.body; // 'APPROVED' or 'REJECTED'

      const approval = await prisma.approval.update({
        where: { id },
        data: { status }
      });

      if (status === 'APPROVED') {
        eventBus.publish({
          eventType: 'TransactionCreated',
          parentId: approval.parentId,
          childId: approval.childId,
          triggerSource: 'Approval_Workflow',
          payload: {
            type: 'DEBIT',
            amount: Number(approval.requestedAmount),
            category: approval.category,
            description: approval.description
          }
        });
      }

      res.json({ success: true, data: approval });
    } catch (error) {
      console.error('[Approvals]', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });
}
