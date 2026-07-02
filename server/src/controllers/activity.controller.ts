import { Request, Response, NextFunction } from 'express';
import { activityService } from '../services/activity.service';

export class ActivityController {
  async getParentActivities(req: Request, res: Response, next: NextFunction) {
    try {
      const parentId = req.user!.userId;
      const childId = req.query.childId as string | undefined;
      const limit = parseInt(req.query.limit as string) || 50;

      const activities = await activityService.getActivities(parentId, childId, limit);
      res.json({ success: true, data: activities });
    } catch (error) {
      next(error);
    }
  }
}

export const activityController = new ActivityController();
