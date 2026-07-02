import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { MovementService } from '../src/services/movement.service';

const prisma = new PrismaClient();

async function main() {
  const children = await prisma.child.findMany();
  if (children.length === 0) {
    console.log('No child found');
    return;
  }
  const child = children[0];

  const account = await prisma.account.findFirst({
    where: { ownerId: child.id, type: 'CASH_WALLET' }
  });

  if (!account) {
    console.log('No cash wallet found');
    return;
  }

  console.log('Testing deposit into', account.id, 'with balance', account.derivedBalance);

  try {
    const movement = await MovementService.processMovement({
      type: 'CASH_DEPOSIT',
      sourceProvider: 'MANUAL',
      amount: 1000,
      category: 'Allowance',
      businessReason: 'Allowance',
      description: 'Test',
      destinationAccountId: account.id,
    });
    console.log('Success:', movement);
  } catch (e: any) {
    console.error('Error:', e.message);
    console.error(e);
  }
}

main().finally(() => prisma.$disconnect());
