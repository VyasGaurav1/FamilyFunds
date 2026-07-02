import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import { AccountService } from '../src/services/account.service';
import { MovementService } from '../src/services/movement.service';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Seeding database...');

  // Create a sample parent
  const parentPassword = await bcrypt.hash('parent123', 12);
  const parent = await prisma.parent.upsert({
    where: { email: 'parent@example.com' },
    update: {},
    create: {
      name: 'Rajesh Kumar',
      email: 'parent@example.com',
      passwordHash: parentPassword,
    },
  });
  console.log(`✅ Parent created: ${parent.name} (${parent.email})`);

  // Create sample children
  const childPassword = await bcrypt.hash('child123', 12);

  const child1 = await prisma.child.upsert({
    where: { username: 'aarav' },
    update: {},
    create: {
      parentId: parent.id,
      name: 'Aarav Kumar',
      username: 'aarav',
      passwordHash: childPassword,
      openingBalance: 5000,
    },
  });
  console.log(`✅ Child created: ${child1.name} (@${child1.username})`);

  const child2 = await prisma.child.upsert({
    where: { username: 'ananya' },
    update: {},
    create: {
      parentId: parent.id,
      name: 'Ananya Kumar',
      username: 'ananya',
      passwordHash: childPassword,
      openingBalance: 3000,
    },
  });
  console.log(`✅ Child created: ${child2.name} (@${child2.username})`);

  const child3 = await prisma.child.upsert({
    where: { username: 'rohan' },
    update: {},
    create: {
      parentId: parent.id,
      name: 'Rohan Kumar',
      username: 'rohan',
      passwordHash: childPassword,
      openingBalance: 2000,
    },
  });
  console.log(`✅ Child created: ${child3.name} (@${child3.username})`);

  // Create child accounts
  console.log('💰 Creating default accounts for children...');
  const child1Accounts = await AccountService.getAccountsByOwner(child1.id);
  const child2Accounts = await AccountService.getAccountsByOwner(child2.id);
  const child3Accounts = await AccountService.getAccountsByOwner(child3.id);

  // Add sample transactions as movements
  const txCount = await prisma.transaction.count();
  if (txCount === 0) {
    const transactions = [
      { childId: child1.id, type: 'CREDIT' as const, amount: 2000, category: 'Allowance', description: 'Monthly allowance from parents', createdBy: parent.id },
      { childId: child1.id, type: 'DEBIT' as const, amount: 150, category: 'Food', description: 'Lunch at school canteen', createdBy: child1.id },
      { childId: child1.id, type: 'DEBIT' as const, amount: 500, category: 'Education', description: 'Notebook and stationery', createdBy: child1.id },
      { childId: child1.id, type: 'DEBIT' as const, amount: 200, category: 'Entertainment', description: 'Movie ticket', createdBy: child1.id },
      { childId: child1.id, type: 'CREDIT' as const, amount: 500, category: 'Gift', description: 'Birthday gift from uncle', createdBy: child1.id },
      { childId: child1.id, type: 'DEBIT' as const, amount: 350, category: 'Shopping', description: 'New water bottle', createdBy: child1.id },
      { childId: child1.id, type: 'DEBIT' as const, amount: 100, category: 'Travel', description: 'Auto rickshaw fare', createdBy: child1.id },
      { childId: child1.id, type: 'DEBIT' as const, amount: 80, category: 'Food', description: 'Snacks after school', createdBy: child1.id },
      { childId: child2.id, type: 'CREDIT' as const, amount: 1500, category: 'Allowance', description: 'Monthly allowance', createdBy: parent.id },
      { childId: child2.id, type: 'DEBIT' as const, amount: 800, category: 'Education', description: 'Art supplies for project', createdBy: child2.id },
      { childId: child2.id, type: 'DEBIT' as const, amount: 120, category: 'Food', description: 'Juice and sandwich', createdBy: child2.id },
      { childId: child2.id, type: 'CREDIT' as const, amount: 300, category: 'Prize', description: 'Science quiz prize money', createdBy: child2.id },
      { childId: child2.id, type: 'DEBIT' as const, amount: 250, category: 'Shopping', description: 'Hair accessories', createdBy: child2.id },
      { childId: child3.id, type: 'CREDIT' as const, amount: 1000, category: 'Allowance', description: 'Weekly pocket money', createdBy: parent.id },
      { childId: child3.id, type: 'DEBIT' as const, amount: 450, category: 'Entertainment', description: 'Gaming subscription', createdBy: child3.id },
      { childId: child3.id, type: 'DEBIT' as const, amount: 200, category: 'Food', description: 'Pizza order', createdBy: child3.id },
      { childId: child3.id, type: 'DEBIT' as const, amount: 150, category: 'Fuel', description: 'Bicycle repair', createdBy: child3.id },
    ];

    const child1Main = child1Accounts.find(a => a.type === 'MAIN_BALANCE')!;
    const child2Main = child2Accounts.find(a => a.type === 'MAIN_BALANCE')!;
    const child3Main = child3Accounts.find(a => a.type === 'MAIN_BALANCE')!;

    const getWalletId = (childId: string) => {
      if (childId === child1.id) return child1Main.id;
      if (childId === child2.id) return child2Main.id;
      if (childId === child3.id) return child3Main.id;
      throw new Error('Unknown child');
    };

    for (const tx of transactions) {
      const walletId = getWalletId(tx.childId);
      if (tx.type === 'CREDIT') {
        await MovementService.processMovement({
          type: 'CREDIT',
          sourceProvider: 'MANUAL',
          businessReason: tx.category,
          amount: tx.amount,
          category: tx.category,
          description: tx.description,
          destinationAccountId: walletId,
        });
      } else {
        await MovementService.processMovement({
          type: 'DEBIT',
          sourceProvider: 'MANUAL',
          businessReason: tx.category,
          amount: tx.amount,
          category: tx.category,
          description: tx.description,
          sourceAccountId: walletId,
        });
      }
    }
    console.log(`✅ Processed ${transactions.length} sample transactions through double-entry ledger`);
  } else {
    console.log('⏭️  Transactions already exist, skipping...');
  }

  console.log('\n📋 Login credentials:');
  console.log('  Parent: parent@example.com / parent123');
  console.log('  Child 1: aarav / child123');
  console.log('  Child 2: ananya / child123');
  console.log('  Child 3: rohan / child123');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
