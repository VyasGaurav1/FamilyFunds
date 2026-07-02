import { PushNotifications } from '@capacitor/push-notifications';
import { LocalNotifications } from '@capacitor/local-notifications';

export async function registerPush(): Promise<string | null> {
  const perm = await PushNotifications.requestPermissions();
  if (perm.receive !== 'granted') return null;

  await PushNotifications.register();

  return new Promise((resolve) => {
    PushNotifications.addListener('registration', (token) => {
      resolve(token.value);
    });
    PushNotifications.addListener('registrationError', () => {
      resolve(null);
    });
  });
}

export function onPushReceived(callback: (notification: any) => void) {
  PushNotifications.addListener('pushNotificationReceived', callback);
}

export async function sendLocalNotification(title: string, body: string, id = Date.now()) {
  await LocalNotifications.requestPermissions();
  await LocalNotifications.schedule({
    notifications: [
      {
        title,
        body,
        id,
        schedule: { at: new Date(Date.now() + 100) },
      },
    ],
  });
}
