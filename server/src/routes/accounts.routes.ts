import { Router } from 'express';
import { AccountService } from '../services/account.service';
import { MovementService } from '../services/movement.service';
import { authenticate } from '../middleware/auth.middleware';
import { prisma } from '../utils/db';

const router = Router();

// Protect all account routes
router.use(authenticate);

router.post('/', async (req, res) => {
  try {
    const account = await AccountService.createAccount(req.body);
    res.status(201).json(account);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/family', async (req, res) => {
  try {
    const parentId = req.user!.role === 'parent' ? req.user!.userId : (await prisma.child.findUnique({ where: { id: req.user!.userId } }))?.parentId;
    if (!parentId) throw new Error('Parent not found');
    
    const children = await prisma.child.findMany({ where: { parentId } });
    const familyIds = [parentId, ...children.map(c => c.id)];

    // Auto-create default accounts for all family members
    for (const id of familyIds) {
      await AccountService.getAccountsByOwner(id);
    }

    // Get all family accounts
    const accounts = await prisma.account.findMany({
      where: { ownerId: { in: familyIds } }
    });

    const accountsWithBalance = await Promise.all(
      accounts.map(async (acc) => {
        const balance = await MovementService.calculateBalance(acc.id);
        return { ...acc, derivedBalance: balance };
      })
    );

    res.json(accountsWithBalance);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/owner/:ownerId', async (req, res) => {
  try {
    const accounts = await AccountService.getAccountsByOwner(req.params.ownerId);
    
    // Attach derived balance
    const accountsWithBalance = await Promise.all(
      accounts.map(async (acc) => {
        const balance = await MovementService.calculateBalance(acc.id);
        return { ...acc, derivedBalance: balance };
      })
    );

    res.json(accountsWithBalance);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const account = await prisma.account.findUnique({
      where: { id: req.params.id }
    });
    if (!account) throw new Error('Account not found');
    
    const balance = await MovementService.calculateBalance(account.id);
    res.json({ success: true, data: { ...account, derivedBalance: balance } });
  } catch (error: any) {
    res.status(404).json({ success: false, message: error.message });
  }
});

router.get('/:id/ledger', async (req, res) => {
  try {
    const entries = await prisma.ledgerEntry.findMany({
      where: { accountId: req.params.id },
      include: {
        movement: true
      },
      orderBy: { timestamp: 'desc' }
    });
    res.json({ success: true, data: entries });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

export { router as accountsRouter };
