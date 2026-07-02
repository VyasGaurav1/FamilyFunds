import { prisma } from '../utils/db';
import { eventBus } from '../events/eventBus';

interface CreateMovementParams {
  type: string;
  sourceProvider: string;
  businessReason: string;
  amount: number;
  currency?: string;
  category?: string;
  description?: string;
  sourceAccountId?: string;
  destinationAccountId?: string;
  correlationId?: string;
}

export class MovementService {
  /**
   * Core method to process a money movement.
   * Enforces double-entry accounting and emits standard events.
   */
  static async processMovement(params: CreateMovementParams) {
    const {
      type,
      sourceProvider,
      businessReason,
      amount,
      currency = 'INR',
      category,
      description,
      sourceAccountId,
      destinationAccountId,
      correlationId,
    } = params;

    if (!sourceAccountId && !destinationAccountId) {
      throw new Error('Movement must have at least a source or destination account.');
    }

    // Check if any child account involved is frozen
    const accountIds = [sourceAccountId, destinationAccountId].filter(Boolean) as string[];
    if (accountIds.length > 0) {
      const accounts = await prisma.account.findMany({ where: { id: { in: accountIds } } });
      const ownerIds = accounts.map(a => a.ownerId).filter(Boolean) as string[];
      if (ownerIds.length > 0) {
        const children = await prisma.child.findMany({ where: { id: { in: ownerIds } } });
        if (children.some(c => c.isFrozen)) {
          throw new Error('Cannot process movement for a frozen account.');
        }
      }

      if (sourceAccountId && destinationAccountId) {
        const sourceAcc = accounts.find(a => a.id === sourceAccountId);
        const destAcc = accounts.find(a => a.id === destinationAccountId);
        if (sourceAcc && destAcc && sourceAcc.type !== destAcc.type) {
          throw new Error('Transfers between different wallet types are not allowed.');
        }
      }
    }

    // Prevent negative balance
    if (sourceAccountId) {
      const currentBalance = await MovementService.calculateBalance(sourceAccountId);
      if (currentBalance < amount) {
        throw new Error('Insufficient balance in source account.');
      }
    }

    // Process atomically using a Prisma transaction
    const movement = await prisma.$transaction(async (tx) => {
      // 1. Create the MoneyMovement
      const newMovement = await tx.moneyMovement.create({
        data: {
          type,
          sourceProvider,
          businessReason,
          amount,
          currency,
          category,
          description,
          status: 'COMPLETED',
          correlationId,
        },
      });

      // 2. Generate Ledger Entries and Sync Legacy Transactions
      if (sourceAccountId) {
        await tx.ledgerEntry.create({
          data: {
            movementId: newMovement.id,
            accountId: sourceAccountId,
            type: 'DEBIT',
            amount,
            status: 'COMPLETED',
          },
        });
        
        // Sync Legacy Transaction if owner is Child
        const acc = await tx.account.findUnique({ where: { id: sourceAccountId } });
        if (acc && acc.ownerId) {
          const child = await tx.child.findUnique({ where: { id: acc.ownerId } });
          if (child) {
            await tx.transaction.create({
              data: {
                childId: child.id,
                type: 'DEBIT',
                amount,
                category: category || 'Transfer',
                description: description || businessReason,
                createdBy: 'SYSTEM',
              }
            });
          }
        }
      }

      if (destinationAccountId) {
        await tx.ledgerEntry.create({
          data: {
            movementId: newMovement.id,
            accountId: destinationAccountId,
            type: 'CREDIT',
            amount,
            status: 'COMPLETED',
          },
        });

        // Sync Legacy Transaction if owner is Child
        const acc = await tx.account.findUnique({ where: { id: destinationAccountId } });
        if (acc && acc.ownerId) {
          const child = await tx.child.findUnique({ where: { id: acc.ownerId } });
          if (child) {
            await tx.transaction.create({
              data: {
                childId: child.id,
                type: 'CREDIT',
                amount,
                category: category || 'Transfer',
                description: description || businessReason,
                createdBy: 'SYSTEM',
              }
            });
          }
        }
      }

      return newMovement;
    });

    // Resolve Family ID for real-time routing
    let familyId = 'SYSTEM';
    const anyAccountId = sourceAccountId || destinationAccountId;
    if (anyAccountId) {
      const acc = await prisma.account.findUnique({ where: { id: anyAccountId } });
      if (acc && acc.ownerId) {
        const child = await prisma.child.findUnique({ where: { id: acc.ownerId } });
        if (child) {
          familyId = child.parentId;
        } else {
          familyId = acc.ownerId;
        }
      }
    }

    // 3. Emit Events
    eventBus.publish({
      eventType: 'MoneyMovementCreated',
      parentId: familyId,
      triggerSource: sourceProvider,
      correlationId: correlationId,
      payload: {
        movementId: movement.id,
        type: movement.type,
        amount: Number(movement.amount),
        sourceProvider: movement.sourceProvider,
        businessReason: movement.businessReason,
        sourceAccountId,
        destinationAccountId
      }
    });

    if (sourceAccountId) {
      eventBus.publish({
        eventType: 'LedgerUpdated',
        parentId: familyId,
        triggerSource: sourceProvider,
        correlationId: correlationId,
        payload: {
          accountId: sourceAccountId,
          movementId: movement.id,
          amount: Number(movement.amount),
          type: 'DEBIT'
        }
      });
    }

    if (destinationAccountId) {
      eventBus.publish({
        eventType: 'LedgerUpdated',
        parentId: familyId,
        triggerSource: sourceProvider,
        correlationId: correlationId,
        payload: {
          accountId: destinationAccountId,
          movementId: movement.id,
          amount: Number(movement.amount),
          type: 'CREDIT'
        }
      });
    }

    return movement;
  }

  static async getLedgerByAccount(accountId: string) {
    return prisma.ledgerEntry.findMany({
      where: { accountId },
      include: {
        movement: true,
      },
      orderBy: { timestamp: 'desc' }
    });
  }

  static async calculateBalance(accountId: string) {
    const account = await prisma.account.findUnique({
      where: { id: accountId }
    });

    if (!account) throw new Error('Account not found');

    const entries = await prisma.ledgerEntry.findMany({
      where: { accountId, status: 'COMPLETED' }
    });

    let balance = Number(account.openingBalance);
    
    for (const entry of entries) {
      const entryAmount = Number(entry.amount);
      if (account.classification === 'ASSET' || account.classification === 'WALLET' || account.classification === 'GOAL' || account.classification === 'INVESTMENT') {
        if (entry.type === 'CREDIT') balance += entryAmount;
        if (entry.type === 'DEBIT') balance -= entryAmount;
      } else {
        // Liability / Loan
        if (entry.type === 'CREDIT') balance -= entryAmount;
        if (entry.type === 'DEBIT') balance += entryAmount;
      }
    }

    return balance;
  }

  static async getFamilyLedger(
    userId: string, 
    role: string, 
    filters?: { startDate?: string; endDate?: string; type?: string; page?: number; limit?: number }
  ) {
    let parentId = role === 'parent' ? userId : null;
    
    // If child, find their parentId
    if (role === 'child') {
      const child = await prisma.child.findUnique({ where: { id: userId } });
      if (child) parentId = child.parentId;
    }
    
    if (!parentId) throw new Error('Could not determine family structure');

    // Get all family members (Parent + Children)
    const children = await prisma.child.findMany({ where: { parentId } });
    const familyOwnerIds = [parentId, ...children.map(c => c.id)];

    // Get all accounts belonging to the family
    const familyAccounts = await prisma.account.findMany({
      where: { ownerId: { in: familyOwnerIds } },
      select: { id: true, name: true, ownerId: true }
    });
    const familyAccountIds = familyAccounts.map(a => a.id);

    // Build the query where clause
    const whereClause: any = {
      ledgerEntries: {
        some: {
          accountId: { in: familyAccountIds }
        }
      }
    };

    if (filters?.startDate || filters?.endDate) {
      whereClause.createdAt = {};
      if (filters.startDate) whereClause.createdAt.gte = new Date(filters.startDate);
      if (filters.endDate) {
        const end = new Date(filters.endDate);
        end.setDate(end.getDate() + 1);
        whereClause.createdAt.lte = end;
      }
    }

    if (filters?.type && filters.type !== 'ALL') {
      whereClause.type = filters.type;
    }

    const page = filters?.page || 1;
    const limit = filters?.limit || 100;
    const skip = (page - 1) * limit;

    // Get total count for pagination
    const totalCount = await prisma.moneyMovement.count({ where: whereClause });

    // Get paginated movements
    const movements = await prisma.moneyMovement.findMany({
      where: whereClause,
      include: {
        ledgerEntries: {
          include: {
            account: {
              select: { name: true, ownerId: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    });

    return {
      movements,
      pagination: {
        total: totalCount,
        page,
        limit,
        totalPages: Math.ceil(totalCount / limit)
      }
    };
  }
}
