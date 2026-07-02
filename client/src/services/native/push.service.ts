import { PushNotifications, type Token, type ActionPerformed } from '@capacitor/push-notifications';
import { isNativePlatform } from './platform.service';

export const registerPushNotifications = async () => {
  if (!isNativePlatform()) return;

  try {
    let permStatus = await PushNotifications.checkPermissions();

    if (permStatus.receive === 'prompt') {
      permStatus = await PushNotifications.requestPermissions();
    }

    if (permStatus.receive !== 'granted') {
      console.warn('User denied push notification permissions');
      return;
    }

    await PushNotifications.register();

    PushNotifications.addListener('registration', async (token: Token) => {
      console.log('Push registration success, token:', token.value);
      try {
        const { default: api } = await import('@/lib/api');
        await api.post('/auth/push-token', { token: token.value });
      } catch (err) {
        console.error('Failed to send push token to backend', err);
      }
    });

    PushNotifications.addListener('registrationError', (error: any) => {
      console.error('Error on push registration:', error);
    });

    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      console.log('Push received:', notification);
    });

    PushNotifications.addListener('pushNotificationActionPerformed', (notification: ActionPerformed) => {
      console.log('Push action performed:', notification);
    });
  } catch (error) {
    console.error('Failed to setup push notifications:', error);
  }
};

export const unregisterPushNotifications = async () => {
  if (!isNativePlatform()) return;
  await PushNotifications.removeAllListeners();
};
