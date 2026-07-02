import { Router } from 'express';
import { prisma } from '../utils/db';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// Get preferences
router.get('/preferences', authenticate, async (req, res) => {
  try {
    const userId = req.user!.userId;
    let prefs = await prisma.userPreference.findUnique({
      where: { userId }
    });

    if (!prefs) {
      prefs = await prisma.userPreference.create({
        data: {
          userId,
          uiPreferences: { theme: 'dark', language: 'en', currency: 'INR' },
          notificationSettings: { push: true, email: false, sms: false, quietHours: false },
          accessibility: { reducedMotion: false, highContrast: false }
        }
      });
    }

    res.json({ success: true, data: prefs });
  } catch (error) {
    console.error('[User Preferences API Error]', error);
    res.status(500).json({ success: false, message: 'Failed to get preferences' });
  }
});

// Update preferences
router.put('/preferences', authenticate, async (req, res) => {
  try {
    const userId = req.user!.userId;
    const { uiPreferences, notificationSettings, accessibility } = req.body;

    const prefs = await prisma.userPreference.upsert({
      where: { userId },
      update: {
        ...(uiPreferences && { uiPreferences }),
        ...(notificationSettings && { notificationSettings }),
        ...(accessibility && { accessibility })
      },
      create: {
        userId,
        uiPreferences: uiPreferences || {},
        notificationSettings: notificationSettings || {},
        accessibility: accessibility || {}
      }
    });

    res.json({ success: true, data: prefs });
  } catch (error) {
    console.error('[User Preferences API Error]', error);
    res.status(500).json({ success: false, message: 'Failed to update preferences' });
  }
});

// Get all family members (Parent + Children)
router.get('/family-members', authenticate, async (req, res) => {
  try {
    const user = req.user!;
    const parentId = user.role === 'parent' ? user.userId : user.parentId;
    
    if (!parentId) {
      return res.status(400).json({ success: false, message: 'Invalid family structure' });
    }

    const parent = await prisma.parent.findUnique({
      where: { id: parentId },
      select: { id: true, name: true, email: true, createdAt: true }
    });

    const children = await prisma.child.findMany({
      where: { parentId },
      select: { id: true, name: true, username: true, createdAt: true }
    });

    res.json({
      success: true,
      data: {
        parent: parent ? { ...parent, role: 'parent' } : null,
        children: children.map(c => ({ ...c, role: 'child' }))
      }
    });
  } catch (error) {
    console.error('[Family Members API Error]', error);
    res.status(500).json({ success: false, message: 'Failed to fetch family members' });
  }
});

export default router;
