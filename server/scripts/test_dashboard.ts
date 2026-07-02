import { PrismaClient } from '@prisma/client';
import { generateToken } from '../src/utils/jwt';

const prisma = new PrismaClient();

async function test() {
  const parent = await prisma.parent.findFirst();
  if (!parent) {
    console.log('No parent found in DB');
    process.exit(0);
  }

  const token = generateToken({ userId: parent.id, role: 'parent' });

  const endpoints = [
    '/api/dashboard/parent',
    '/api/activities',
    '/api/notifications',
    '/api/analytics/family'
  ];

  for (const endpoint of endpoints) {
    console.log(`\nTesting ${endpoint}...`);
    const res = await fetch(`http://localhost:3000${endpoint}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(`Status: ${res.status}`);
    const text = await res.text();
    if (res.status !== 200) {
      console.log(`Error Body: ${text}`);
    } else {
      console.log(`Body OK`);
    }
  }

  process.exit(0);
}

test();
