import { eventBus } from '../events/eventBus';
import { NotificationCreatedEvent } from '../events/types';
import { prisma } from '../utils/db';
import { initializeApp, cert } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import path from 'path';
import fs from 'fs';

// Initialize Firebase Admin SDK
let firebaseInitialized = false;
let messagingInstance: any = null;

try {
  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT || './config/firebase-service-account.json';
  const resolvedPath = path.resolve(process.cwd(), serviceAccountPath);

  if (fs.existsSync(resolvedPath)) {
    const serviceAccount = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));
    const app = initializeApp({
      credential: cert(serviceAccount),
    });
    messagingInstance = getMessaging(app);
    firebaseInitialized = true;
    console.log('[PushService] Firebase Admin SDK initialized successfully');
  } else {
    console.warn(`[PushService] Firebase service account file not found at ${resolvedPath}. Push notifications will run in mock mode.`);
  }
} catch (error: any) {
  console.error('[PushService] Failed to initialize Firebase Admin SDK:', error.message);
}

export class PushNotificationService {

  public async handleNotificationCreated(event: NotificationCreatedEvent) {
    try {
      const { parentId, payload } = event;
      
      const user = await prisma.parent.findUnique({ where: { id: parentId }, select: { pushToken: true } });
      
      if (user?.pushToken) {
        if (firebaseInitialized && messagingInstance) {
          const message = {
            notification: {
              title: payload.title,
              body: payload.message,
            },
            token: user.pushToken,
          };
          await messagingInstance.send(message);
          console.log(`[PushService] Real FCM Push Notification sent to token [${user.pushToken.substring(0, 8)}...]`);
        } else {
          console.log(`[PushService] FCM Push Sent (MOCK) to Token [${user.pushToken.substring(0, 8)}...]`);
          console.log(`[PushService] Title: ${payload.title} | Body: ${payload.message}`);
        }
      } else {
        console.log(`[PushService] No push token found for Parent ${parentId}. Skipping push.`);
      }
    } catch (error) {
      console.error('[PushService] Error handling NotificationCreated:', error);
    }
  }

  public async registerToken(userId: string, role: 'parent' | 'child', token: string) {
    if (role === 'parent') {
      await prisma.parent.update({ where: { id: userId }, data: { pushToken: token } });
    } else {
      await prisma.child.update({ where: { id: userId }, data: { pushToken: token } });
    }
    console.log(`[PushService] Registered push token for ${role} ${userId}`);
  }
}

export const pushNotificationService = new PushNotificationService();
