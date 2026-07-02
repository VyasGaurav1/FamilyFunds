import { Router } from 'express';
import { transactionsController } from '../controllers/transactions.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createTransactionSchema } from '../validators/transactions.validator';

import { rateLimit } from 'express-rate-limit';

const router = Router();

const transactionLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { error: 'Too many requests, please try again later.' }
});

// All transaction routes require authentication
router.use(authenticate);

// Only children can create transactions
router.post('/', requireRole('child'), transactionLimiter, validate(createTransactionSchema), (req, res, next) =>
  transactionsController.create(req, res, next)
);

// Both parent and child can view transactions (with authorization in service)
router.get('/:childId', (req, res, next) => transactionsController.getByChild(req, res, next));
router.get('/:childId/stats', (req, res, next) => transactionsController.getStats(req, res, next));

export default router;
