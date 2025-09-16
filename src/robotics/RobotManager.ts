import { RobotInterface } from './RobotInterface';
import { ROS2Robot } from './ROS2Robot';
import { SimulatorRobot } from './SimulatorRobot';
import { RobotConfig, RobotError } from '../types';

/**
 * RobotManager handles creation and management of robot instances
 * Provides a factory for different robot types
 */
export class RobotManager {
  private robots: Map<string, RobotInterface> = new Map();
  private configs: Map<string, RobotConfig> = new Map();

  constructor() {}

  /**
   * Create a robot instance based on configuration
   */
  public async createRobot(robotId: string, config: RobotConfig): Promise<RobotInterface> {
    if (this.robots.has(robotId)) {
      throw new RobotError(
        `Robot with ID ${robotId} already exists`,
        'ROBOT_ALREADY_EXISTS',
        { robotId }
      );
    }

    let robot: RobotInterface;

    switch (config.type) {
      case 'ros2':
        robot = new ROS2Robot(config);
        break;
      case 'simulator':
        robot = new SimulatorRobot(config);
        break;
      case 'custom':
        throw new RobotError(
          'Custom robot type not implemented yet',
          'CUSTOM_ROBOT_NOT_IMPLEMENTED',
          { robotId, config }
        );
      default:
        throw new RobotError(
          `Unsupported robot type: ${config.type}`,
          'UNSUPPORTED_ROBOT_TYPE',
          { robotId, config }
        );
    }

    this.robots.set(robotId, robot);
    this.configs.set(robotId, config);

    return robot;
  }

  /**
   * Get robot instance
   */
  public getRobot(robotId: string): RobotInterface {
    const robot = this.robots.get(robotId);
    if (!robot) {
      throw new RobotError(
        `Robot with ID ${robotId} not found`,
        'ROBOT_NOT_FOUND',
        { robotId, availableRobots: Array.from(this.robots.keys()) }
      );
    }
    return robot;
  }

  /**
   * Get robot configuration
   */
  public getRobotConfig(robotId: string): RobotConfig {
    const config = this.configs.get(robotId);
    if (!config) {
      throw new RobotError(
        `Robot configuration for ID ${robotId} not found`,
        'ROBOT_CONFIG_NOT_FOUND',
        { robotId }
      );
    }
    return config;
  }

  /**
   * Connect to a robot
   */
  public async connectRobot(robotId: string): Promise<void> {
    const robot = this.getRobot(robotId);
    await robot.connect();
  }

  /**
   * Disconnect from a robot
   */
  public async disconnectRobot(robotId: string): Promise<void> {
    const robot = this.getRobot(robotId);
    await robot.disconnect();
  }

  /**
   * Disconnect from all robots
   */
  public async disconnectAllRobots(): Promise<void> {
    const disconnectPromises = Array.from(this.robots.values()).map(robot => 
      robot.disconnect().catch(error => 
        console.error('Error disconnecting robot:', error)
      )
    );
    await Promise.all(disconnectPromises);
  }

  /**
   * Remove a robot
   */
  public async removeRobot(robotId: string): Promise<boolean> {
    const robot = this.robots.get(robotId);
    if (!robot) {
      return false;
    }

    try {
      await robot.disconnect();
    } catch (error) {
      console.error(`Error disconnecting robot ${robotId}:`, error);
    }

    return this.robots.delete(robotId) && this.configs.delete(robotId);
  }

  /**
   * Get all robot IDs
   */
  public getRobotIds(): string[] {
    return Array.from(this.robots.keys());
  }

  /**
   * Get all robot instances
   */
  public getAllRobots(): RobotInterface[] {
    return Array.from(this.robots.values());
  }

  /**
   * Get connected robots
   */
  public getConnectedRobots(): RobotInterface[] {
    return this.getAllRobots().filter(robot => robot.getConnectionStatus());
  }

  /**
   * Check if robot exists
   */
  public hasRobot(robotId: string): boolean {
    return this.robots.has(robotId);
  }

  /**
   * Get robot count
   */
  public getRobotCount(): number {
    return this.robots.size;
  }

  /**
   * Get robots by type
   */
  public getRobotsByType(type: string): RobotInterface[] {
    return this.getAllRobots().filter(robot => robot.getConfig().type === type);
  }

  /**
   * Get robot capabilities summary
   */
  public getRobotCapabilities(robotId: string): any {
    const robot = this.getRobot(robotId);
    const capabilities = robot.getCapabilities();
    
    return {
      robotId,
      type: robot.getConfig().type,
      capabilities: capabilities.map(cap => ({
        name: cap.name,
        type: cap.type,
        parameters: cap.parameters
      })),
      connected: robot.getConnectionStatus()
    };
  }

  /**
   * Get all robots capabilities summary
   */
  public getAllRobotsCapabilities(): any[] {
    return this.getRobotIds().map(robotId => this.getRobotCapabilities(robotId));
  }

  /**
   * Create a default simulator robot
   */
  public async createSimulatorRobot(robotId: string = 'simulator'): Promise<RobotInterface> {
    const config: RobotConfig = {
      type: 'simulator',
      connection: {
        host: 'localhost',
        port: 11311,
        namespace: '/simulator'
      },
      capabilities: []
    };

    return await this.createRobot(robotId, config);
  }

  /**
   * Create a default ROS 2 robot
   */
  public async createROS2Robot(
    robotId: string = 'ros2_robot',
    host: string = 'localhost',
    namespace: string = '/robot'
  ): Promise<RobotInterface> {
    const config: RobotConfig = {
      type: 'ros2',
      connection: {
        host,
        port: 11311,
        namespace,
        domainId: 0
      },
      capabilities: []
    };

    return await this.createRobot(robotId, config);
  }
}
