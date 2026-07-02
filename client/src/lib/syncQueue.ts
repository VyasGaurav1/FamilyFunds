import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import { get, set, del } from 'idb-keyval';
import api from '@/lib/api';

// Create indexedDB storage adapter for zustand
const idbStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    return (await get(name)) || null;
  },
  setItem: async (name: string, value: string): Promise<void> => {
    await set(name, value);
  },
  removeItem: async (name: string): Promise<void> => {
    await del(name);
  },
};

export type QueuedRequest = {
  id: string;
  url: string;
  method: 'POST' | 'PUT' | 'DELETE';
  data: any;
  timestamp: number;
};

interface SyncQueueState {
  queue: QueuedRequest[];
  isSyncing: boolean;
  enqueue: (request: Omit<QueuedRequest, 'id' | 'timestamp'>) => void;
  remove: (id: string) => void;
  sync: () => Promise<void>;
  clear: () => void;
}

export const useSyncQueue = create<SyncQueueState>()(
  persist(
    (set, get) => ({
      queue: [],
      isSyncing: false,
      
      enqueue: (request) => {
        const newRequest: QueuedRequest = {
          ...request,
          id: Math.random().toString(36).substring(7) + Date.now().toString(36),
          timestamp: Date.now(),
        };
        set((state) => ({ queue: [...state.queue, newRequest] }));
      },
      
      remove: (id) => {
        set((state) => ({ queue: state.queue.filter((req) => req.id !== id) }));
      },
      
      clear: () => set({ queue: [] }),
      
      sync: async () => {
        const { queue, isSyncing, remove } = get();
        if (isSyncing || queue.length === 0) return;
        
        set({ isSyncing: true });
        
        // Process sequentially
        for (const req of queue) {
          try {
            await api({
              method: req.method,
              url: req.url,
              data: req.data,
            });
            // If success, remove from queue
            remove(req.id);
          } catch (error: any) {
            // Only drop the request if it's a 4xx error (client error)
            // If it's a 5xx or network error, keep it in the queue for later
            if (error.response && error.response.status >= 400 && error.response.status < 500) {
              remove(req.id);
              console.error(`Dropped sync request ${req.id} due to 4xx error:`, error);
            }
          }
        }
        
        set({ isSyncing: false });
      },
    }),
    {
      name: 'ff-sync-queue',
      storage: createJSONStorage(() => idbStorage),
    }
  )
);
