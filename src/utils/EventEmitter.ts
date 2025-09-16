import { SDKEvent, RobotEvent, BlockchainEvent } from '../types';

/**
 * EventEmitter provides a centralized event system for the SDK
 * Handles robot, blockchain, and general SDK events
 */
export class EventEmitter {
  private listeners: Map<string, Function[]> = new Map();
  private eventHistory: SDKEvent[] = [];
  private maxHistorySize: number = 1000;

  constructor(maxHistorySize: number = 1000) {
    this.maxHistorySize = maxHistorySize;
  }

  /**
   * Subscribe to an event type
   */
  public on(eventType: string, callback: Function): void {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, []);
    }
    this.listeners.get(eventType)!.push(callback);
  }

  /**
   * Subscribe to an event type (one-time)
   */
  public once(eventType: string, callback: Function): void {
    const onceCallback = (data: any) => {
      callback(data);
      this.off(eventType, onceCallback);
    };
    this.on(eventType, onceCallback);
  }

  /**
   * Unsubscribe from an event type
   */
  public off(eventType: string, callback: Function): void {
    const listeners = this.listeners.get(eventType);
    if (listeners) {
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  /**
   * Remove all listeners for an event type
   */
  public removeAllListeners(eventType?: string): void {
    if (eventType) {
      this.listeners.delete(eventType);
    } else {
      this.listeners.clear();
    }
  }

  /**
   * Emit an event
   */
  public emit(eventType: string, data: any): void {
    const event: SDKEvent = {
      type: eventType,
      data,
      timestamp: Date.now()
    };

    // Add to history
    this.addToHistory(event);

    // Notify listeners
    const listeners = this.listeners.get(eventType);
    if (listeners) {
      listeners.forEach(callback => {
        try {
          callback(event);
        } catch (error) {
          console.error(`Error in event listener for ${eventType}:`, error);
        }
      });
    }

    // Also emit to wildcard listeners
    const wildcardListeners = this.listeners.get('*');
    if (wildcardListeners) {
      wildcardListeners.forEach(callback => {
        try {
          callback(event);
        } catch (error) {
          console.error('Error in wildcard event listener:', error);
        }
      });
    }
  }

  /**
   * Emit a robot-specific event
   */
  public emitRobotEvent(eventType: string, data: any, robotId: string, actionId?: string): void {
    const event: RobotEvent = {
      type: eventType,
      data,
      timestamp: Date.now(),
      robotId,
      ...(actionId && { actionId })
    };

    this.addToHistory(event);
    this.emit(`robot:${eventType}`, event);
    this.emit(`robot:${robotId}:${eventType}`, event);
  }

  /**
   * Emit a blockchain-specific event
   */
  public emitBlockchainEvent(
    eventType: string,
    data: any,
    network: string,
    transactionHash?: string,
    blockNumber?: number
  ): void {
    const event: BlockchainEvent = {
      type: eventType,
      data,
      timestamp: Date.now(),
      network,
      ...(transactionHash && { transactionHash }),
      ...(blockNumber && { blockNumber })
    };

    this.addToHistory(event);
    this.emit(`blockchain:${eventType}`, event);
    this.emit(`blockchain:${network}:${eventType}`, event);
  }

  /**
   * Add event to history
   */
  private addToHistory(event: SDKEvent): void {
    this.eventHistory.push(event);
    
    // Maintain history size limit
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory.shift();
    }
  }

  /**
   * Get event history
   */
  public getEventHistory(filter?: {
    eventType?: string;
    startTime?: number;
    endTime?: number;
    robotId?: string;
    network?: string;
  }): SDKEvent[] {
    let filteredEvents = [...this.eventHistory];

    if (filter) {
      if (filter.eventType) {
        filteredEvents = filteredEvents.filter(event => 
          event.type === filter.eventType || event.type.endsWith(`:${filter.eventType}`)
        );
      }
      if (filter.startTime) {
        filteredEvents = filteredEvents.filter(event => event.timestamp >= filter.startTime!);
      }
      if (filter.endTime) {
        filteredEvents = filteredEvents.filter(event => event.timestamp <= filter.endTime!);
      }
      if (filter.robotId) {
        filteredEvents = filteredEvents.filter(event => {
          const robotEvent = event as RobotEvent;
          return robotEvent.robotId === filter.robotId;
        });
      }
      if (filter.network) {
        filteredEvents = filteredEvents.filter(event => {
          const blockchainEvent = event as BlockchainEvent;
          return blockchainEvent.network === filter.network;
        });
      }
    }

    return filteredEvents;
  }

  /**
   * Clear event history
   */
  public clearHistory(): void {
    this.eventHistory = [];
  }

  /**
   * Get listener count for an event type
   */
  public listenerCount(eventType: string): number {
    const listeners = this.listeners.get(eventType);
    return listeners ? listeners.length : 0;
  }

  /**
   * Get all event types that have listeners
   */
  public getEventTypes(): string[] {
    return Array.from(this.listeners.keys());
  }

  /**
   * Get total listener count
   */
  public getTotalListenerCount(): number {
    let total = 0;
    this.listeners.forEach(listeners => {
      total += listeners.length;
    });
    return total;
  }

  /**
   * Export event history to JSON
   */
  public exportHistory(): string {
    return JSON.stringify(this.eventHistory, null, 2);
  }

  /**
   * Get event statistics
   */
  public getStats(): {
    totalEvents: number;
    byType: Record<string, number>;
    byRobot: Record<string, number>;
    byNetwork: Record<string, number>;
    oldest: number;
    newest: number;
  } {
    const stats = {
      totalEvents: this.eventHistory.length,
      byType: {} as Record<string, number>,
      byRobot: {} as Record<string, number>,
      byNetwork: {} as Record<string, number>,
      oldest: 0,
      newest: 0
    };

    if (this.eventHistory.length === 0) {
      return stats;
    }

    stats.oldest = Math.min(...this.eventHistory.map(e => e.timestamp));
    stats.newest = Math.max(...this.eventHistory.map(e => e.timestamp));

    this.eventHistory.forEach(event => {
      // Count by type
      stats.byType[event.type] = (stats.byType[event.type] || 0) + 1;
      
      // Count by robot
      const robotEvent = event as RobotEvent;
      if (robotEvent.robotId) {
        stats.byRobot[robotEvent.robotId] = (stats.byRobot[robotEvent.robotId] || 0) + 1;
      }
      
      // Count by network
      const blockchainEvent = event as BlockchainEvent;
      if (blockchainEvent.network) {
        stats.byNetwork[blockchainEvent.network] = (stats.byNetwork[blockchainEvent.network] || 0) + 1;
      }
    });

    return stats;
  }

  /**
   * Wait for a specific event
   */
  public waitForEvent(eventType: string, timeout: number = 30000): Promise<SDKEvent> {
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        this.off(eventType, eventHandler);
        reject(new Error(`Timeout waiting for event: ${eventType}`));
      }, timeout);

      const eventHandler = (event: SDKEvent) => {
        clearTimeout(timeoutId);
        this.off(eventType, eventHandler);
        resolve(event);
      };

      this.on(eventType, eventHandler);
    });
  }

  /**
   * Wait for multiple events
   */
  public waitForEvents(
    eventTypes: string[],
    timeout: number = 30000,
    requireAll: boolean = false
  ): Promise<SDKEvent[]> {
    return new Promise((resolve, reject) => {
      const receivedEvents: SDKEvent[] = [];
      const timeoutId = setTimeout(() => {
        // Clean up listeners
        eventTypes.forEach(eventType => {
          const handler = eventHandlers[eventType];
          if (handler) {
            this.off(eventType, handler);
          }
        });
        
        if (requireAll && receivedEvents.length < eventTypes.length) {
          reject(new Error(`Timeout waiting for events: ${eventTypes.join(', ')}`));
        } else {
          resolve(receivedEvents);
        }
      }, timeout);

      const eventHandlers: Record<string, Function> = {};

      eventTypes.forEach(eventType => {
        const eventHandler = (event: SDKEvent) => {
          receivedEvents.push(event);
          
          if (!requireAll || receivedEvents.length === eventTypes.length) {
            clearTimeout(timeoutId);
            // Clean up all listeners
            eventTypes.forEach(et => {
              const handler = eventHandlers[et];
              if (handler) {
                this.off(et, handler);
              }
            });
            resolve(receivedEvents);
          }
        };
        
        eventHandlers[eventType] = eventHandler;
        this.on(eventType, eventHandler);
      });
    });
  }
}
