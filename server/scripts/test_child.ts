import { PrismaClient } from '@prisma/client';
import { generateToken } from '../src/utils/jwt';

const prisma = new PrismaClient();

async function test() {
  const child = await prisma.child.findFirst();
  if (!child) {
    console.log('No child found in DB');
    process.exit(0);
  }

  const token = generateToken({ userId: child.id, role: 'child' });

  console.log(`\nTesting /api/dashboard/child...`);
  const res = await fetch(`http://localhost:3000/api/dashboard/child`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  console.log(`Status: ${res.status}`);
  const text = await res.text();
  if (res.status !== 200) {
    console.log(`Error Body: ${text}`);
  } else {
    console.log(`Body OK`);
  }

  process.exit(0);
}

test();
