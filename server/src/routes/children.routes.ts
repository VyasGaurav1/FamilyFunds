import { Router } from 'express';
import { childrenController } from '../controllers/children.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createChildSchema } from '../validators/children.validator';

const router = Router();

// All children routes require parent authentication
router.use(authenticate, requireRole('parent'));

router.get('/', (req, res, next) => childrenController.getAll(req, res, next));
router.post('/', validate(createChildSchema), (req, res, next) => childrenController.create(req, res, next));
router.get('/check-username/:username', (req, res, next) => childrenController.checkUsername(req, res, next));
router.get('/:id', (req, res, next) => childrenController.getOne(req, res, next));
router.patch('/:id', (req, res, next) => childrenController.update(req, res, next));

export default router;
