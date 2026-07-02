import { Router } from 'express';
import { prisma } from '../utils/db';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import crypto from 'crypto';

const router = Router();

// Get history
router.get('/', authenticate, requireRole('parent'), async (req, res) => {
  try {
    const familyId = req.user!.userId;
    const reports = await prisma.report.findMany({
      where: { familyId },
      orderBy: { createdAt: 'desc' }
    });
    res.json({ success: true, data: reports });
  } catch (error) {
    console.error('[Reports API Error]', error);
    res.status(500).json({ success: false, message: 'Failed to fetch reports' });
  }
});

// Generate report
router.post('/generate', authenticate, requireRole('parent'), async (req, res) => {
  try {
    const familyId = req.user!.userId;
    const { type, format } = req.body; // type: WEEKLY, MONTHLY, TAX

    // Create a pending report record
    const report = await prisma.report.create({
      data: {
        familyId,
        type,
        format,
        status: 'PENDING'
      }
    });

    // Simulate background worker taking time to generate the report
    setTimeout(async () => {
      try {
        const dummyPath = `/downloads/report-${crypto.randomBytes(4).toString('hex')}.${format.toLowerCase()}`;
        await prisma.report.update({
          where: { id: report.id },
          data: {
            status: 'GENERATED',
            path: dummyPath,
            generatedAt: new Date()
          }
        });
      } catch (e) {
        console.error('Failed to complete background report generation', e);
      }
    }, 3000); // 3 seconds generation time

    res.json({ success: true, data: report });
  } catch (error) {
    console.error('[Reports API Error]', error);
    res.status(500).json({ success: false, message: 'Failed to request report generation' });
  }
});

export default router;
