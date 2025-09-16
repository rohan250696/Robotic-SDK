import { RobotInterface } from './RobotInterface';
import { RobotConfig, RobotCapability, SensorData, RobotAction, RobotError } from '../types';

/**
 * Simulator robot implementation
 * Provides a software simulation of robot behavior for testing
 */
export class SimulatorRobot extends RobotInterface {
  private position: { x: number; y: number; z: number; rotation: number } = { x: 0, y: 0, z: 0, rotation: 0 };
  private batteryLevel: number = 100;
  private temperature: number = 25;
  private isMoving: boolean = false;
  private eventCallbacks: Map<string, Function[]> = new Map();

  constructor(config: RobotConfig) {
    super(config);
  }

  /**
   * Initialize simulator capabilities
   */
  protected initializeCapabilities(): void {
    const simulatorCapabilities: RobotCapability[] = [
      {
        name: 'move_forward',
        type: 'movement',
        parameters: { maxDistance: 100, speed: 1.0 }
      },
      {
        name: 'move_backward',
        type: 'movement',
        parameters: { maxDistance: 100, speed: 1.0 }
      },
      {
        name: 'rotate',
        type: 'movement',
        parameters: { maxAngle: 360, speed: 1.0 }
      },
      {
        name: 'move_to',
        type: 'movement',
        parameters: { maxDistance: 100 }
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
      },
      {
        name: 'get_temperature',
        type: 'sensor',
        parameters: {}
      },
      {
        name: 'simulate_obstacle',
        type: 'actuator',
        parameters: { distance: 2.0, angle: 0 }
      }
    ];

    simulatorCapabilities.forEach(capability => {
      this.capabilities.set(capability.name, capability);
    });
  }

  /**
   * Connect to simulator
   */
  public async connect(): Promise<void> {
    // Simulate connection delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    this.isConnected = true;
    this.batteryLevel = 100;
    this.temperature = 25;
    this.position = { x: 0, y: 0, z: 0, rotation: 0 };
    
    console.log('Connected to robot simulator');
    
    // Start simulation loop
    this.startSimulationLoop();
  }

  /**
   * Start the simulation loop
   */
  private startSimulationLoop(): void {
    setInterval(() => {
      this.updateSimulation();
    }, 100); // Update every 100ms
  }

  /**
   * Update simulation state
   */
  private updateSimulation(): void {
    if (!this.isConnected) return;

    // Simulate battery drain when moving
    if (this.isMoving) {
      this.batteryLevel = Math.max(0, this.batteryLevel - 0.01);
    }

    // Simulate temperature changes
    if (this.isMoving) {
      this.temperature = Math.min(50, this.temperature + 0.1);
    } else {
      this.temperature = Math.max(20, this.temperature - 0.05);
    }

    // Emit status events
    this.emitEvent('status_update', {
      type: 'status_update',
      data: {
        position: this.position,
        batteryLevel: this.batteryLevel,
        temperature: this.temperature,
        isMoving: this.isMoving,
        timestamp: Date.now()
      }
    });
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
   * Disconnect from simulator
   */
  public async disconnect(): Promise<void> {
    this.isConnected = false;
    this.eventCallbacks.clear();
    console.log('Disconnected from robot simulator');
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
      
      case 'move_to':
        return await this.moveTo(action.parameters.x || 0, action.parameters.y || 0);
      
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
      
      case 'get_temperature':
        return await this.getTemperature();
      
      case 'simulate_obstacle':
        return await this.simulateObstacle(action.parameters.distance || 2.0, action.parameters.angle || 0);
      
      case 'log_sensor_data':
        return await this.logSensorData(action.parameters);
      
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
    this.isMoving = true;
    
    // Calculate new position
    const radians = (this.position.rotation * Math.PI) / 180;
    const dx = distance * Math.cos(radians);
    const dy = distance * Math.sin(radians);
    
    // Simulate movement time
    const movementTime = (distance / speed) * 1000;
    await new Promise(resolve => setTimeout(resolve, movementTime));
    
    // Update position
    this.position.x += dx;
    this.position.y += dy;
    
    this.isMoving = false;
    
    this.emitEvent('movement_completed', {
      type: 'movement_completed',
      data: { action: 'move_forward', distance, speed, newPosition: this.position }
    });
    
    return { distance, speed, newPosition: this.position, completed: true };
  }

  /**
   * Move robot backward
   */
  private async moveBackward(distance: number, speed: number): Promise<any> {
    this.isMoving = true;
    
    // Calculate new position (opposite direction)
    const radians = (this.position.rotation * Math.PI) / 180;
    const dx = -distance * Math.cos(radians);
    const dy = -distance * Math.sin(radians);
    
    // Simulate movement time
    const movementTime = (distance / speed) * 1000;
    await new Promise(resolve => setTimeout(resolve, movementTime));
    
    // Update position
    this.position.x += dx;
    this.position.y += dy;
    
    this.isMoving = false;
    
    this.emitEvent('movement_completed', {
      type: 'movement_completed',
      data: { action: 'move_backward', distance, speed, newPosition: this.position }
    });
    
    return { distance: -distance, speed, newPosition: this.position, completed: true };
  }

  /**
   * Rotate robot
   */
  private async rotate(angle: number, speed: number): Promise<any> {
    this.isMoving = true;
    
    // Simulate rotation time
    const rotationTime = (Math.abs(angle) / speed) * 1000;
    await new Promise(resolve => setTimeout(resolve, rotationTime));
    
    // Update rotation
    this.position.rotation = (this.position.rotation + angle) % 360;
    if (this.position.rotation < 0) {
      this.position.rotation += 360;
    }
    
    this.isMoving = false;
    
    this.emitEvent('movement_completed', {
      type: 'movement_completed',
      data: { action: 'rotate', angle, speed, newRotation: this.position.rotation }
    });
    
    return { angle, speed, newRotation: this.position.rotation, completed: true };
  }

  /**
   * Move to specific coordinates
   */
  private async moveTo(x: number, y: number): Promise<any> {
    const dx = x - this.position.x;
    const dy = y - this.position.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const angle = Math.atan2(dy, dx) * (180 / Math.PI);
    
    // First rotate to face the target
    await this.rotate(angle - this.position.rotation, 1.0);
    
    // Then move forward to the target
    await this.moveForward(distance, 1.0);
    
    return { targetX: x, targetY: y, completed: true };
  }

  /**
   * Stop robot
   */
  private async stop(): Promise<any> {
    this.isMoving = false;
    return { stopped: true };
  }

  /**
   * Get robot position
   */
  private async getPosition(): Promise<any> {
    return { ...this.position, timestamp: Date.now() };
  }

  /**
   * Get laser scan data (simulated)
   */
  private async getLaserScan(): Promise<any> {
    const ranges: number[] = [];
    const angles: number[] = [];
    
    // Simulate 360-degree laser scan
    for (let angle = 0; angle < 360; angle += 1) {
      angles.push(angle);
      // Simulate obstacles at random distances
      const distance = Math.random() * 10 + 0.5; // 0.5 to 10.5 meters
      ranges.push(distance);
    }
    
    return {
      ranges,
      angles,
      timestamp: Date.now()
    };
  }

  /**
   * Get camera image (simulated)
   */
  private async getCameraImage(width?: number, height?: number): Promise<any> {
    // Simulate image capture time
    await new Promise(resolve => setTimeout(resolve, 100));
    
    return {
      width: width || 640,
      height: height || 480,
      data: null, // In real implementation, this would be image data
      timestamp: Date.now(),
      simulated: true
    };
  }

  /**
   * Get battery level
   */
  private async getBatteryLevel(): Promise<any> {
    return {
      level: this.batteryLevel,
      voltage: 12.0 + (this.batteryLevel / 100) * 2.0, // Simulate voltage
      timestamp: Date.now()
    };
  }

  /**
   * Get temperature
   */
  private async getTemperature(): Promise<any> {
    return {
      temperature: this.temperature,
      unit: 'celsius',
      timestamp: Date.now()
    };
  }

  /**
   * Simulate obstacle detection
   */
  private async simulateObstacle(distance: number, angle: number): Promise<any> {
    // Simulate obstacle detection
    await new Promise(resolve => setTimeout(resolve, 200));
    
    return {
      obstacleDetected: true,
      distance,
      angle,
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

    if (!sensorType || sensorType === 'temperature') {
      const temp = await this.getTemperature();
      sensorData.push({
        timestamp: temp.timestamp,
        type: 'temperature',
        value: temp.temperature,
        unit: temp.unit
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
    return {
      connected: this.isConnected,
      batteryLevel: this.batteryLevel,
      position: this.position,
      temperature: this.temperature,
      isMoving: this.isMoving,
      errors: []
    };
  }

  /**
   * Emergency stop
   */
  public async emergencyStop(): Promise<void> {
    await this.stop();
    console.log('Emergency stop activated');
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

  /**
   * Log sensor data collection
   */
  private async logSensorData(parameters: any): Promise<any> {
    // Simulate sensor data logging
    await new Promise(resolve => setTimeout(resolve, 100));
    
    return {
      sensorType: parameters.sensorType,
      dataPoints: parameters.dataPoints || 0,
      sampleData: parameters.sampleData || null,
      logged: true,
      timestamp: Date.now()
    };
  }
}
