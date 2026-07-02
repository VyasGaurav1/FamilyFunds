import { prisma } from '../utils/db';
import { eventBus } from '../events/eventBus';
import { MovementService } from './movement.service';

export class VerificationService {
  static async getVerificationsByUserId(userId: string) {
    // Get both verifications initiated BY the user and assigned TO the user
    return prisma.verificationRequest.findMany({
      where: {
        OR: [
          { initiatorId: userId },
          { verifierId: userId }
        ]
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  static async createVerificationRequest(data: {
    targetId: string;
    targetType: string;
    verificationType: string;
    initiatorId?: string;
    verifierId?: string;
    payload?: any;
  }) {
    const request = await prisma.verificationRequest.create({
      data: {
        targetId: data.targetId,
        targetType: data.targetType,
        verificationType: data.verificationType,
        initiatorId: data.initiatorId,
        verifierId: data.verifierId,
        payload: data.payload || {},
      }
    });

    eventBus.publish({
      eventType: 'VerificationRequested',
      parentId: data.verifierId || data.initiatorId || 'SYSTEM',
      triggerSource: 'SYSTEM',
      payload: {
        verificationId: request.id,
        targetId: request.targetId,
        targetType: request.targetType,
        verificationType: request.verificationType
      }
    });

    return request;
  }

  static async resolveVerification(id: string, status: 'ACCEPTED' | 'REJECTED' | 'APPLIED', responsePayload: any = {}) {
    // Fetch the verification request
    const existing = await prisma.verificationRequest.findUnique({ where: { id } });
    if (!existing) throw new Error('Verification request not found');

    const request = await prisma.verificationRequest.update({
      where: { id },
      data: { status, responsePayload }
    });

    // If this is a PARENT_APPROVAL or CHILD_VERIFICATION for a money transfer and it was ACCEPTED, create the movement
    if (status === 'ACCEPTED' && (request.verificationType === 'PARENT_APPROVAL' || request.verificationType === 'CHILD_VERIFICATION')) {
      const payload: any = request.payload;
      if (payload && payload.amount && payload.destinationAccountId) {
        // If responsePayload contains a corrected amount, use it, else use original amount
        const finalAmount = responsePayload?.actualAmount ? Number(responsePayload.actualAmount) : Number(payload.amount);
        
        await MovementService.processMovement({
          type: request.verificationType === 'CHILD_VERIFICATION' ? 'INTERNAL_TRANSFER' : 'CASH_TRANSFER',
          sourceProvider: 'MANUAL',
          businessReason: payload.category || 'Transfer',
          amount: finalAmount,
          category: payload.category || 'Transfer',
          description: payload.note || 'Verification completed',
          destinationAccountId: payload.destinationAccountId,
          sourceAccountId: payload.sourceAccountId,
          correlationId: request.id
        });

        // Optionally transition verification to APPLIED
        await prisma.verificationRequest.update({
          where: { id },
          data: { status: 'APPLIED' }
        });
      }
    }

    eventBus.publish({
      eventType: 'VerificationResolved',
      parentId: request.verifierId || request.initiatorId || 'SYSTEM',
      triggerSource: 'USER',
      payload: {
        verificationId: request.id,
        status: request.status,
        responsePayload
      }
    });

    return request;
  }
}
