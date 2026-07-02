import { Prisma } from '@prisma/client';
import { prisma } from '../utils/db';
import { hashPassword } from '../utils/password';
import { ConflictError, NotFoundError } from '../utils/errors';

export class ChildrenService {
  async createChild(parentId: string, data: {
    name: string;
    username: string;
    password: string;
    openingBalance: number;
  }) {
    const existing = await prisma.child.findUnique({ where: { username: data.username } });
    if (existing) {
      throw new ConflictError('Username is already taken');
    }

    const passwordHash = await hashPassword(data.password);
    const child = await prisma.child.create({
      data: {
        parentId,
        name: data.name,
        username: data.username,
        passwordHash,
        openingBalance: new Prisma.Decimal(data.openingBalance),
      },
      select: {
        id: true,
        name: true,
        username: true,
        openingBalance: true,
        monthlyBudget: true,
        createdAt: true,
      },
    });

    return child;
  }

  async updateChild(childId: string, parentId: string, data: { monthlyBudget?: number, isFrozen?: boolean }) {
    const child = await prisma.child.findFirst({ where: { id: childId, parentId } });
    if (!child) throw new NotFoundError('Child not found');

    const updated = await prisma.child.update({
      where: { id: childId },
      data: {
        ...(data.monthlyBudget !== undefined && { monthlyBudget: new Prisma.Decimal(data.monthlyBudget) }),
        ...(data.isFrozen !== undefined && { isFrozen: data.isFrozen })
      },
      select: {
        id: true,
        name: true,
        username: true,
        openingBalance: true,
        monthlyBudget: true,
        isFrozen: true,
        createdAt: true,
      }
    });

    return updated;
  }

  async getChildren(parentId: string) {
    const children = await prisma.child.findMany({
      where: { parentId },
      select: {
        id: true,
        name: true,
        username: true,
        openingBalance: true,
        monthlyBudget: true,
        isFrozen: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    const childrenWithStats = await Promise.all(
      children.map(async (child) => {
        const stats = await this.getChildStats(child.id);
        return { 
          ...child, 
          monthlyBudget: Number(child.monthlyBudget),
          ...stats 
        };
      })
    );

    return childrenWithStats;
  }

  async getChild(childId: string, parentId: string) {
    const child = await prisma.child.findFirst({
      where: { id: childId, parentId },
      select: {
        id: true,
        name: true,
        username: true,
        openingBalance: true,
        monthlyBudget: true,
        isFrozen: true,
        createdAt: true,
      },
    });

    if (!child) {
      throw new NotFoundError('Child not found');
    }

    const stats = await this.getChildStats(child.id);
    return { 
      ...child, 
      monthlyBudget: Number(child.monthlyBudget),
      ...stats 
    };
  }

  async getChildStats(childId: string) {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const child = await prisma.child.findUnique({
      where: { id: childId },
      select: { openingBalance: true, createdAt: true },
    });

    if (!child) {
      throw new NotFoundError('Child not found');
    }

    const [totalCredits, totalDebits, monthlySpending, todaySpending, latestDebit] = await Promise.all([
      prisma.transaction.aggregate({
        where: { childId, type: 'CREDIT' },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: { childId, type: 'DEBIT' },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: {
          childId,
          type: 'DEBIT',
          createdAt: { gte: startOfMonth },
        },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: {
          childId,
          type: 'DEBIT',
          createdAt: { gte: startOfDay },
        },
        _sum: { amount: true },
      }),
      prisma.transaction.findFirst({
        where: { childId, type: 'DEBIT' },
        orderBy: { createdAt: 'desc' },
        select: { createdAt: true },
      }),
    ]);

    const openingBalance = Number(child.openingBalance);
    const credits = Number(totalCredits._sum.amount || 0);
    const debits = Number(totalDebits._sum.amount || 0);
    const currentBalance = openingBalance + credits - debits;

    let streak = 0;
    if (latestDebit) {
      const msSinceLastDebit = now.getTime() - latestDebit.createdAt.getTime();
      streak = Math.floor(msSinceLastDebit / (1000 * 60 * 60 * 24));
    } else {
      const msSinceCreation = now.getTime() - (child.createdAt?.getTime() || now.getTime());
      streak = Math.floor(msSinceCreation / (1000 * 60 * 60 * 24));
    }

    return {
      currentBalance,
      openingBalance,
      totalCredits: credits,
      totalDebits: debits,
      monthlySpending: Number(monthlySpending._sum.amount || 0),
      todaySpending: Number(todaySpending._sum.amount || 0),
      streak,
    };
  }

  async checkUsernameAvailable(username: string): Promise<boolean> {
    const existing = await prisma.child.findUnique({ where: { username } });
    return !existing;
  }
}

export const childrenService = new ChildrenService();
