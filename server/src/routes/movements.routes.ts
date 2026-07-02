import { Router } from 'express';
import { MovementService } from '../services/movement.service';
import { authenticate } from '../middleware/auth.middleware';

import { rateLimit } from 'express-rate-limit';

const router = Router();

// Rate limiter: Max 5 requests per minute per IP for mutations
const mutationLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { error: 'Too many requests, please try again later.' }
});

// Protect all movement routes
router.use(authenticate);

router.post('/', mutationLimiter, async (req, res) => {
  try {
    const movement = await MovementService.processMovement(req.body);
    res.status(201).json(movement);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/ledger/:accountId', async (req, res) => {
  try {
    const ledger = await MovementService.getLedgerByAccount(req.params.accountId);
    res.json(ledger);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/family-ledger', async (req, res) => {
  try {
    const user = req.user!;
    const { startDate, endDate, type, page, limit } = req.query;
    
    const filters = {
      startDate: startDate as string,
      endDate: endDate as string,
      type: type as string,
      page: page ? parseInt(page as string, 10) : undefined,
      limit: limit ? parseInt(limit as string, 10) : undefined,
    };

    const ledger = await MovementService.getFamilyLedger(user.userId, user.role, filters);
    res.json(ledger);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export { router as movementsRouter };
