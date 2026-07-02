import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🔄 Backfilling legacy Transactions from MoneyMovements...');
  
  const movements = await prisma.moneyMovement.findMany({
    include: { ledgerEntries: true }
  });

  for (const movement of movements) {
    for (const entry of movement.ledgerEntries) {
      const account = await prisma.account.findUnique({ where: { id: entry.accountId } });
      if (account && account.ownerId) {
        const child = await prisma.child.findUnique({ where: { id: account.ownerId } });
        if (child) {
          // Check if a transaction already exists for this movement amount/time (rough check)
          const existing = await prisma.transaction.findFirst({
            where: {
              childId: child.id,
              type: entry.type as 'CREDIT' | 'DEBIT',
              amount: entry.amount,
              createdAt: movement.createdAt,
            }
          });

          if (!existing) {
            await prisma.transaction.create({
              data: {
                childId: child.id,
                type: entry.type as 'CREDIT' | 'DEBIT',
                amount: entry.amount,
                category: movement.category || 'Transfer',
                description: movement.description || movement.businessReason,
                createdBy: 'SYSTEM',
                createdAt: movement.createdAt, // Backdate it
              }
            });
            console.log(`✅ Backfilled ${entry.type} of ${entry.amount} for ${child.name}`);
          } else {
            console.log(`ℹ️ Transaction already exists for ${child.name} - skipping.`);
          }
        }
      }
    }
  }

  console.log('✅ Backfill complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
