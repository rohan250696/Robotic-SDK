import { RoboticWeb3SDK } from '../src/RoboticWeb3SDK';

describe('RoboticWeb3SDK', () => {
  let sdk: RoboticWeb3SDK;

  beforeEach(() => {
    sdk = new RoboticWeb3SDK({
      logging: {
        level: 'error',
        blockchain: false,
        console: false
      }
    });
  });

  afterEach(async () => {
    if (sdk) {
      await sdk.cleanup();
    }
  });

  describe('Initialization', () => {
    it('should initialize successfully', async () => {
      await expect(sdk.initialize()).resolves.not.toThrow();
      expect(sdk.getStatus().initialized).toBe(true);
    });

    it('should throw error if not initialized', async () => {
      await expect(sdk.connectToNetwork('ethereum')).rejects.toThrow('SDK not initialized');
    });
  });

  describe('Network Management', () => {
    beforeEach(async () => {
      await sdk.initialize();
    });

    it('should connect to network', async () => {
      const config = await sdk.connectToNetwork('ethereum');
      expect(config.name).toBe('Ethereum Mainnet');
      expect(config.chainId).toBe(1);
    });

    it('should add custom network', () => {
      const customNetwork = global.testUtils.createMockNetworkConfig();
      sdk.addNetwork('custom', customNetwork);
      
      const networks = sdk.getAvailableNetworks();
      expect(networks.custom).toEqual(customNetwork);
    });

    it('should get available networks', () => {
      const networks = sdk.getAvailableNetworks();
      expect(networks).toHaveProperty('ethereum');
      expect(networks).toHaveProperty('polygon');
      expect(networks).toHaveProperty('sepolia');
    });
  });

  describe('Wallet Management', () => {
    beforeEach(async () => {
      await sdk.initialize();
    });

    it('should create wallet', () => {
      const { address, config } = sdk.createWallet();
      expect(address).toBeDefined();
      expect(config.type).toBe('private_key');
      expect(sdk.getWalletAddress()).toBe(address);
    });

    it('should import wallet', () => {
      const privateKey = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef';
      const { address } = sdk.importWallet(privateKey);
      expect(address).toBeDefined();
      expect(sdk.getWalletAddress()).toBe(address);
    });

    it('should get wallet balance', async () => {
      sdk.createWallet();
      await sdk.connectToNetwork('localhost');
      
      const balance = await sdk.getWalletBalance();
      expect(balance).toBeDefined();
    });
  });

  describe('Robot Management', () => {
    beforeEach(async () => {
      await sdk.initialize();
    });

    it('should create robot', async () => {
      const robotId = 'test_robot';
      const config = global.testUtils.createMockRobotConfig();
      
      await expect(sdk.createRobot(robotId, config)).resolves.not.toThrow();
      
      const status = sdk.getStatus();
      expect(status.robots).toContain(robotId);
    });

    it('should connect to robot', async () => {
      const robotId = 'test_robot';
      const config = global.testUtils.createMockRobotConfig();
      
      await sdk.createRobot(robotId, config);
      await expect(sdk.connectRobot(robotId)).resolves.not.toThrow();
    });

    it('should execute robot action', async () => {
      const robotId = 'test_robot';
      const config = global.testUtils.createMockRobotConfig();
      
      await sdk.createRobot(robotId, config);
      await sdk.connectRobot(robotId);
      
      const result = await sdk.executeRobotAction(robotId, {
        type: 'move_forward',
        parameters: { distance: 1.0, speed: 1.0 }
      });
      
      expect(result.status).toBe('completed');
      expect(result.result).toBeDefined();
    });

    it('should get sensor data', async () => {
      const robotId = 'test_robot';
      const config = global.testUtils.createMockRobotConfig();
      
      await sdk.createRobot(robotId, config);
      await sdk.connectRobot(robotId);
      
      const sensorData = await sdk.getRobotSensorData(robotId);
      expect(Array.isArray(sensorData)).toBe(true);
    });

    it('should get robot status', async () => {
      const robotId = 'test_robot';
      const config = global.testUtils.createMockRobotConfig();
      
      await sdk.createRobot(robotId, config);
      await sdk.connectRobot(robotId);
      
      const status = await sdk.getRobotStatus(robotId);
      expect(status.connected).toBe(true);
    });
  });

  describe('Smart Contract Integration', () => {
    beforeEach(async () => {
      await sdk.initialize();
      sdk.createWallet();
      await sdk.connectToNetwork('localhost');
    });

    it('should deploy contract', async () => {
      const abi = [
        {
          "inputs": [],
          "name": "constructor",
          "outputs": [],
          "stateMutability": "nonpayable",
          "type": "constructor"
        }
      ];
      const bytecode = '0x608060405234801561001057600080fd5b50...';

      const result = await sdk.deployContract(abi, bytecode, []);
      
      expect(result.address).toBeDefined();
      expect(result.transaction.hash).toBeDefined();
    });

    it('should call contract function', async () => {
      const abi = [
        {
          "inputs": [],
          "name": "getValue",
          "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
          "stateMutability": "view",
          "type": "function"
        }
      ];
      const contractAddress = '0x1234567890123456789012345678901234567890';

      const result = await sdk.callContractFunction(contractAddress, abi, 'getValue', []);
      expect(result).toBeDefined();
    });

    it('should send contract transaction', async () => {
      const abi = [
        {
          "inputs": [{"internalType": "uint256", "name": "value", "type": "uint256"}],
          "name": "setValue",
          "outputs": [],
          "stateMutability": "nonpayable",
          "type": "function"
        }
      ];
      const contractAddress = '0x1234567890123456789012345678901234567890';

      const result = await sdk.sendContractTransaction(
        contractAddress,
        abi,
        'setValue',
        [42],
        0n
      );
      
      expect(result.hash).toBeDefined();
      expect(result.status).toBe('confirmed');
    });
  });

  describe('IPFS Integration', () => {
    beforeEach(async () => {
      await sdk.initialize();
    });

    it('should upload data to IPFS', async () => {
      const data = { test: 'data', timestamp: Date.now() };
      
      const result = await sdk.uploadToIPFS(data);
      
      expect(result.hash).toBeDefined();
      expect(result.url).toBeDefined();
      expect(result.size).toBeGreaterThan(0);
    });

    it('should download data from IPFS', async () => {
      const data = { test: 'data', timestamp: Date.now() };
      
      // First upload
      const uploadResult = await sdk.uploadToIPFS(data);
      
      // Then download
      const downloadedData = await sdk.downloadFromIPFS(uploadResult.hash);
      
      expect(downloadedData).toEqual(data);
    });
  });

  describe('Configuration Management', () => {
    it('should save and load configuration', () => {
      const config = sdk.getConfig();
      expect(config).toBeDefined();
      expect(config.networks).toBeDefined();
      expect(config.robots).toBeDefined();
      expect(config.wallet).toBeDefined();
      expect(config.logging).toBeDefined();
    });

    it('should get SDK status', async () => {
      await sdk.initialize();
      
      const status = sdk.getStatus();
      expect(status.initialized).toBe(true);
      expect(status.networks).toBeDefined();
      expect(status.robots).toBeDefined();
      expect(status.wallet).toBeDefined();
      expect(status.ipfs).toBeDefined();
    });
  });

  describe('Event System', () => {
    beforeEach(async () => {
      await sdk.initialize();
    });

    it('should emit and listen to events', async () => {
      const eventEmitter = sdk.getEventEmitter();
      let eventReceived = false;

      eventEmitter.on('test:event', (event) => {
        expect(event.type).toBe('test:event');
        expect(event.data.message).toBe('Hello World');
        eventReceived = true;
      });

      eventEmitter.emit('test:event', { message: 'Hello World' });

      // Give event time to process
      await new Promise(resolve => setTimeout(resolve, 10));
      
      expect(eventReceived).toBe(true);
    });

    it('should wait for specific events', async () => {
      const eventEmitter = sdk.getEventEmitter();
      
      // Emit event after a short delay
      setTimeout(() => {
        eventEmitter.emit('delayed:event', { data: 'test' });
      }, 100);

      const event = await eventEmitter.waitForEvent('delayed:event', 200);
      expect(event.type).toBe('delayed:event');
      expect(event.data.data).toBe('test');
    });
  });

  describe('Logging', () => {
    beforeEach(async () => {
      await sdk.initialize();
    });

    it('should log messages', () => {
      const logger = sdk.getLogger();
      
      expect(() => {
        logger.info('Test message');
        logger.warn('Test warning');
        logger.error('Test error');
        logger.debug('Test debug');
      }).not.toThrow();
    });

    it('should get log statistics', () => {
      const logger = sdk.getLogger();
      
      logger.info('Test message 1');
      logger.info('Test message 2');
      logger.error('Test error');
      
      const stats = logger.getStats();
      expect(stats.total).toBe(3);
      expect(stats.byLevel.info).toBe(2);
      expect(stats.byLevel.error).toBe(1);
    });

    it('should filter logs', () => {
      const logger = sdk.getLogger();
      
      logger.info('Info message');
      logger.error('Error message');
      
      const infoLogs = logger.getLogs({ level: 'info' });
      expect(infoLogs).toHaveLength(1);
      expect(infoLogs[0].level).toBe('info');
      
      const errorLogs = logger.getLogs({ level: 'error' });
      expect(errorLogs).toHaveLength(1);
      expect(errorLogs[0].level).toBe('error');
    });
  });
});
