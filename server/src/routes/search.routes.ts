import { Router } from 'express';
import { prisma } from '../utils/db';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();

// GET /api/search?q= - Global cross-table search
router.get('/', authenticate, async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || typeof q !== 'string' || q.trim().length < 2) {
      return res.json({ success: true, data: [] });
    }

    const query = q.trim();
    const userId = req.user!.userId;
    const role = req.user!.role;
    const results: any[] = [];

    if (role === 'parent') {
      // Search children
      const children = await prisma.child.findMany({
        where: {
          parent: { id: userId },
          OR: [
            { name: { contains: query } },
          ]
        },
        take: 5,
        select: { id: true, name: true, openingBalance: true }
      });
      children.forEach(c => results.push({
        id: `child-${c.id}`,
        title: c.name,
        subtitle: `Child • Balance: ₹${c.openingBalance}`,
        type: 'child',
        url: `/parent/children/${c.id}`
      }));

      // Search transactions (by description / merchant)
      const transactions = await prisma.transaction.findMany({
        where: {
          child: { parent: { id: userId } },
          OR: [
            { description: { contains: query } },
            { category: { contains: query } }
          ]
        },
        take: 8,
        orderBy: { createdAt: 'desc' },
        include: { child: true }
      });
      transactions.forEach(t => results.push({
        id: `txn-${t.id}`,
        title: t.description,
        subtitle: `${t.type === 'DEBIT' ? '-' : '+'}₹${Math.abs(Number(t.amount))} • ${t.child.name}`,
        type: 'transaction',
        url: `/parent/children/${t.childId}`
      }));
    } else {
      // Child: search own transactions
      const child = await prisma.child.findFirst({ where: { id: userId } });
      if (child) {
        const transactions = await prisma.transaction.findMany({
          where: {
            childId: child.id,
            OR: [
              { description: { contains: query } },
              { category: { contains: query } }
            ]
          },
          take: 8,
          orderBy: { createdAt: 'desc' }
        });
        transactions.forEach(t => results.push({
          id: `txn-${t.id}`,
          title: t.description,
          subtitle: `${t.type === 'DEBIT' ? '-' : '+'}₹${Math.abs(Number(t.amount))}`,
          type: 'transaction',
          url: `/child/home`
        }));
      }
    }

    res.json({ success: true, data: results });
  } catch (error) {
    console.error('[Search API Error]', error);
    res.status(500).json({ success: false, message: 'Search failed' });
  }
});

export default router;
