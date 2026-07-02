import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const treasuries = await prisma.account.findMany({
    where: { type: 'TREASURY' }
  });

  console.log(`Found ${treasuries.length} TREASURY accounts to delete.`);

  for (const t of treasuries) {
    // Delete associated ledger entries and transactions first if needed, 
    // but Prisma should cascade or we delete them manually
    await prisma.ledgerEntry.deleteMany({ where: { accountId: t.id } });
    await prisma.account.delete({ where: { id: t.id } });
    console.log(`Deleted Treasury: ${t.id}`);
  }

  console.log('Cleanup complete.');
}

main().finally(() => prisma.$disconnect());
