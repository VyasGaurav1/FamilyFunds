import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

import authRoutes from './routes/auth.routes';
import childrenRoutes from './routes/children.routes';
import transactionsRoutes from './routes/transactions.routes';
import activityRoutes from './routes/activity.routes';
import notificationRoutes from './routes/notification.routes';
import analyticsRoutes from './routes/analytics.routes';
import usersRoutes from './routes/users.routes';
import automationRoutes from './routes/automation.routes';
import inboxRoutes from './routes/inbox.routes';
import reportsRoutes from './routes/reports.routes';
import searchRoutes from './routes/search.routes';
import observabilityRoutes from './routes/observability.routes';
import sourcesRoutes from './routes/sources.routes';
import { movementsRouter } from './routes/movements.routes';
import { accountsRouter } from './routes/accounts.routes';
import { verificationsRouter } from './routes/verifications.routes';
import { goalsRouter } from './routes/goals.routes';
import { workflowsRouter } from './routes/workflows.routes';
import { opsRouter } from './routes/ops.routes';
import { errorHandler } from './middleware/error.middleware';
import { authenticate, requireRole } from './middleware/auth.middleware';
import { childrenService } from './services/children.service';
import { prisma } from './utils/db';

import { registerModules } from './modules';
import { eventBus } from './events/eventBus';

const app = express();
const server = createServer(app);
const PORT = process.env.PORT || 3000;

// Middleware
// Custom aggressive CORS middleware for local testing
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, ngrok-skip-browser-warning');
  
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  next();
});
app.use(express.json());

// Initialize all modules
registerModules(eventBus, { app, server });



// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/children', childrenRoutes);
app.use('/api/goals', goalsRouter);
app.use('/api/transactions', transactionsRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/automation', automationRoutes);
app.use('/api/inbox', inboxRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/observability', observabilityRoutes);
app.use('/api/sources', sourcesRoutes);

// Phase 7 Routes
app.use('/api/movements', movementsRouter);
app.use('/api/accounts', accountsRouter);
app.use('/api/verifications', verificationsRouter);
app.use('/api/workflows', workflowsRouter);
app.use('/api/ops', opsRouter);

// Dashboard route for parent
app.get('/api/dashboard/parent', authenticate, requireRole('parent'), async (req, res, next) => {
  try {
    const children = await childrenService.getChildren(req.user!.userId);
    const totalBalance = children.reduce((sum, c) => sum + c.currentBalance, 0);
    const totalMonthlySpending = children.reduce((sum, c) => sum + c.monthlySpending, 0);

    const childIds = children.map(c => c.id);
    const recentActivity = await prisma.transaction.findMany({
      where: { childId: { in: childIds } },
      orderBy: { createdAt: 'desc' },
      take: 15,
      include: {
        child: {
          select: { name: true, username: true }
        }
      }
    });

    const insights = await prisma.insight.findMany({
      where: { parentId: req.user!.userId },
      orderBy: { createdAt: 'desc' },
      take: 5
    });

    res.json({
      success: true,
      data: {
        totalBalance,
        totalMonthlySpending,
        activeAccounts: children.length,
        children,
        recentActivity: recentActivity.map(tx => ({ ...tx, amount: Number(tx.amount) })),
        insights,
      },
    });
  } catch (error) {
    next(error);
  }
});

// Dashboard route for child
app.get('/api/dashboard/child', authenticate, requireRole('child'), async (req, res, next) => {
  try {
    const childId = req.user!.userId;
    const child = await prisma.child.findUnique({
      where: { id: childId },
      select: { id: true, name: true, username: true, openingBalance: true, monthlyBudget: true, createdAt: true },
    });

    if (!child) {
      return res.status(404).json({ success: false, message: 'Child not found' });
    }

    const stats = await childrenService.getChildStats(childId);

    const childAccounts = await prisma.account.findMany({ where: { ownerId: childId } });
    const childAccountIds = childAccounts.map(a => a.id);

    const recentEntries = await prisma.ledgerEntry.findMany({
      where: { accountId: { in: childAccountIds }, status: 'COMPLETED' },
      orderBy: { timestamp: 'desc' },
      take: 10,
      include: { movement: true },
    });

    const recentTransactions = recentEntries.map(e => ({
       id: e.movement.id,
       type: e.type, // CREDIT or DEBIT
       amount: Number(e.amount),
       category: e.movement.category || 'Transfer',
       description: e.movement.description,
       note: e.movement.businessReason,
       createdAt: e.timestamp,
    }));

    const activeGoals = await prisma.goal.findMany({
      where: { childId, isCompleted: false },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: {
        ...child,
        ...stats,
        recentTransactions,
        activeGoals
      },
    });
  } catch (error) {
    next(error);
  }
});

// Global error handler (must be last)
app.use(errorHandler);

server.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`🚀 Network (Phone): http://192.168.1.4:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
});

export default app;
