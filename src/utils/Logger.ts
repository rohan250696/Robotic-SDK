import { LogEntry, SDKEvent } from '../types';
import { IPFSManager } from '../storage/IPFSManager';
import { ContractManager } from '../blockchain/ContractManager';

/**
 * Logger handles data logging and on-chain recording
 * Supports console, blockchain, and IPFS logging
 */
export class Logger {
  private logs: LogEntry[] = [];
  private eventListeners: Map<string, Function[]> = new Map();
  private ipfsManager?: IPFSManager;
  private contractManager?: ContractManager;
  private config: {
    level: 'debug' | 'info' | 'warn' | 'error';
    blockchain: boolean;
    console: boolean;
    ipfs: boolean;
    maxLogs: number;
  };

  constructor(config?: {
    level?: 'debug' | 'info' | 'warn' | 'error';
    blockchain?: boolean;
    console?: boolean;
    ipfs?: boolean;
    maxLogs?: number;
  }) {
    this.config = {
      level: 'info',
      blockchain: false,
      console: true,
      ipfs: false,
      maxLogs: 1000,
      ...config
    };
  }

  /**
   * Set IPFS manager for decentralized logging
   */
  public setIPFSManager(ipfsManager: IPFSManager): void {
    this.ipfsManager = ipfsManager;
  }

  /**
   * Set contract manager for blockchain logging
   */
  public setContractManager(contractManager: ContractManager): void {
    this.contractManager = contractManager;
  }

  /**
   * Log a debug message
   */
  public debug(message: string, data?: any, robotId?: string, actionId?: string): void {
    this.log('debug', message, data, robotId, actionId);
  }

  /**
   * Log an info message
   */
  public info(message: string, data?: any, robotId?: string, actionId?: string): void {
    this.log('info', message, data, robotId, actionId);
  }

  /**
   * Log a warning message
   */
  public warn(message: string, data?: any, robotId?: string, actionId?: string): void {
    this.log('warn', message, data, robotId, actionId);
  }

  /**
   * Log an error message
   */
  public error(message: string, data?: any, robotId?: string, actionId?: string): void {
    this.log('error', message, data, robotId, actionId);
  }

  /**
   * Log robot action
   */
  public logRobotAction(
    action: any,
    result: any,
    robotId: string,
    blockchainTx?: string
  ): void {
    this.info(
      `Robot action ${action.type} completed`,
      {
        action,
        result,
        robotId,
        blockchainTx
      },
      robotId,
      action.id
    );
  }

  /**
   * Log sensor data
   */
  public logSensorData(
    sensorData: any[],
    robotId: string,
    ipfsHash?: string
  ): void {
    this.debug(
      `Sensor data collected`,
      {
        sensorData,
        robotId,
        ipfsHash,
        count: sensorData.length
      },
      robotId
    );
  }

  /**
   * Log blockchain transaction
   */
  public logBlockchainTransaction(
    transaction: any,
    network: string,
    robotId?: string,
    actionId?: string
  ): void {
    this.info(
      `Blockchain transaction ${transaction.status}`,
      {
        transaction,
        network,
        robotId,
        actionId
      },
      robotId,
      actionId
    );
  }

  /**
   * Core logging method
   */
  private log(
    level: 'debug' | 'info' | 'warn' | 'error',
    message: string,
    data?: any,
    robotId?: string,
    actionId?: string
  ): void {
    // Check if we should log this level
    if (!this.shouldLog(level)) {
      return;
    }

    const logEntry: LogEntry = {
      id: this.generateId(),
      timestamp: Date.now(),
      level,
      message,
      data,
      ...(robotId && { robotId }),
      ...(actionId && { actionId })
    };

    // Add to logs array
    this.logs.push(logEntry);

    // Maintain max logs limit
    if (this.logs.length > this.config.maxLogs) {
      this.logs.shift();
    }

    // Console logging
    if (this.config.console) {
      this.logToConsole(logEntry);
    }

    // Emit event
    this.emitEvent('log', {
      type: 'log',
      data: logEntry,
      timestamp: Date.now()
    });

    // Blockchain logging (async)
    if (this.config.blockchain && this.contractManager) {
      this.logToBlockchain(logEntry).catch(error => {
        console.error('Failed to log to blockchain:', error);
      });
    }

    // IPFS logging (async)
    if (this.config.ipfs && this.ipfsManager) {
      this.logToIPFS(logEntry).catch(error => {
        console.error('Failed to log to IPFS:', error);
      });
    }
  }

  /**
   * Check if we should log at this level
   */
  private shouldLog(level: 'debug' | 'info' | 'warn' | 'error'): boolean {
    const levels = ['debug', 'info', 'warn', 'error'];
    const configLevelIndex = levels.indexOf(this.config.level);
    const logLevelIndex = levels.indexOf(level);
    return logLevelIndex >= configLevelIndex;
  }

  /**
   * Log to console
   */
  private logToConsole(logEntry: LogEntry): void {
    const timestamp = new Date(logEntry.timestamp).toISOString();
    const prefix = `[${timestamp}] [${logEntry.level.toUpperCase()}]`;
    
    if (logEntry.robotId) {
      console.log(`${prefix} [${logEntry.robotId}] ${logEntry.message}`);
    } else {
      console.log(`${prefix} ${logEntry.message}`);
    }

    if (logEntry.data) {
      console.log('Data:', logEntry.data);
    }
  }

  /**
   * Log to blockchain (if contract is available)
   */
  private async logToBlockchain(logEntry: LogEntry): Promise<void> {
    if (!this.contractManager) {
      return;
    }

    try {
      // This would require a logging contract to be deployed
      // For now, we'll just store the log entry with a blockchain reference
      logEntry.blockchainTx = 'pending_blockchain_log';
    } catch (error) {
      console.error('Failed to log to blockchain:', error);
    }
  }

  /**
   * Log to IPFS
   */
  private async logToIPFS(logEntry: LogEntry): Promise<void> {
    if (!this.ipfsManager) {
      return;
    }

    try {
      const result = await this.ipfsManager.uploadJSON(logEntry, {
        pin: true,
        filename: `log_${logEntry.id}.json`
      });
      
      logEntry.ipfsHash = result.hash;
    } catch (error) {
      console.error('Failed to log to IPFS:', error);
    }
  }

  /**
   * Get logs
   */
  public getLogs(filter?: {
    level?: 'debug' | 'info' | 'warn' | 'error';
    robotId?: string;
    actionId?: string;
    startTime?: number;
    endTime?: number;
  }): LogEntry[] {
    let filteredLogs = [...this.logs];

    if (filter) {
      if (filter.level) {
        filteredLogs = filteredLogs.filter(log => log.level === filter.level);
      }
      if (filter.robotId) {
        filteredLogs = filteredLogs.filter(log => log.robotId === filter.robotId);
      }
      if (filter.actionId) {
        filteredLogs = filteredLogs.filter(log => log.actionId === filter.actionId);
      }
      if (filter.startTime) {
        filteredLogs = filteredLogs.filter(log => log.timestamp >= filter.startTime!);
      }
      if (filter.endTime) {
        filteredLogs = filteredLogs.filter(log => log.timestamp <= filter.endTime!);
      }
    }

    return filteredLogs;
  }

  /**
   * Clear logs
   */
  public clearLogs(): void {
    this.logs = [];
  }

  /**
   * Export logs to JSON
   */
  public exportLogs(): string {
    return JSON.stringify(this.logs, null, 2);
  }

  /**
   * Upload logs to IPFS
   */
  public async uploadLogsToIPFS(): Promise<{
    hash: string;
    size: number;
    url: string;
  }> {
    if (!this.ipfsManager) {
      throw new Error('IPFS manager not set');
    }

    const logsData = {
      logs: this.logs,
      metadata: {
        count: this.logs.length,
        exportedAt: Date.now(),
        levels: [...new Set(this.logs.map(l => l.level))],
        robotIds: [...new Set(this.logs.map(l => l.robotId).filter(Boolean))]
      }
    };

    return await this.ipfsManager.uploadJSON(logsData, {
      pin: true,
      filename: `logs_export_${Date.now()}.json`
    });
  }

  /**
   * Subscribe to log events
   */
  public on(event: string, callback: Function): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event)!.push(callback);
  }

  /**
   * Unsubscribe from log events
   */
  public off(event: string, callback: Function): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  /**
   * Emit event
   */
  private emitEvent(event: string, data: SDKEvent): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in event listener for ${event}:`, error);
        }
      });
    }
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Update logging configuration
   */
  public updateConfig(config: Partial<typeof this.config>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get logging configuration
   */
  public getConfig(): typeof this.config {
    return { ...this.config };
  }

  /**
   * Get log statistics
   */
  public getStats(): {
    total: number;
    byLevel: Record<string, number>;
    byRobot: Record<string, number>;
    oldest: number;
    newest: number;
  } {
    const stats = {
      total: this.logs.length,
      byLevel: {} as Record<string, number>,
      byRobot: {} as Record<string, number>,
      oldest: 0,
      newest: 0
    };

    if (this.logs.length === 0) {
      return stats;
    }

    stats.oldest = Math.min(...this.logs.map(l => l.timestamp));
    stats.newest = Math.max(...this.logs.map(l => l.timestamp));

    this.logs.forEach(log => {
      // Count by level
      stats.byLevel[log.level] = (stats.byLevel[log.level] || 0) + 1;
      
      // Count by robot
      if (log.robotId) {
        stats.byRobot[log.robotId] = (stats.byRobot[log.robotId] || 0) + 1;
      }
    });

    return stats;
  }
}
