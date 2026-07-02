import { useState, useEffect, useCallback } from 'react';
import { useNetwork } from './useNetwork';

interface QueuedAction {
  id: string;
  url: string;
  method: string;
  data: any;
  timestamp: number;
}

const QUEUE_KEY = 'offline_action_queue';

function loadQueue(): QueuedAction[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveQueue(queue: QueuedAction[]) {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

export function useOfflineQueue() {
  const { isOnline } = useNetwork();
  const [queue, setQueue] = useState<QueuedAction[]>(loadQueue);

  const enqueue = useCallback((url: string, method: string, data: any) => {
    const action: QueuedAction = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2)}`,
      url,
      method,
      data,
      timestamp: Date.now(),
    };
    setQueue((prev) => {
      const updated = [...prev, action];
      saveQueue(updated);
      return updated;
    });
  }, []);

  // Replay queued actions when coming back online
  useEffect(() => {
    if (!isOnline || queue.length === 0) return;

    const replay = async () => {
      const remaining: QueuedAction[] = [];

      for (const action of queue) {
        try {
          await fetch(action.url, {
            method: action.method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(action.data),
          });
        } catch {
          remaining.push(action);
        }
      }

      setQueue(remaining);
      saveQueue(remaining);
    };

    replay();
  }, [isOnline, queue]);

  return { queue, enqueue, pendingCount: queue.length, isOnline };
}
