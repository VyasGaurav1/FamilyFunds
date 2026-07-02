import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const parents = await prisma.parent.findMany();
  const parentIds = parents.map(p => p.id);

  console.log('Parent IDs:', parentIds);

  const invalidAccounts = await prisma.account.findMany({
    where: {
      ownerId: { in: parentIds },
      type: { in: ['MAIN_BALANCE', 'CASH_WALLET'] }
    }
  });

  console.log('Invalid parent accounts found:', invalidAccounts.length);

  for (const acc of invalidAccounts) {
    console.log(`Deleting invalid account: ${acc.id} (${acc.type}) for parent ${acc.ownerId}`);
    await prisma.account.delete({ where: { id: acc.id } });
  }

  console.log('Done');
}

main().finally(() => prisma.$disconnect());
