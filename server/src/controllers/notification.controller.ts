import { Request, Response, NextFunction } from 'express';
import { notificationService } from '../services/notification.service';

export class NotificationController {
  async getNotifications(req: Request, res: Response, next: NextFunction) {
    try {
      const { userId, role } = req.user!;
      const unreadOnly = req.query.unread === 'true';

      const notifications = await notificationService.getNotifications(userId, role, unreadOnly);
      
      const unreadCount = notifications.filter(n => !n.isRead).length;

      res.json({ 
        success: true, 
        data: {
          notifications,
          unreadCount
        }
      });
    } catch (error) {
      next(error);
    }
  }

  async markAsRead(req: Request, res: Response, next: NextFunction) {
    try {
      const { userId, role } = req.user!;
      const id = req.params.id as string;

      const notification = await notificationService.markAsRead(id, userId, role);
      res.json({ success: true, data: notification });
    } catch (error) {
      next(error);
    }
  }

  async markAllAsRead(req: Request, res: Response, next: NextFunction) {
    try {
      const { userId, role } = req.user!;

      const result = await notificationService.markAllAsRead(userId, role);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }
}

export const notificationController = new NotificationController();
