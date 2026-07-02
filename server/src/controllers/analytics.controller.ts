import { Request, Response, NextFunction } from 'express';
import { analyticsService } from '../services/analytics.service';
import { reportsService } from '../services/reports.service';

export class AnalyticsController {
  async getFamilyAnalytics(req: Request, res: Response, next: NextFunction) {
    try {
      const parentId = req.user!.userId;
      const analytics = await analyticsService.getFamilyAnalytics(parentId);
      
      res.json({
        status: 'success',
        data: analytics
      });
    } catch (error) {
      next(error);
    }
  }

  async getMonthlyReport(req: Request, res: Response, next: NextFunction) {
    try {
      const parentId = req.user!.userId;
      const { year, month } = req.query;
      
      const targetYear = year ? parseInt(year as string) : new Date().getFullYear();
      const targetMonth = month ? parseInt(month as string) : new Date().getMonth() + 1;

      const report = await reportsService.getMonthlyReport(parentId, targetYear, targetMonth);
      
      res.json({
        status: 'success',
        data: report
      });
    } catch (error) {
      next(error);
    }
  }
}

export const analyticsController = new AnalyticsController();
