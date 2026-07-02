import { pushNotificationService } from '../../services/push.service';

export function register(eventBus: any) {
  eventBus.on('NotificationCreated', pushNotificationService.handleNotificationCreated.bind(pushNotificationService));
}
