import { prisma } from '../utils/db';
import { eventBus } from '../events/eventBus';
import { TransactionCreatedEvent, BudgetUpdatedEvent } from '../events/types';

export class AnalyticsService {
  public handleTransactionCreated(event: TransactionCreatedEvent) {
    // In a fully scaled system, we would update an analytics cache here.
    // We could also emit an AnalyticsUpdated event here.
    eventBus.publish({
      eventType: 'FinancialHealthChanged',
      parentId: event.parentId,
      childId: event.childId,
      triggerSource: 'AnalyticsService',
      payload: { oldScore: 0, newScore: 0, reasons: [] } // Mock payload for EDA flow
    });
  }

  public handleBudgetUpdated(event: BudgetUpdatedEvent) {
  }

  async getFamilyAnalytics(parentId: string) {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    // Get all children for the parent
    const children = await prisma.child.findMany({
      where: { parentId },
      select: { id: true, name: true, monthlyBudget: true }
    });
    
    const childIds = children.map(c => c.id);

    // 1. Total Monthly Spending by Category
    const categorySpending = await prisma.transaction.groupBy({
      by: ['category'],
      where: {
        childId: { in: childIds },
        type: 'DEBIT',
        createdAt: { gte: startOfMonth },
      },
      _sum: { amount: true },
      orderBy: { _sum: { amount: 'desc' } },
    });

    // 2. Spending per child this month
    const childSpending = await prisma.transaction.groupBy({
      by: ['childId'],
      where: {
        childId: { in: childIds },
        type: 'DEBIT',
        createdAt: { gte: startOfMonth },
      },
      _sum: { amount: true },
    });

    // 3. Process child spending map
    let topSpender = null;
    let maxSpent = 0;

    const childSpendingMap = childSpending.map(cs => {
      const child = children.find(c => c.id === cs.childId);
      const spent = Number(cs._sum.amount || 0);
      
      if (spent > maxSpent) {
        maxSpent = spent;
        topSpender = child?.name;
      }

      return {
        childId: cs.childId,
        name: child?.name,
        spent,
        budget: Number(child?.monthlyBudget || 0),
      };
    });

    // 4. Calculate Financial Health Score (0-100)
    let totalScore = 100;
    
    // Deduct points for kids over budget
    const overBudgetKids = childSpendingMap.filter(c => c.spent >= c.budget);
    totalScore -= (overBudgetKids.length * 15);
    
    // Deduct points for kids near budget
    const nearBudgetKids = childSpendingMap.filter(c => c.spent >= c.budget * 0.85 && c.spent < c.budget);
    totalScore -= (nearBudgetKids.length * 5);

    // Floor the score at 0
    totalScore = Math.max(0, Math.round(totalScore));

    let healthStatus = 'Critical';
    if (totalScore >= 90) healthStatus = 'Excellent';
    else if (totalScore >= 70) healthStatus = 'Healthy';
    else if (totalScore >= 50) healthStatus = 'Attention Needed';

    // 5. Generate Smart Insights dynamically
    const insights = [];
    
    if (topSpender) {
      insights.push({
        type: 'TREND',
        content: `Child with highest spending is ${topSpender} (₹${maxSpent}).`
      });
    }

    if (categorySpending.length > 0) {
      const topCategory = categorySpending[0];
      insights.push({
        type: 'WARNING',
        content: `Largest spending category is ${topCategory.category} (₹${topCategory._sum.amount}).`
      });
    }

    // Identify best budget discipline
    let bestDiscipline = null;
    let lowestPct = 100;
    childSpendingMap.forEach(c => {
      if (c.budget > 0) {
        const pct = (c.spent / c.budget) * 100;
        if (pct < lowestPct) {
          lowestPct = pct;
          bestDiscipline = c.name;
        }
      }
    });

    if (bestDiscipline) {
      insights.push({
        type: 'POSITIVE',
        content: `Child with best budget discipline is ${bestDiscipline} (only ${Math.round(lowestPct)}% used).`
      });
    }

    return {
      familyHealthScore: totalScore,
      healthStatus,
      categoryDistribution: categorySpending.map(c => ({
        name: c.category,
        value: Number(c._sum.amount || 0)
      })),
      childSpending: childSpendingMap,
      insights
    };
  }
}

export const analyticsService = new AnalyticsService();
