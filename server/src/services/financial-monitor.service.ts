import { prisma } from '../utils/db';
import { MovementService } from './movement.service';
import { opsAlertService } from './ops-alert.service';
import { eventBus } from '../events/eventBus';

export class FinancialMonitorService {
  private isRunning = false;
  private intervalId?: NodeJS.Timeout;

  public start(intervalMs: number = 1000 * 60 * 60) { // Default to 1 hour
    if (this.isRunning) return;
    this.isRunning = true;
    
    // Initial run
    this.runReconciliation();
    
    // Schedule periodic runs
    this.intervalId = setInterval(() => {
      this.runReconciliation();
    }, intervalMs);
    
    console.log(`[FinancialMonitor] Started with interval ${intervalMs}ms`);
  }

  public stop() {
    this.isRunning = false;
    if (this.intervalId) clearInterval(this.intervalId);
    console.log('[FinancialMonitor] Stopped');
  }

  public async runReconciliation(): Promise<boolean> {
    try {
      console.log('[FinancialMonitor] Running automated reconciliation...');
      
      let hasVariance = false;
      const movements = await prisma.moneyMovement.findMany({
        include: { ledgerEntries: true }
      });

      for (const movement of movements) {
        let debits = 0;
        let credits = 0;

        for (const entry of movement.ledgerEntries) {
          if (entry.status !== 'COMPLETED') continue;
          const amount = Number(entry.amount);
          if (entry.type === 'DEBIT') debits += amount;
          if (entry.type === 'CREDIT') credits += amount;
        }

        const amt = Number(movement.amount);
        
        // Validation logic
        if (!((debits === amt && credits === amt) || 
              (debits === amt && credits === 0) || 
              (debits === 0 && credits === amt))) {
          hasVariance = true;
          opsAlertService.triggerCriticalAlert('FINANCIAL_VARIANCE', `Movement ${movement.id} has unbalanced entries: Amount=${amt}, Debits=${debits}, Credits=${credits}`);
        }
      }

      // Check for negative account balances for Asset/Wallet
      const accounts = await prisma.account.findMany({
        include: { entries: true }
      });
      
      for (const account of accounts) {
        let computedBalance = Number(account.openingBalance);
        for (const entry of account.entries) {
          if (entry.status !== 'COMPLETED') continue;
          const amount = Number(entry.amount);
          
          if (['ASSET', 'WALLET', 'GOAL', 'INVESTMENT'].includes(account.classification)) {
            if (entry.type === 'CREDIT') computedBalance += amount;
            if (entry.type === 'DEBIT') computedBalance -= amount;
          } else {
            if (entry.type === 'CREDIT') computedBalance -= amount;
            if (entry.type === 'DEBIT') computedBalance += amount;
          }
        }

        if (['ASSET', 'WALLET'].includes(account.classification) && computedBalance < 0) {
          hasVariance = true;
          opsAlertService.triggerCriticalAlert('NEGATIVE_BALANCE', `Account ${account.id} has a NEGATIVE balance: ₹${computedBalance}`);
        }
      }

      if (hasVariance) {
        console.error('[FinancialMonitor] FAILED: Reconciliation found variances!');
        // Update AppRelease status to indicate failure
        await prisma.appRelease.updateMany({
          where: { status: 'DEPLOYED' },
          data: { healthScore: 0 } 
        });
        return false;
      } else {
        console.log('[FinancialMonitor] PASSED: Zero variance found.');
        
        await prisma.opsTimeline.create({
          data: {
            eventType: 'RECONCILIATION_PASSED',
            description: 'Automated Financial Reconciliation passed with 0 variances.',
            operatorId: 'SYSTEM',
            status: 'INFO'
          }
        });
        
        return true;
      }

    } catch (error: any) {
      console.error('[FinancialMonitor] Error during reconciliation:', error);
      return false;
    }
  }
}

export const financialMonitorService = new FinancialMonitorService();
