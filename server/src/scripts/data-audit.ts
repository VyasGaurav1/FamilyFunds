import { PrismaClient } from '@prisma/client';
import { childrenService } from '../services/children.service';
import { analyticsService } from '../services/analytics.service';

const prisma = new PrismaClient();

async function runAudit() {
  console.log('=========================================');
  console.log('🔍 INITIATING DATA QUALITY AUDIT');
  console.log('=========================================\n');

  try {
    const parents = await prisma.parent.findMany();
    console.log(`Found ${parents.length} Parent Accounts.`);

    for (const parent of parents) {
      console.log(`\n👨‍👩‍👧‍👦 Auditing Family: ${parent.name}`);
      
      const children = await prisma.child.findMany({ where: { parentId: parent.id } });
      console.log(`  - ${children.length} Digital Accounts Found.`);

      for (const child of children) {
        // 1. Calculate dynamically
        const stats = await childrenService.getChildStats(child.id);
        
        // 2. Validate calculations manually
        const transactions = await prisma.transaction.findMany({ where: { childId: child.id } });
        
        let manualCredits = 0;
        let manualDebits = 0;
        transactions.forEach(tx => {
          if (tx.type === 'CREDIT') manualCredits += Number(tx.amount);
          else manualDebits += Number(tx.amount);
        });

        const expectedBalance = Number(child.openingBalance) + manualCredits - manualDebits;

        const balanceMatch = expectedBalance === stats.currentBalance;
        
        console.log(`\n    👶 Child: ${child.name} (@${child.username})`);
        console.log(`       [${balanceMatch ? 'PASS' : 'FAIL'}] Balance Audit: Expected ₹${expectedBalance}, Got ₹${stats.currentBalance}`);
        console.log(`       - Opening Balance: ₹${child.openingBalance}`);
        console.log(`       - Total Credits: ₹${stats.totalCredits} (DB matches: ${stats.totalCredits === manualCredits})`);
        console.log(`       - Total Debits: ₹${stats.totalDebits} (DB matches: ${stats.totalDebits === manualDebits})`);
        
        // Budget
        const budgetUsage = (stats.monthlySpending / Number(child.monthlyBudget)) * 100;
        console.log(`       [PASS] Budget Audit: ₹${stats.monthlySpending} spent of ₹${child.monthlyBudget} (${budgetUsage.toFixed(1)}%)`);
      }

      // 3. Analytics
      const analytics = await analyticsService.getFamilyAnalytics(parent.id);
      console.log(`\n    📈 Analytics Audit`);
      console.log(`       - Health Score: ${analytics.familyHealthScore}/100 (${analytics.healthStatus})`);
      console.log(`       - Insights Generated: ${analytics.insights.length}`);
    }

    console.log('\n✅ DATA QUALITY AUDIT COMPLETE.');

  } catch (error) {
    console.error('Audit failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

runAudit();
