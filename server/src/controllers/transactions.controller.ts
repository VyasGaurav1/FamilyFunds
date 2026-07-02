import { Request, Response, NextFunction } from 'express';
import { transactionsService } from '../services/transactions.service';

export class TransactionsController {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const force = req.query.force === 'true';
      const transaction = await transactionsService.createTransaction({
        ...req.body,
        createdBy: userId,
      }, force);
      res.status(201).json({
        success: true,
        message: 'Transaction recorded successfully',
        data: transaction,
      });
    } catch (error: any) {
      if (error.message?.startsWith('DUPLICATE_DETECTED:')) {
        const potentialId = error.message.split(':')[1];
        res.status(409).json({
          success: false,
          message: 'Potential duplicate transaction detected',
          data: { suspectedDuplicateId: potentialId }
        });
      } else {
        next(error);
      }
    }
  }

  async getByChild(req: Request, res: Response, next: NextFunction) {
    try {
      const { userId, role } = req.user!;
      const childId = req.params.childId as string;
      const filters = {
        search: req.query.search as string | undefined,
        category: req.query.category as string | undefined,
        type: req.query.type as 'CREDIT' | 'DEBIT' | undefined,
        startDate: req.query.startDate as string | undefined,
        endDate: req.query.endDate as string | undefined,
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20,
      };

      const result = await transactionsService.getTransactions(childId, userId, role, filters);
      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getStats(req: Request, res: Response, next: NextFunction) {
    try {
      const { userId, role } = req.user!;
      const childId = req.params.childId as string;
      const stats = await transactionsService.getTransactionStats(childId, userId, role);
      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const transactionsController = new TransactionsController();
