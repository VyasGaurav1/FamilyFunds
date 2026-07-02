import { Router } from 'express';
import { prisma } from '../utils/db';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { eventBus } from '../events/eventBus';

const router = Router();

// Get config
router.get('/config', authenticate, requireRole('parent'), async (req, res) => {
  try {
    const parentId = req.user!.userId;
    let config = await prisma.automationConfig.findUnique({
      where: { parentId }
    });

    if (!config) {
      config = await prisma.automationConfig.create({
        data: {
          parentId,
          autoImportEnabled: true,
          confidenceThresholds: { category: 0.85, duplicate: 0.90, merchant: 0.80 },
          budgetRules: { autoAdjust: false, strictLimits: false }
        }
      });
    }

    res.json({ success: true, data: config });
  } catch (error) {
    console.error('[Automation Config API Error]', error);
    res.status(500).json({ success: false, message: 'Failed to get automation config' });
  }
});

// Update config
router.put('/config', authenticate, requireRole('parent'), async (req, res) => {
  try {
    const parentId = req.user!.userId;
    const { autoImportEnabled, confidenceThresholds, budgetRules } = req.body;

    const config = await prisma.automationConfig.upsert({
      where: { parentId },
      update: {
        ...(autoImportEnabled !== undefined && { autoImportEnabled }),
        ...(confidenceThresholds && { confidenceThresholds }),
        ...(budgetRules && { budgetRules })
      },
      create: {
        parentId,
        autoImportEnabled: autoImportEnabled ?? true,
        confidenceThresholds: confidenceThresholds || { category: 0.85, duplicate: 0.90, merchant: 0.80 },
        budgetRules: budgetRules || { autoAdjust: false, strictLimits: false }
      }
    });

    // Notify the engine about the updated config so rules are reloaded
    // eventBus.publish({ eventType: 'AutomationConfigUpdated', payload: config, triggerSource: 'USER_API' });

    res.json({ success: true, data: config });
  } catch (error) {
    console.error('[Automation Config API Error]', error);
    res.status(500).json({ success: false, message: 'Failed to update automation config' });
  }
});

export default router;
