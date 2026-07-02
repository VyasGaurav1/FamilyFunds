import { Router } from 'express';
import { WorkflowService } from '../services/workflow.service';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const workflows = await WorkflowService.getWorkflowsByUserId(req.user!.userId);
    res.json(workflows);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const workflow = await WorkflowService.createWorkflow({
      ...req.body,
      ownerId: req.user!.userId
    });
    res.status(201).json(workflow);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.patch('/:id/complete', async (req, res) => {
  try {
    const { status } = req.body;
    const workflow = await WorkflowService.completeWorkflow(req.params.id, status);
    res.json(workflow);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/:id/comments', async (req, res) => {
  try {
    const { content } = req.body;
    const comment = await WorkflowService.addComment(req.params.id, req.user!.userId, content);
    res.status(201).json(comment);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export { router as workflowsRouter };
