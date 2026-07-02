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
  console.log('🌱 Setting up default accounts for existing users...');

  // Setup Child Accounts
  const children = await prisma.child.findMany();
  for (const child of children) {
    const existingBank = await prisma.account.findFirst({
      where: { ownerId: child.id, type: 'MAIN_BALANCE' }
    });

    if (!existingBank) {
      await prisma.account.create({
        data: {
          ownerId: child.id,
          classification: 'ASSET',
          type: 'MAIN_BALANCE',
          name: `Digital Wallet`,
          openingBalance: child.openingBalance || 1000,
          currency: 'INR',
          status: 'ACTIVE'
        }
      });
      console.log(`✅ Created Digital Wallet for Child: ${child.name}`);
    } else {
      console.log(`ℹ️ Digital Wallet already exists for Child: ${child.name}`);
    }
  }

  console.log('✅ Account setup complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
