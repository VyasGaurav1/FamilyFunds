export type DeliveryTask = {
  id: string;
  type: string; // 'PUSH', 'EMAIL', 'SMS'
  payload: any;
  attempts: number;
};

class NotificationQueue {
  private queue: DeliveryTask[] = [];
  private isProcessing = false;
  private readonly MAX_RETRIES = 3;

  public async enqueue(task: Omit<DeliveryTask, 'id' | 'attempts'>) {
    this.queue.push({
      ...task,
      id: Math.random().toString(36).substring(7),
      attempts: 0,
    });
    this.processQueue();
  }

  private async processQueue() {
    if (this.isProcessing || this.queue.length === 0) return;
    this.isProcessing = true;

    while (this.queue.length > 0) {
      const task = this.queue.shift();
      if (!task) continue;

      try {
        await this.deliver(task);
        console.log(`[NotificationQueue] Delivered task ${task.id} (${task.type})`);
      } catch (error) {
        task.attempts++;
        console.error(`[NotificationQueue] Failed delivery for task ${task.id}, attempt ${task.attempts}`);
        if (task.attempts < this.MAX_RETRIES) {
          // Requeue with backoff (simulated by pushing to end)
          setTimeout(() => {
            this.queue.push(task);
            this.processQueue();
          }, 1000 * task.attempts);
        } else {
          console.error(`[NotificationQueue] Task ${task.id} failed after ${this.MAX_RETRIES} attempts. Dropped.`);
        }
      }
    }

    this.isProcessing = false;
  }

  private async deliver(task: DeliveryTask): Promise<void> {
    // In a real system, we would route to the appropriate delivery service here.
    // E.g., await emailService.send(...) or await pushService.send(...)
    
    // Simulating network delay and random failure
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (Math.random() < 0.1) {
          reject(new Error('Simulated network failure'));
        } else {
          resolve();
        }
      }, 200);
    });
  }
}

export const notificationQueue = new NotificationQueue();
