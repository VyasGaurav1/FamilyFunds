import { prisma } from '../utils/db';
import { analyticsService } from './analytics.service';

export class ReportsService {
  async getMonthlyReport(parentId: string, year: number, month: number) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    const children = await prisma.child.findMany({ where: { parentId } });
    const childIds = children.map(c => c.id);

    // 1. Total Spending
    const totalDebits = await prisma.transaction.aggregate({
      where: { childId: { in: childIds }, type: 'DEBIT', createdAt: { gte: startDate, lte: endDate } },
      _sum: { amount: true }
    });

    // 2. Total Income
    const totalCredits = await prisma.transaction.aggregate({
      where: { childId: { in: childIds }, type: 'CREDIT', createdAt: { gte: startDate, lte: endDate } },
      _sum: { amount: true }
    });

    // 3. Current Analytics snapshot
    const analytics = await analyticsService.getFamilyAnalytics(parentId);

    return {
      month: `${year}-${month.toString().padStart(2, '0')}`,
      totalSpending: Number(totalDebits._sum.amount || 0),
      totalIncome: Number(totalCredits._sum.amount || 0),
      healthScore: analytics.familyHealthScore,
      healthStatus: analytics.healthStatus,
      insights: analytics.insights,
      childComparison: analytics.childSpending,
      topCategories: analytics.categoryDistribution
    };
  }
}

export const reportsService = new ReportsService();
