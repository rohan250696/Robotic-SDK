import { RobotInterface } from './RobotInterface';
import { RobotConfig, RobotCapability, SensorData, RobotAction, RobotError } from '../types';

/**
 * ROS 2 robot implementation
 * Connects to ROS 2 nodes and provides robot control
 */
export class ROS2Robot extends RobotInterface {
  private ros2Node: any = null;
  private subscribers: Map<string, any> = new Map();
  private publishers: Map<string, any> = new Map();
  private eventCallbacks: Map<string, Function[]> = new Map();

  constructor(config: RobotConfig) {
    super(config);
  }

  /**
   * Initialize ROS 2 capabilities
   */
  protected initializeCapabilities(): void {
    // Common ROS 2 robot capabilities
    const commonCapabilities: RobotCapability[] = [
      {
        name: 'move_forward',
        type: 'movement',
        parameters: { maxDistance: 10, speed: 1.0 }
      },
      {
        name: 'move_backward',
        type: 'movement',
        parameters: { maxDistance: 10, speed: 1.0 }
      },
      {
        name: 'rotate',
        type: 'movement',
        parameters: { maxAngle: 360, speed: 1.0 }
      },
      {
        name: 'stop',
        type: 'movement',
        parameters: {}
      },
      {
        name: 'get_position',
        type: 'sensor',
        parameters: {}
      },
      {
        name: 'get_laser_scan',
        type: 'sensor',
        parameters: {}
      },
      {
        name: 'get_camera_image',
        type: 'sensor',
        parameters: { width: 640, height: 480 }
      },
      {
        name: 'get_battery_level',
        type: 'sensor',
        parameters: {}
      }
    ];

    commonCapabilities.forEach(capability => {
      this.capabilities.set(capability.name, capability);
    });
  }

  /**
   * Connect to ROS 2
   */
  public async connect(): Promise<void> {
    try {
      // Import rclnodejs dynamically to avoid issues if not installed
      let rclnodejs;
      try {
        rclnodejs = await import('rclnodejs' as any);
      } catch (error) {
        throw new RobotError(
          'ROS 2 dependencies not installed. Please install rclnodejs: npm install rclnodejs',
          'ROS2_DEPENDENCY_MISSING',
          { error }
        );
      }
      
      // Initialize ROS 2 if not already done
      if (!rclnodejs.isInitialized) {
        await rclnodejs.init();
      }

      // Create ROS 2 node
      this.ros2Node = rclnodejs.createNode(
        'robotic_web3_sdk',
        this.config.connection.namespace || '/robot'
      );

      // Set up common publishers and subscribers
      await this.setupDefaultTopics();

      // Spin the node
      rclnodejs.spin(this.ros2Node);

      this.isConnected = true;
      console.log('Connected to ROS 2');
    } catch (error: any) {
      throw new RobotError(
        `Failed to connect to ROS 2: ${error.message}`,
        'ROS2_CONNECTION_FAILED',
        { error: error.message, config: this.config }
      );
    }
  }

  /**
   * Set up default ROS 2 topics
   */
  private async setupDefaultTopics(): Promise<void> {
    if (!this.ros2Node) return;

    try {
      // Common robot topics
      const topics = {
        cmd_vel: 'geometry_msgs/msg/Twist',
        odom: 'nav_msgs/msg/Odometry',
        scan: 'sensor_msgs/msg/LaserScan',
        image: 'sensor_msgs/msg/Image',
        battery: 'sensor_msgs/msg/BatteryState'
      };

      // Create publishers
      this.publishers.set('cmd_vel', this.ros2Node.createPublisher(
        topics.cmd_vel,
        '/cmd_vel'
      ));

      // Create subscribers
      this.subscribers.set('odom', this.ros2Node.createSubscription(
        topics.odom,
        '/odom',
        (msg: any) => this.handleOdometryMessage(msg)
      ));

      this.subscribers.set('scan', this.ros2Node.createSubscription(
        topics.scan,
        '/scan',
        (msg: any) => this.handleLaserScanMessage(msg)
      ));

      this.subscribers.set('battery', this.ros2Node.createSubscription(
        topics.battery,
        '/battery',
        (msg: any) => this.handleBatteryMessage(msg)
      ));

    } catch (error: any) {
      console.warn('Failed to set up some ROS 2 topics:', error.message);
    }
  }

  /**
   * Handle odometry messages
   */
  private handleOdometryMessage(msg: any): void {
    const event = {
      type: 'odometry',
      data: {
        position: {
          x: msg.pose.pose.position.x,
          y: msg.pose.pose.position.y,
          z: msg.pose.pose.position.z
        },
        orientation: msg.pose.pose.orientation,
        timestamp: Date.now()
      }
    };
    this.emitEvent('odometry', event);
  }

  /**
   * Handle laser scan messages
   */
  private handleLaserScanMessage(msg: any): void {
    const event = {
      type: 'laser_scan',
      data: {
        ranges: msg.ranges,
        angles: msg.angle_min + Array.from({ length: msg.ranges.length }, (_, i) => i * msg.angle_increment),
        timestamp: Date.now()
      }
    };
    this.emitEvent('laser_scan', event);
  }

  /**
   * Handle battery messages
   */
  private handleBatteryMessage(msg: any): void {
    const event = {
      type: 'battery',
      data: {
        level: msg.percentage,
        voltage: msg.voltage,
        timestamp: Date.now()
      }
    };
    this.emitEvent('battery', event);
  }

  /**
   * Emit event to subscribers
   */
  private emitEvent(eventType: string, event: any): void {
    const callbacks = this.eventCallbacks.get(eventType) || [];
    callbacks.forEach(callback => {
      try {
        callback(event);
      } catch (error) {
        console.error(`Error in event callback for ${eventType}:`, error);
      }
    });
  }

  /**
   * Disconnect from ROS 2
   */
  public async disconnect(): Promise<void> {
    try {
      if (this.ros2Node) {
        this.ros2Node.destroy();
        this.ros2Node = null;
      }
      
      this.subscribers.clear();
      this.publishers.clear();
      this.eventCallbacks.clear();
      this.isConnected = false;
      
      console.log('Disconnected from ROS 2');
    } catch (error: any) {
      throw new RobotError(
        `Failed to disconnect from ROS 2: ${error.message}`,
        'ROS2_DISCONNECTION_FAILED',
        { error: error.message }
      );
    }
  }

  /**
   * Perform robot action
   */
  protected async performAction(action: RobotAction): Promise<any> {
    switch (action.type) {
      case 'move_forward':
        return await this.moveForward(action.parameters.distance || 1.0, action.parameters.speed || 1.0);
      
      case 'move_backward':
        return await this.moveBackward(action.parameters.distance || 1.0, action.parameters.speed || 1.0);
      
      case 'rotate':
        return await this.rotate(action.parameters.angle || 0, action.parameters.speed || 1.0);
      
      case 'stop':
        return await this.stop();
      
      case 'get_position':
        return await this.getPosition();
      
      case 'get_laser_scan':
        return await this.getLaserScan();
      
      case 'get_camera_image':
        return await this.getCameraImage(action.parameters.width, action.parameters.height);
      
      case 'get_battery_level':
        return await this.getBatteryLevel();
      
      default:
        throw new RobotError(
          `Unsupported action type: ${action.type}`,
          'UNSUPPORTED_ACTION',
          { action }
        );
    }
  }

  /**
   * Move robot forward
   */
  private async moveForward(distance: number, speed: number): Promise<any> {
    const publisher = this.publishers.get('cmd_vel');
    if (!publisher) {
      throw new RobotError('cmd_vel publisher not available', 'PUBLISHER_NOT_AVAILABLE');
    }

    const msg = {
      linear: { x: speed, y: 0.0, z: 0.0 },
      angular: { x: 0.0, y: 0.0, z: 0.0 }
    };

    publisher.publish(msg);

    // Wait for movement to complete (simplified)
    await new Promise(resolve => setTimeout(resolve, distance * 1000 / speed));

    // Stop the robot
    this.stop();

    return { distance, speed, completed: true };
  }

  /**
   * Move robot backward
   */
  private async moveBackward(distance: number, speed: number): Promise<any> {
    const publisher = this.publishers.get('cmd_vel');
    if (!publisher) {
      throw new RobotError('cmd_vel publisher not available', 'PUBLISHER_NOT_AVAILABLE');
    }

    const msg = {
      linear: { x: -speed, y: 0.0, z: 0.0 },
      angular: { x: 0.0, y: 0.0, z: 0.0 }
    };

    publisher.publish(msg);

    // Wait for movement to complete
    await new Promise(resolve => setTimeout(resolve, distance * 1000 / speed));

    // Stop the robot
    this.stop();

    return { distance: -distance, speed, completed: true };
  }

  /**
   * Rotate robot
   */
  private async rotate(angle: number, speed: number): Promise<any> {
    const publisher = this.publishers.get('cmd_vel');
    if (!publisher) {
      throw new RobotError('cmd_vel publisher not available', 'PUBLISHER_NOT_AVAILABLE');
    }

    const msg = {
      linear: { x: 0.0, y: 0.0, z: 0.0 },
      angular: { x: 0.0, y: 0.0, z: speed * Math.sign(angle) }
    };

    publisher.publish(msg);

    // Wait for rotation to complete
    const timeToRotate = Math.abs(angle) / speed * 1000;
    await new Promise(resolve => setTimeout(resolve, timeToRotate));

    // Stop the robot
    this.stop();

    return { angle, speed, completed: true };
  }

  /**
   * Stop robot
   */
  private async stop(): Promise<any> {
    const publisher = this.publishers.get('cmd_vel');
    if (!publisher) {
      throw new RobotError('cmd_vel publisher not available', 'PUBLISHER_NOT_AVAILABLE');
    }

    const msg = {
      linear: { x: 0.0, y: 0.0, z: 0.0 },
      angular: { x: 0.0, y: 0.0, z: 0.0 }
    };

    publisher.publish(msg);
    return { stopped: true };
  }

  /**
   * Get robot position
   */
  private async getPosition(): Promise<any> {
    // This would typically get the latest odometry data
    // For now, return a placeholder
    return {
      x: 0,
      y: 0,
      z: 0,
      rotation: 0,
      timestamp: Date.now()
    };
  }

  /**
   * Get laser scan data
   */
  private async getLaserScan(): Promise<any> {
    // This would typically get the latest laser scan data
    return {
      ranges: [],
      angles: [],
      timestamp: Date.now()
    };
  }

  /**
   * Get camera image
   */
  private async getCameraImage(width?: number, height?: number): Promise<any> {
    // This would typically capture an image from the camera
    return {
      width: width || 640,
      height: height || 480,
      data: null, // Image data would go here
      timestamp: Date.now()
    };
  }

  /**
   * Get battery level
   */
  private async getBatteryLevel(): Promise<any> {
    // This would typically get the latest battery data
    return {
      level: 100, // Percentage
      voltage: 12.6,
      timestamp: Date.now()
    };
  }

  /**
   * Get sensor data
   */
  public async getSensorData(sensorType?: string): Promise<SensorData[]> {
    const sensorData: SensorData[] = [];

    if (!sensorType || sensorType === 'position') {
      const position = await this.getPosition();
      sensorData.push({
        timestamp: position.timestamp,
        type: 'position',
        value: position,
        unit: 'meters'
      });
    }

    if (!sensorType || sensorType === 'battery') {
      const battery = await this.getBatteryLevel();
      sensorData.push({
        timestamp: battery.timestamp,
        type: 'battery',
        value: battery.level,
        unit: 'percentage'
      });
    }

    if (!sensorType || sensorType === 'laser_scan') {
      const laser = await this.getLaserScan();
      sensorData.push({
        timestamp: laser.timestamp,
        type: 'laser_scan',
        value: laser,
        unit: 'meters'
      });
    }

    return sensorData;
  }

  /**
   * Get robot status
   */
  public async getStatus(): Promise<any> {
    const position = await this.getPosition();
    const battery = await this.getBatteryLevel();

    return {
      connected: this.isConnected,
      batteryLevel: battery.level,
      position: position,
      temperature: null, // Would need temperature sensor
      errors: []
    };
  }

  /**
   * Emergency stop
   */
  public async emergencyStop(): Promise<void> {
    await this.stop();
    // Additional emergency stop logic would go here
  }

  /**
   * Cancel action
   */
  public async cancelAction(actionId: string): Promise<boolean> {
    if (this.currentActions.has(actionId)) {
      await this.stop();
      this.currentActions.delete(actionId);
      return true;
    }
    return false;
  }

  /**
   * Subscribe to robot events
   */
  public async subscribeToEvents(eventTypes: string[], callback: (event: any) => void): Promise<void> {
    eventTypes.forEach(eventType => {
      if (!this.eventCallbacks.has(eventType)) {
        this.eventCallbacks.set(eventType, []);
      }
      this.eventCallbacks.get(eventType)!.push(callback);
    });
  }

  /**
   * Unsubscribe from robot events
   */
  public async unsubscribeFromEvents(eventTypes: string[]): Promise<void> {
    eventTypes.forEach(eventType => {
      this.eventCallbacks.delete(eventType);
    });
  }
}
