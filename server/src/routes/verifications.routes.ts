import { Router } from 'express';
import { VerificationService } from '../services/verification.service';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const verifications = await VerificationService.getVerificationsByUserId(req.user!.userId);
    res.json(verifications);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const request = await VerificationService.createVerificationRequest({
      ...req.body,
      initiatorId: req.user!.userId
    });
    res.status(201).json(request);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.patch('/:id/resolve', async (req, res) => {
  try {
    const { status, responsePayload } = req.body;
    const request = await VerificationService.resolveVerification(req.params.id, status, responsePayload);
    res.json(request);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export { router as verificationsRouter };
