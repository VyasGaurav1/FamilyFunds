import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { name, email, password } = req.body;
      const parent = await authService.registerParent(name, email, password);
      res.status(201).json({
        success: true,
        message: 'Account created successfully',
        data: parent,
      });
    } catch (error) {
      next(error);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { identifier, password, role } = req.body;
      const result = await authService.login(identifier, password, role);
      res.json({
        success: true,
        message: 'Login successful',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) {
        return res.status(400).json({ success: false, message: 'Refresh token required' });
      }
      const result = await authService.refresh(refreshToken);
      res.json({
        success: true,
        message: 'Token refreshed',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const { userId, role } = req.user!;
      const profile = await authService.getProfile(userId, role);
      res.json({
        success: true,
        data: profile,
      });
    } catch (error) {
      next(error);
    }
  }

  async logout(_req: Request, res: Response) {
    // JWT is stateless — logout is handled client-side by discarding the token
    res.json({
      success: true,
      message: 'Logged out successfully',
    });
  }

  async registerPushToken(req: Request, res: Response, next: NextFunction) {
    try {
      const { userId, role } = req.user!;
      const { token } = req.body;
      
      const { pushNotificationService } = await import('../services/push.service');
      await pushNotificationService.registerToken(userId, role, token);

      res.json({
        success: true,
        message: 'Push token registered',
      });
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();
