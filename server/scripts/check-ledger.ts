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
  const accounts = await prisma.account.findMany({ include: { entries: true } });
  for (const account of accounts) {
    console.log(`Account ${account.name} (Opening: ${account.openingBalance}) has ${account.entries.length} entries.`);
    for (const entry of account.entries) {
      console.log(`  Entry: ${entry.type} ${entry.amount} | Status: ${entry.status}`);
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
