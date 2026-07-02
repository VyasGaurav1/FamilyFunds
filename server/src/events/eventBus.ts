import { EventEmitter } from 'events';
import { AppEvent } from './types';
import { randomUUID } from 'crypto';
import { prisma } from '../utils/db';

class EventBus extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(50);
  }

  /**
   * Strongly typed emit wrapper to ensure every published event
   * matches the predefined AppEvent structures.
   */
  public publish(event: Omit<AppEvent, 'eventId' | 'timestamp' | 'version'> & { eventId?: string; timestamp?: string; version?: number }): void {
    const fullEvent: AppEvent = {
      ...event,
      eventId: event.eventId || randomUUID(),
      timestamp: event.timestamp || new Date().toISOString(),
      version: event.version || 1,
    } as AppEvent;

    // Emit standard Node.js event
    this.emit(fullEvent.eventType, fullEvent);
    
    // Also emit a catch-all for potential global listeners/loggers
    this.emit('*', fullEvent);

    // Log to Event Inspector Database (Fire-and-forget)
    prisma.systemEventLog.create({
      data: {
        eventId: fullEvent.eventId,
        eventType: fullEvent.eventType,
        parentId: fullEvent.parentId || null,
        childId: fullEvent.childId || null,
        triggerSource: fullEvent.triggerSource,
        payload: (fullEvent as any).payload || {},
      }
    }).catch(err => console.error('[EventBus] Failed to persist event log:', err.message));
  }
}

export const eventBus = new EventBus();
