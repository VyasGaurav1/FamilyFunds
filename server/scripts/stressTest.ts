import { PrismaClient } from '@prisma/client';
import { MovementService } from '../src/services/movement.service';
import crypto from 'crypto';

const prisma = new PrismaClient();

async function runStressTest() {
  console.log('Generating 10,000 movements to stress test financial integrity...');
  
  // Find a valid parent and child account
  const accounts = await prisma.account.findMany({ take: 2 });
  if (accounts.length < 2) {
    console.error('Not enough accounts to run stress test. Seed the database first.');
    process.exit(1);
  }

  const parentAccount = accounts[0];
  const childAccount = accounts[1];

  console.log(`Using Parent Account: ${parentAccount.id}`);
  console.log(`Using Child Account: ${childAccount.id}`);

  // To simulate 10,000 movements quickly, we'll bypass the event bus and prisma transaction overhead in the MovementService 
  // for the loop, OR we can just use MovementService and see how it performs under load.
  // Using MovementService is the real stress test!
  
  const BATCH_SIZE = 500; // Prisma/Node might struggle with 10k concurrent async calls, so we batch them.
  const TOTAL_MOVEMENTS = 10000;
  
  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < TOTAL_MOVEMENTS; i += BATCH_SIZE) {
    const batchPromises = [];
    for (let j = 0; j < BATCH_SIZE && (i + j) < TOTAL_MOVEMENTS; j++) {
      // Create random amount between 1 and 10
      const amount = Math.floor(Math.random() * 10) + 1;
      // Alternate between adding to parent and transferring to child
      if (j % 2 === 0) {
        // Parent receives money from external source
        batchPromises.push(
          MovementService.processMovement({
            type: 'BANK_TRANSFER',
            sourceProvider: 'AUTOMATION',
            businessReason: 'TEST_FUNDING',
            amount: amount,
            destinationAccountId: parentAccount.id,
            correlationId: crypto.randomUUID()
          })
        );
      } else {
        // Parent transfers to child
        batchPromises.push(
          MovementService.processMovement({
            type: 'INTERNAL_TRANSFER',
            sourceProvider: 'AUTOMATION',
            businessReason: 'ALLOWANCE',
            amount: amount,
            sourceAccountId: parentAccount.id,
            destinationAccountId: childAccount.id,
            correlationId: crypto.randomUUID()
          })
        );
      }
    }

    const results = await Promise.allSettled(batchPromises);
    results.forEach(res => {
      if (res.status === 'fulfilled') successCount++;
      else failCount++; // Some transfers might fail due to insufficient balance
    });
    
    console.log(`Processed ${i + BATCH_SIZE} / ${TOTAL_MOVEMENTS}... (Success: ${successCount}, Failed: ${failCount})`);
  }

  console.log('Stress test complete.');
  console.log(`Total Success: ${successCount}, Total Failed (likely NSF): ${failCount}`);
  
  process.exit(0);
}

runStressTest().catch(e => {
  console.error(e);
  process.exit(1);
});
