import { RobotConfig, RobotCapability, SensorData, RobotAction, RobotError } from '../types';

/**
 * Abstract base class for robot interfaces
 * Provides a unified interface for different robot types
 */
export abstract class RobotInterface {
  protected config: RobotConfig;
  protected capabilities: Map<string, RobotCapability> = new Map();
  protected isConnected: boolean = false;
  protected currentActions: Map<string, RobotAction> = new Map();

  constructor(config: RobotConfig) {
    this.config = config;
    this.initializeCapabilities();
  }

  /**
   * Initialize robot capabilities based on configuration
   */
  protected abstract initializeCapabilities(): void;

  /**
   * Connect to the robot
   */
  public abstract connect(): Promise<void>;

  /**
   * Disconnect from the robot
   */
  public abstract disconnect(): Promise<void>;

  /**
   * Check if robot is connected
   */
  public getConnectionStatus(): boolean {
    return this.isConnected;
  }

  /**
   * Get robot configuration
   */
  public getConfig(): RobotConfig {
    return this.config;
  }

  /**
   * Get available capabilities
   */
  public getCapabilities(): RobotCapability[] {
    return Array.from(this.capabilities.values());
  }

  /**
   * Check if robot has a specific capability
   */
  public hasCapability(capabilityName: string): boolean {
    return this.capabilities.has(capabilityName);
  }

  /**
   * Execute a robot action
   */
  public async executeAction(action: RobotAction): Promise<RobotAction> {
    if (!this.isConnected) {
      throw new RobotError(
        'Robot is not connected',
        'ROBOT_NOT_CONNECTED',
        { action }
      );
    }

    if (!this.hasCapability(action.type)) {
      throw new RobotError(
        `Robot does not support capability: ${action.type}`,
        'CAPABILITY_NOT_SUPPORTED',
        { action, availableCapabilities: Array.from(this.capabilities.keys()) }
      );
    }

    try {
      // Update action status
      action.status = 'executing';
      this.currentActions.set(action.id, action);

      // Execute the action (implemented by subclasses)
      const result = await this.performAction(action);

      // Update action with result
      action.status = 'completed';
      action.result = result;
      action.timestamp = Date.now();

      return action;
    } catch (error: any) {
      action.status = 'failed';
      action.result = { error: error.message };
      throw new RobotError(
        `Failed to execute action ${action.type}: ${error.message}`,
        'ACTION_EXECUTION_FAILED',
        { action, error: error.message }
      );
    } finally {
      this.currentActions.delete(action.id);
    }
  }

  /**
   * Perform the actual robot action (implemented by subclasses)
   */
  protected abstract performAction(action: RobotAction): Promise<any>;

  /**
   * Get current sensor data
   */
  public abstract getSensorData(sensorType?: string): Promise<SensorData[]>;

  /**
   * Get current robot status
   */
  public abstract getStatus(): Promise<{
    connected: boolean;
    batteryLevel?: number;
    position?: { x: number; y: number; z: number; rotation: number };
    temperature?: number;
    errors?: string[];
  }>;

  /**
   * Emergency stop
   */
  public abstract emergencyStop(): Promise<void>;

  /**
   * Get current actions
   */
  public getCurrentActions(): RobotAction[] {
    return Array.from(this.currentActions.values());
  }

  /**
   * Cancel an action
   */
  public abstract cancelAction(actionId: string): Promise<boolean>;

  /**
   * Subscribe to robot events
   */
  public abstract subscribeToEvents(
    eventTypes: string[],
    callback: (event: any) => void
  ): Promise<void>;

  /**
   * Unsubscribe from robot events
   */
  public abstract unsubscribeFromEvents(eventTypes: string[]): Promise<void>;
}
