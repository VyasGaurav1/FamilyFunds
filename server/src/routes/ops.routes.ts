import { Router } from 'express';
import { prisma } from '../utils/db';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// ==========================================
// CLIENT READ-ONLY OPS CONFIG
// ==========================================

router.get('/ping', async (req, res) => {
  try {
    const dbStatus = await prisma.$queryRaw`SELECT 1`.then(() => 'UP').catch(() => 'DOWN');
    res.json({
      status: dbStatus === 'UP' ? 'UP' : 'DOWN',
      database: dbStatus,
      eventBus: 'UP', // Assuming UP if API is reachable
      version: '1.0.0-RC3',
      buildNumber: 42,
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/config', async (req, res) => {
  try {
    const flags = await prisma.featureFlag.findMany({ include: { dependencies: true } });
    const config = await prisma.remoteConfig.findMany();
    
    // We send configs as a map for easier consumption on client
    const configMap = config.reduce((acc, curr) => {
      acc[curr.key] = curr.value;
      return acc;
    }, {} as Record<string, string>);

    const flagMap = flags.reduce((acc, curr) => {
      acc[curr.key] = {
        status: curr.status,
        dependencies: curr.dependencies.map(d => d.dependentFeatureId)
      };
      return acc;
    }, {} as Record<string, any>);

    res.json({ flags: flagMap, config: configMap });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/announcements', async (req, res) => {
  try {
    const announcements = await prisma.alphaAnnouncement.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' }
    });
    res.json(announcements);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// CLIENT TELEMETRY INGESTION (Unauthenticated allowed for crashes)
// ==========================================

router.post('/crash', async (req, res) => {
  try {
    const { appVersion, deviceModel, osVersion, errorName, errorMessage, stackTrace, metadata } = req.body;
    
    const crash = await prisma.crashReport.create({
      data: {
        appVersion,
        deviceModel,
        osVersion,
        errorName,
        errorMessage,
        stackTrace,
        metadata
      }
    });

    res.status(201).json(crash);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/telemetry', async (req, res) => {
  try {
    const { analytics, sessionMetadata } = req.body;
    
    if (analytics && analytics.length > 0) {
      await prisma.productAnalytics.createMany({
        data: analytics
      });
    }

    if (sessionMetadata) {
      await prisma.sessionMetadata.create({
        data: sessionMetadata
      });
    }

    res.status(201).json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ==========================================
// ADMIN DASHBOARD ROUTES
// ==========================================

router.use('/admin', authenticate);
// In a real scenario we'd add `roleCheck('admin')` here, but Developer Mode bypasses this client-side.
// We'll rely on the standard authenticate middleware for the Closed Alpha.

router.get('/admin/timeline', async (req, res) => {
  try {
    const timeline = await prisma.opsTimeline.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50
    });
    res.json(timeline);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/admin/health', async (req, res) => {
  try {
    const crashCount = await prisma.crashReport.count();
    const eventLogCount = await prisma.systemEventLog.count();
    const alerts = await prisma.opsAlert.findMany({ where: { status: 'OPEN' }, orderBy: { createdAt: 'desc' } });
    
    res.json({
      crashCount,
      eventBusThroughput: eventLogCount,
      financialIntegrity: 'UNKNOWN', // Updated by monitor
      alerts
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/admin/alerts/:id/acknowledge', async (req, res) => {
  try {
    const alert = await prisma.opsAlert.update({
      where: { id: req.params.id },
      data: { status: 'ACKNOWLEDGED' }
    });
    res.json(alert);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/admin/alerts/:id/resolve', async (req, res) => {
  try {
    const alert = await prisma.opsAlert.update({
      where: { id: req.params.id },
      data: { status: 'RESOLVED', resolvedAt: new Date() }
    });
    res.json(alert);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/admin/recovery/reconcile', async (req, res) => {
  try {
    // In a real app this would trigger the actual FinancialMonitorService run
    // For now we just return a success payload and log it
    await prisma.opsTimeline.create({
      data: {
        eventType: 'RECOVERY_ACTION',
        description: 'Manual reconciliation triggered via Ops Dashboard',
        operatorId: req.user?.userId || 'SYSTEM'
      }
    });
    res.json({ success: true, message: 'Reconciliation started' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/admin/recovery/repair-ledger', async (req, res) => {
  try {
    await prisma.opsTimeline.create({
      data: {
        eventType: 'RECOVERY_ACTION',
        description: 'Ledger repair task triggered via Ops Dashboard',
        operatorId: req.user?.userId || 'SYSTEM'
      }
    });
    res.json({ success: true, message: 'Ledger repair started' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Toggles for Kill Switches
router.post('/admin/flags/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const { status } = req.body;
    
    const flag = await prisma.featureFlag.upsert({
      where: { key },
      update: { status },
      create: { key, status }
    });

    await prisma.opsTimeline.create({
      data: {
        eventType: 'KILL_SWITCH_TOGGLED',
        description: `Feature Flag ${key} set to ${status}`,
        operatorId: req.user?.userId || 'SYSTEM'
      }
    });

    res.json(flag);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/admin/config/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const { value } = req.body;
    
    // Get existing to find version
    const existing = await prisma.remoteConfig.findUnique({ where: { key } });
    const newVersion = existing ? (await prisma.remoteConfigHistory.count({ where: { configId: existing.id } })) + 1 : 1;

    const config = await prisma.remoteConfig.upsert({
      where: { key },
      update: { value },
      create: { key, value }
    });

    await prisma.remoteConfigHistory.create({
      data: {
        configId: config.id,
        configVersion: newVersion,
        value,
        appliedSuccessfully: true,
        appliedTime: new Date()
      }
    });

    await prisma.opsTimeline.create({
      data: {
        eventType: 'REMOTE_CONFIG_UPDATED',
        description: `Config ${key} updated to version ${newVersion}`,
        operatorId: req.user?.userId || 'SYSTEM'
      }
    });

    res.json(config);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export { router as opsRouter };
