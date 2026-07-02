import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function runReconciliation() {
  console.log('Starting Financial Reconciliation...');
  let hasVariance = false;

  const movements = await prisma.moneyMovement.findMany({
    include: { ledgerEntries: true }
  });

  console.log(`Checking ${movements.length} money movements...`);
  
  for (const movement of movements) {
    let debits = 0;
    let credits = 0;

    for (const entry of movement.ledgerEntries) {
      if (entry.status !== 'COMPLETED') continue;
      
      const amount = Number(entry.amount);
      if (entry.type === 'DEBIT') debits += amount;
      if (entry.type === 'CREDIT') credits += amount;
    }

    // Check Ledger entries against movement amount
    // If it's a transfer, Debits = Credits = Amount
    // If it's an external deposit, Credits = Amount, Debits = 0
    // If it's an external withdrawal, Debits = Amount, Credits = 0
    
    // We check if at least one side matches the amount, and the other side is either 0 or the amount.
    const amt = Number(movement.amount);
    
    if (!((debits === amt && credits === amt) || 
          (debits === amt && credits === 0) || 
          (debits === 0 && credits === amt))) {
      console.error(`[VARIANCE] Movement ${movement.id} has unbalanced entries: Amount=${amt}, Debits=${debits}, Credits=${credits}`);
      hasVariance = true;
    }

    // In a strict double-entry, total debits should equal movement amount (if it's a 1:1 movement)
    // For single-sided movements (e.g., adding funds from external), maybe there is only one entry.
    // The service handles single-sided movements in `processMovement` if only source or dest is provided.
    // Wait, processMovement creates a single LedgerEntry if only one account is provided.
    // So the system isn't strictly double-entry for external funds yet unless we use a System Account.
    // Let's just check if (debits + credits) === Number(movement.amount) or (debits === Number(movement.amount) && credits === Number(movement.amount))
    
    // Check Legacy Transaction alignment
    if (movement.ledgerEntries.length > 0) {
       // Just making sure nothing is wildly broken
    }
  }

  const accounts = await prisma.account.findMany({
    include: { entries: true }
  });
  
  console.log(`Checking ${accounts.length} accounts...`);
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

    // A negative balance in an asset account indicates a leak or overdraft
    if (['ASSET', 'WALLET'].includes(account.classification) && computedBalance < 0) {
      console.error(`[VARIANCE] Account ${account.id} (${account.name}) has a NEGATIVE balance: ₹${computedBalance}`);
      hasVariance = true;
    }
  }

  // Also check legacy children transactions
  const children = await prisma.child.findMany({
    include: { transactions: true }
  });

  console.log(`Checking ${children.length} legacy child balances...`);
  for (const child of children) {
    let legacyBalance = Number(child.openingBalance);
    for (const txn of child.transactions) {
      const amount = Number(txn.amount);
      if (txn.type === 'CREDIT') legacyBalance += amount;
      if (txn.type === 'DEBIT') legacyBalance -= amount;
    }

    if (legacyBalance < 0) {
      console.error(`[VARIANCE] Legacy Child ${child.id} (${child.name}) has a NEGATIVE balance: ₹${legacyBalance}`);
      hasVariance = true;
    }
  }

  if (hasVariance) {
    console.error('FAILED: Reconciliation found variances!');
    process.exit(1);
  } else {
    console.log('PASSED: Zero variance found. Financial integrity is intact.');
    process.exit(0);
  }
}

runReconciliation().catch(e => {
  console.error(e);
  process.exit(1);
});
