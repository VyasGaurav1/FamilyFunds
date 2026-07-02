import { Request, Response } from 'express';
import { SourceManager } from './SourceManager';
import { prisma } from '../../utils/db';

// Import all providers
import { SMSProvider } from '../sms';
import { OCRProvider } from '../ocr';
import { VoiceProvider } from '../voice';
import { EmailProvider } from '../email';
import { BankSyncProvider } from '../banksync';
import { ManualProvider } from '../manual';

let sourceManagerInstance: SourceManager;

export function register(eventBus: any) {
  sourceManagerInstance = new SourceManager(eventBus);

  // Register providers
  sourceManagerInstance.registerProvider(new SMSProvider(eventBus));
  sourceManagerInstance.registerProvider(new OCRProvider(eventBus));
  sourceManagerInstance.registerProvider(new VoiceProvider(eventBus));
  sourceManagerInstance.registerProvider(new EmailProvider(eventBus));
  sourceManagerInstance.registerProvider(new BankSyncProvider(eventBus));
  sourceManagerInstance.registerProvider(new ManualProvider(eventBus));

  console.log('[Module] FSAL (Financial Source Abstraction Layer) registered');
}

export function initRoutes(app: any, eventBus: any) {
  // Get all sources and their health
  app.get('/api/fsal/sources', async (req: Request, res: Response) => {
    try {
      const sources = await prisma.financialSource.findMany({
        orderBy: { priority: 'asc' }
      });
      res.json({ success: true, data: sources });
    } catch (error) {
      console.error('[FSAL API]', error);
      res.status(500).json({ success: false, error: 'Failed to fetch sources' });
    }
  });

  // Get pending imports for the Import Center
  app.get('/api/fsal/imports', async (req: Request, res: Response) => {
    try {
      const pending = await prisma.pendingImport.findMany({
        where: { status: 'PENDING' },
        orderBy: { createdAt: 'desc' }
      });
      res.json({ success: true, data: pending });
    } catch (error) {
      console.error('[FSAL API]', error);
      res.status(500).json({ success: false, error: 'Failed to fetch pending imports' });
    }
  });
}
