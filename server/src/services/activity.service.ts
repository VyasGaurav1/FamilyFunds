import { prisma } from '../utils/db';
import { eventBus } from '../events/eventBus';
import { TransactionCreatedEvent, ChildCreatedEvent } from '../events/types';
import { childrenService } from './children.service';

export class ActivityService {
  public async handleTransactionCreated(event: TransactionCreatedEvent) {
    try {
      const { parentId, childId, payload } = event;
      
      const child = await childrenService.getChild(childId!, parentId);
      const actionWord = payload.type === 'CREDIT' ? 'received' : 'spent';
      const title = `${child.name} ${actionWord} ₹${payload.amount} on ${payload.category}`;

      await prisma.activity.create({
        data: {
          parentId,
          childId,
          type: 'TRANSACTION',
          title,
          description: payload.description,
          amount: payload.amount,
        }
      });
    } catch (error) {
      console.error('[ActivityService] Error handling TransactionCreated:', error);
    }
  }

  public async handleChildCreated(event: ChildCreatedEvent) {
    try {
      await prisma.activity.create({
        data: {
          parentId: event.parentId,
          childId: event.childId,
          type: 'CHILD_CREATED',
          title: `Account created for ${event.payload.name}`,
          description: 'A new digital wallet was set up.',
        }
      });
    } catch (error) {
      console.error('[ActivityService] Error handling ChildCreated:', error);
    }
  }

  public async handleMoneyMovementCreated(event: any) {
    try {
      const { parentId, payload } = event; // parentId here is the familyId
      
      let title = `Transfer of ₹${payload.amount}`;
      let childId = undefined;
      let sourceName = 'Parent';
      let destName = 'Parent';
      let sourceAccName = '';
      let destAccName = '';

      // Try to determine a childId if the source or destination belongs to a child
      // This is mostly so the activity can be associated with a child in the UI
      if (payload.sourceAccountId) {
        const sourceAcc = await prisma.account.findUnique({ where: { id: payload.sourceAccountId } });
        if (sourceAcc) {
          sourceAccName = sourceAcc.name;
          const child = await prisma.child.findUnique({ where: { id: sourceAcc.ownerId || '' } });
          if (child) {
            childId = child.id;
            sourceName = child.name;
          }
        }
      }

      if (payload.destinationAccountId) {
        const destAcc = await prisma.account.findUnique({ where: { id: payload.destinationAccountId } });
        if (destAcc) {
          destAccName = destAcc.name;
          const child = await prisma.child.findUnique({ where: { id: destAcc.ownerId || '' } });
          if (child) {
            childId = child.id;
            destName = child.name;
          }
        }
      }
      
      if (sourceAccName && destAccName) {
        title = `${sourceName} sent ₹${payload.amount} from ${sourceAccName} to ${destName}'s ${destAccName}`;
      } else if (sourceAccName) {
         title = `${sourceName} sent ₹${payload.amount} from ${sourceAccName}`;
      } else if (destAccName) {
         title = `${destName} received ₹${payload.amount} in ${destAccName}`;
      }

      await prisma.activity.create({
        data: {
          parentId,
          childId,
          type: payload.type,
          title,
          description: payload.businessReason || 'Money Movement',
          amount: payload.amount,
        }
      });
    } catch (error) {
      console.error('[ActivityService] Error handling MoneyMovementCreated:', error);
    }
  }

  // Phase 7 Workflow and Verification Activity
  public async handleWorkflowCreated(event: any) {
    try {
      const { parentId, payload } = event;
      await prisma.activity.create({
        data: {
          parentId,
          childId: payload.assigneeId === parentId ? undefined : payload.assigneeId,
          type: 'WORKFLOW_CREATED',
          title: `New ${payload.type.toLowerCase().replace('_', ' ')} created`,
          description: 'A new financial request was initiated.',
        }
      });
    } catch (error) {
      console.error('[ActivityService] Error handling WorkflowCreated:', error);
    }
  }

  public async handleWorkflowCompleted(event: any) {
    try {
      const { parentId, payload } = event;
      await prisma.activity.create({
        data: {
          parentId,
          type: 'WORKFLOW_COMPLETED',
          title: `Request ${payload.status.toLowerCase()}`,
          description: 'A financial request was resolved.',
        }
      });
    } catch (error) {
      console.error('[ActivityService] Error handling WorkflowCompleted:', error);
    }
  }

  public async handleVerificationRequested(event: any) {
    try {
      const { parentId, payload } = event;
      await prisma.activity.create({
        data: {
          parentId,
          type: 'VERIFICATION_REQUESTED',
          title: 'Verification requested',
          description: 'A new verification request is pending.',
        }
      });
    } catch (error) {
      console.error('[ActivityService] Error handling VerificationRequested:', error);
    }
  }

  public async handleVerificationResolved(event: any) {
    try {
      const { parentId, payload } = event;
      await prisma.activity.create({
        data: {
          parentId,
          type: 'VERIFICATION_RESOLVED',
          title: `Verification ${payload.status.toLowerCase()}`,
          description: 'A verification request was resolved.',
        }
      });
    } catch (error) {
      console.error('[ActivityService] Error handling VerificationResolved:', error);
    }
  }

  async getActivities(parentId: string, childId?: string, limit: number = 50) {
    const whereClause: any = { parentId };
    if (childId) {
      whereClause.childId = childId;
    }

    return await prisma.activity.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        child: {
          select: { name: true, username: true }
        }
      }
    });
  }
}

export const activityService = new ActivityService();
