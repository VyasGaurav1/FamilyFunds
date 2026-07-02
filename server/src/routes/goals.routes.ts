import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { prisma } from '../utils/db';
import { Prisma } from '@prisma/client';
import { MovementService } from '../services/movement.service';

const router = Router();
router.use(authenticate);

// 1. Get all goals for the logged-in child
router.get('/', async (req, res) => {
  try {
    const childId = req.user!.userId;
    const goals = await prisma.goal.findMany({
      where: { childId },
      orderBy: { createdAt: 'desc' }
    });
    res.json(goals);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// 1.5 Get goals for a specific child (for parents)
router.get('/child/:childId', async (req, res) => {
  try {
    const { childId } = req.params;
    const parentId = req.user!.userId;
    // ensure child belongs to parent
    const child = await prisma.child.findFirst({ where: { id: childId, parentId } });
    if (!child) throw new Error('Child not found or unauthorized');
    
    const goals = await prisma.goal.findMany({
      where: { childId },
      orderBy: { createdAt: 'desc' }
    });
    res.json(goals);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// 2. Create a new goal
router.post('/', async (req, res) => {
  try {
    const childId = req.user!.userId;
    const { name, targetAmount, deadline } = req.body;

    if (!name || !targetAmount) {
      throw new Error('Name and target amount are required.');
    }

    const goal = await prisma.goal.create({
      data: {
        childId,
        name,
        targetAmount: new Prisma.Decimal(targetAmount),
        deadline: deadline ? new Date(deadline) : null,
      }
    });

    res.status(201).json(goal);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// 3. Update goal
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, targetAmount, deadline } = req.body;
    
    // Ensure ownership
    const existing = await prisma.goal.findFirst({ where: { id, childId: req.user!.userId }});
    if (!existing) throw new Error('Goal not found');

    const goal = await prisma.goal.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(targetAmount && { targetAmount: new Prisma.Decimal(targetAmount) }),
        ...(deadline !== undefined && { deadline: deadline ? new Date(deadline) : null }),
      }
    });

    res.json(goal);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// 4. Fund a goal
router.post('/:id/fund', async (req, res) => {
  try {
    const { id } = req.params;
    const { amount } = req.body;
    const childId = req.user!.userId;

    if (!amount || amount <= 0) throw new Error('Invalid amount');

    // 1. Find the goal
    const goal = await prisma.goal.findFirst({ where: { id, childId }});
    if (!goal) throw new Error('Goal not found');
    if (goal.isCompleted) throw new Error('Goal is already completed');

    // 2. Find child's MAIN_BALANCE to deduct from
    const mainBalance = await prisma.account.findFirst({
      where: { ownerId: childId, type: 'MAIN_BALANCE' }
    });
    if (!mainBalance) throw new Error('Digital Wallet not found');

    // 3. Process movement (deduct from MAIN_BALANCE, no destination account)
    await MovementService.processMovement({
      type: 'GOAL_FUNDING',
      sourceProvider: 'MANUAL',
      businessReason: `Fund Goal: ${goal.name}`,
      amount: Number(amount),
      category: 'Savings',
      description: `Saved for ${goal.name}`,
      sourceAccountId: mainBalance.id,
      destinationAccountId: undefined,
    });

    // 4. Update the goal's current amount
    const newCurrentAmount = Number(goal.currentAmount) + Number(amount);
    const isCompleted = newCurrentAmount >= Number(goal.targetAmount);

    const updatedGoal = await prisma.goal.update({
      where: { id },
      data: {
        currentAmount: new Prisma.Decimal(newCurrentAmount),
        isCompleted
      }
    });

    // If completed, maybe log an activity
    if (isCompleted) {
      const child = await prisma.child.findUnique({ where: { id: childId }});
      if (child) {
        await prisma.activity.create({
          data: {
            parentId: child.parentId,
            childId,
            type: 'GOAL_MET',
            title: `${child.name} reached their goal: ${goal.name}!`,
          }
        });
      }
    }

    res.json(updatedGoal);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export { router as goalsRouter };
