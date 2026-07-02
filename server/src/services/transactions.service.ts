import { Prisma } from '@prisma/client';
import { prisma } from '../utils/db';
import { NotFoundError, ForbiddenError } from '../utils/errors';
import { eventBus } from '../events/eventBus';export class TransactionsService {
  async createTransaction(
    data: {
      childId: string;
      type: 'CREDIT' | 'DEBIT';
      amount: number;
      category: string;
      description: string;
      note?: string | null;
      createdBy: string;
    },
    force: boolean = false
  ) {
    const child = await prisma.child.findUnique({ where: { id: data.childId } });
    if (!child) {
      throw new NotFoundError('Child account not found');
    }

    if (!force) {
      // Feature 6: Detect duplicates BEFORE creating
      const twoDaysAgo = new Date();
      twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
      
      const potentialDuplicate = await prisma.transaction.findFirst({
        where: {
          childId: data.childId,
          type: data.type,
          amount: new Prisma.Decimal(data.amount),
          category: data.category,
          createdAt: { gte: twoDaysAgo }
        }
      });

      if (potentialDuplicate) {
        // We found a duplicate, return a specific response or throw a specific error.
        // For simplicity, we throw a custom error that the controller can catch.
        throw new Error(`DUPLICATE_DETECTED:${potentialDuplicate.id}`);
      }
    }

    // 1. Perform the database write
    const result = await prisma.transaction.create({
      data: {
        childId: data.childId,
        type: data.type,
        amount: new Prisma.Decimal(data.amount),
        category: data.category,
        description: data.description,
        note: data.note || null,
        createdBy: data.createdBy,
      },
    });

    // 2. Emit Async Event for EDA Subscribers
    eventBus.publish({
      eventType: 'TransactionCreated',
      parentId: child.parentId,
      childId: child.id,
      triggerSource: 'TransactionsService',
      payload: {
        transactionId: result.id,
        type: data.type,
        amount: data.amount,
        category: data.category,
        description: data.description
      }
    });

    return result;
  }

  async getTransactions(
    childId: string,
    userId: string,
    userRole: 'parent' | 'child',
    filters: {
      search?: string;
      category?: string;
      type?: 'CREDIT' | 'DEBIT';
      startDate?: string;
      endDate?: string;
      page: number;
      limit: number;
    }
  ) {
    await this.authorizeAccess(childId, userId, userRole);

    const where: Prisma.TransactionWhereInput = { childId };

    if (filters.search) {
      where.description = { contains: filters.search, mode: 'insensitive' };
    }
    if (filters.category) {
      where.category = filters.category;
    }
    if (filters.type) {
      where.type = filters.type;
    }
    if (filters.startDate || filters.endDate) {
      where.createdAt = {};
      if (filters.startDate) {
        where.createdAt.gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        const end = new Date(filters.endDate);
        end.setDate(end.getDate() + 1);
        where.createdAt.lte = end;
      }
    }

    const skip = (filters.page - 1) * filters.limit;

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        select: {
          id: true,
          type: true,
          amount: true,
          category: true,
          description: true,
          note: true,
          createdAt: true,
          createdBy: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: filters.limit,
      }),
      prisma.transaction.count({ where }),
    ]);

    return {
      transactions: transactions.map(tx => ({ ...tx, amount: Number(tx.amount) })),
      pagination: {
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages: Math.ceil(total / filters.limit),
      },
    };
  }

  async getTransactionStats(childId: string, userId: string, userRole: 'parent' | 'child') {
    await this.authorizeAccess(childId, userId, userRole);

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const categorySpending = await prisma.transaction.groupBy({
      by: ['category'],
      where: {
        childId,
        type: 'DEBIT',
        createdAt: { gte: startOfMonth },
      },
      _sum: { amount: true },
      orderBy: { _sum: { amount: 'desc' } },
    });

    const monthDebits = await prisma.transaction.findMany({
      where: {
        childId,
        type: 'DEBIT',
        createdAt: { gte: startOfMonth },
      },
      select: { amount: true, createdAt: true },
    });

    const weeklySpending = [
      { name: 'Week 1', spent: 0 },
      { name: 'Week 2', spent: 0 },
      { name: 'Week 3', spent: 0 },
      { name: 'Week 4+', spent: 0 },
    ];

    for (const tx of monthDebits) {
      const dayOfMonth = new Date(tx.createdAt).getDate();
      const amount = Number(tx.amount);
      
      if (dayOfMonth <= 7) weeklySpending[0].spent += amount;
      else if (dayOfMonth <= 14) weeklySpending[1].spent += amount;
      else if (dayOfMonth <= 21) weeklySpending[2].spent += amount;
      else weeklySpending[3].spent += amount;
    }

    const [creditCount, debitCount] = await Promise.all([
      prisma.transaction.count({ where: { childId, type: 'CREDIT' } }),
      prisma.transaction.count({ where: { childId, type: 'DEBIT' } }),
    ]);

    return {
      categorySpending: categorySpending.map((c) => ({
        category: c.category,
        amount: Number(c._sum.amount || 0),
      })),
      weeklySpending,
      creditCount,
      debitCount,
      totalTransactions: creditCount + debitCount,
    };
  }

  private async authorizeAccess(childId: string, userId: string, userRole: 'parent' | 'child') {
    if (userRole === 'child') {
      if (childId !== userId) {
        throw new ForbiddenError('You can only view your own transactions');
      }
    } else {
      const child = await prisma.child.findFirst({
        where: { id: childId, parentId: userId },
      });
      if (!child) {
        throw new NotFoundError('Child not found');
      }
    }
  }
}

export const transactionsService = new TransactionsService();
