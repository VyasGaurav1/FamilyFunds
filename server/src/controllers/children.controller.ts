import { Request, Response, NextFunction } from 'express';
import { childrenService } from '../services/children.service';

export class ChildrenController {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const parentId = req.user!.userId;
      const child = await childrenService.createChild(parentId, req.body);
      res.status(201).json({
        success: true,
        message: 'Child account created successfully',
        data: child,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const parentId = req.user!.userId;
      const children = await childrenService.getChildren(parentId);
      res.json({
        success: true,
        data: children,
      });
    } catch (error) {
      next(error);
    }
  }

  async getOne(req: Request, res: Response, next: NextFunction) {
    try {
      const parentId = req.user!.userId;
      const childId = req.params.id as string;
      const child = await childrenService.getChild(childId, parentId);
      res.json({
        success: true,
        data: child,
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const parentId = req.user!.userId;
      const childId = req.params.id as string;
      const child = await childrenService.updateChild(childId, parentId, req.body);
      res.json({
        success: true,
        data: child,
      });
    } catch (error) {
      next(error);
    }
  }

  async checkUsername(req: Request, res: Response, next: NextFunction) {
    try {
      const username = req.params.username as string;
      const available = await childrenService.checkUsernameAvailable(username);
      res.json({
        success: true,
        data: { available },
      });
    } catch (error) {
      next(error);
    }
  }
}

export const childrenController = new ChildrenController();
