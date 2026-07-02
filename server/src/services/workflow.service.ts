import { prisma } from '../utils/db';
import { eventBus } from '../events/eventBus';

export class WorkflowService {
  static async getWorkflowsByUserId(userId: string) {
    return prisma.workflowRequest.findMany({
      where: {
        OR: [
          { ownerId: userId },
          { assigneeId: userId }
        ]
      },
      include: {
        comments: {
          orderBy: { createdAt: 'asc' }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  static async createWorkflow(data: {
    type: string;
    ownerId: string;
    assigneeId?: string;
    priority?: string;
    relatedEntities?: any;
    title?: string;
    description?: string;
  }) {
    // If we want title/description on WorkflowRequest directly we could add it to Prisma,
    // but we can also store it in relatedEntities for now without changing schema.
    const relatedEntities = data.relatedEntities || {};
    if (data.title) relatedEntities.title = data.title;
    if (data.description) relatedEntities.description = data.description;

    const workflow = await prisma.workflowRequest.create({
      data: {
        type: data.type,
        ownerId: data.ownerId,
        assigneeId: data.assigneeId,
        priority: data.priority || 'NORMAL',
        relatedEntities: relatedEntities
      }
    });

    eventBus.publish({
      eventType: 'WorkflowCreated',
      parentId: data.ownerId,
      triggerSource: 'USER',
      payload: {
        workflowId: workflow.id,
        type: workflow.type,
        ownerId: workflow.ownerId,
        assigneeId: workflow.assigneeId
      }
    });

    return workflow;
  }

  static async completeWorkflow(id: string, status: 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED') {
    const workflow = await prisma.workflowRequest.update({
      where: { id },
      data: { status }
    });

    eventBus.publish({
      eventType: 'WorkflowCompleted',
      parentId: workflow.ownerId,
      triggerSource: 'USER',
      payload: {
        workflowId: workflow.id,
        status: workflow.status
      }
    });

    return workflow;
  }

  static async addComment(workflowId: string, authorId: string, content: string) {
    const comment = await prisma.workflowComment.create({
      data: {
        requestId: workflowId,
        authorId,
        content
      }
    });

    const workflow = await prisma.workflowRequest.findUnique({ where: { id: workflowId } });
    if (workflow) {
      eventBus.publish({
        eventType: 'WorkflowCommentAdded',
        parentId: workflow.ownerId,
        triggerSource: 'USER',
        payload: {
          workflowId,
          commentId: comment.id,
          authorId
        }
      });
    }

    return comment;
  }
}
