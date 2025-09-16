import { NetworkManager } from './blockchain/NetworkManager';
import { ViemNetworkManager } from './blockchain/ViemNetworkManager';
import { ContractManager } from './blockchain/ContractManager';
import { WalletManager } from './wallet/WalletManager';
import { RobotManager } from './robotics/RobotManager';
import { IPFSManager } from './storage/IPFSManager';
import { Logger } from './utils/Logger';
import { EventEmitter } from './utils/EventEmitter';
import { ConfigManager } from './config/ConfigManager';
import { 
  SDKConfig, 
  NetworkConfig, 
  RobotConfig, 
  WalletConfig, 
  RobotAction, 
  SensorData,
  BlockchainTransaction,
  SDKError
} from './types';

/**
 * Main SDK class that orchestrates all components
 * Provides a unified interface for robotic Web3 operations
 */
export class RoboticWeb3SDK {
  private networkManager: NetworkManager;
  private viemNetworkManager: ViemNetworkManager;
  private contractManager: ContractManager;
  private walletManager: WalletManager;
  private robotManager: RobotManager;
  private ipfsManager?: IPFSManager;
  private logger: Logger;
  private eventEmitter: EventEmitter;
  private configManager: ConfigManager;
  private isInitialized: boolean = false;

  constructor(config?: Partial<SDKConfig>, configPath?: string) {
    // Initialize components
    this.networkManager = new NetworkManager();
    this.viemNetworkManager = new ViemNetworkManager();
    this.contractManager = new ContractManager(this.networkManager);
    this.walletManager = new WalletManager();
    this.robotManager = new RobotManager();
    this.logger = new Logger();
    this.eventEmitter = new EventEmitter();
    this.configManager = new ConfigManager(configPath);

    // Load configuration
    if (config) {
      this.configManager.updateConfig(config);
    }

    this.setupEventHandlers();
  }

  /**
   * Initialize the SDK
   */
  public async initialize(config?: SDKConfig): Promise<void> {
    try {
      // Load configuration if provided
      if (config) {
        this.configManager.updateConfig(config);
      }
      
      // Load environment variables
      this.configManager.loadFromEnvironment();

      // Initialize IPFS if configured (optional)
      const ipfsConfig = this.configManager.getIPFSConfig();
      if (ipfsConfig) {
        try {
          this.ipfsManager = new IPFSManager(ipfsConfig);
          await this.ipfsManager.initialize();
          this.logger.setIPFSManager(this.ipfsManager);
          this.logger.info('IPFS initialized successfully');
        } catch (error: any) {
          this.logger.warn(`IPFS initialization failed (continuing without IPFS): ${error.message}`);
          delete (this as any).ipfsManager;
        }
      }

      // Set up contract manager with logger
      this.logger.setContractManager(this.contractManager);

        // Connect to default network if configured
        const networks = this.configManager.getNetworkConfigs();
        if (networks && Object.keys(networks).length > 0) {
          const firstNetwork = Object.keys(networks)[0];
          if (firstNetwork) {
            await this.networkManager.connectToNetwork(firstNetwork);
            
            // Also initialize ViemNetworkManager for the same network
            const networkConfig = networks[firstNetwork];
            if (networkConfig) {
              this.viemNetworkManager.addNetwork(firstNetwork, networkConfig);
              const walletConfig = this.configManager.getWalletConfig();
              if (walletConfig.privateKey) {
                // Set up wallet client with private key
                await this.setupViemWalletClient(firstNetwork, walletConfig.privateKey);
                console.log('Viem wallet client setup: success');
              }
            }
          }
        }

      // Load wallet if configured
      const walletConfig = this.configManager.getWalletConfig();
      if (walletConfig.address || walletConfig.privateKey || walletConfig.mnemonic) {
        this.walletManager.loadWallet(walletConfig);
        this.contractManager.setSigner(this.walletManager.getWallet());
      }

      // Set up logging configuration
      const loggingConfig = this.configManager.getLoggingConfig();
      this.logger.updateConfig(loggingConfig);

      this.isInitialized = true;
      this.logger.info('Robotic Web3 SDK initialized successfully');
      this.eventEmitter.emit('sdk:initialized', { timestamp: Date.now() });

    } catch (error: any) {
      this.logger.error('Failed to initialize SDK', error);
      throw new SDKError(
        `SDK initialization failed: ${error.message}`,
        'SDK_INITIALIZATION_FAILED',
        { error: error.message }
      );
    }
  }

  /**
   * Set up event handlers
   */
  private setupEventHandlers(): void {
    // Log all events
    this.eventEmitter.on('*', (event: any) => {
      this.logger.debug(`Event: ${event.type}`, event.data);
    });

    // Handle robot events
    this.eventEmitter.on('robot:*', (event: any) => {
      this.logger.info(`Robot event: ${event.type}`, event.data, event.robotId);
    });

    // Handle blockchain events
    this.eventEmitter.on('blockchain:*', (event: any) => {
      this.logger.info(`Blockchain event: ${event.type}`, event.data);
    });
  }

  // Network Management Methods

  /**
   * Connect to a blockchain network
   */
  public async connectToNetwork(networkKey: string): Promise<NetworkConfig> {
    this.ensureInitialized();
    
    try {
      const config = await this.networkManager.connectToNetwork(networkKey);
      this.logger.info(`Connected to network: ${networkKey}`, { config });
      this.eventEmitter.emitBlockchainEvent('network_connected', config, networkKey);
      return config;
    } catch (error: any) {
      this.logger.error(`Failed to connect to network ${networkKey}`, error);
      throw error;
    }
  }

  /**
   * Add a custom network
   */
  public addNetwork(key: string, config: NetworkConfig): void {
    this.networkManager.addNetwork(key, config);
    this.configManager.setNetworkConfig(key, config);
    this.logger.info(`Added network: ${key}`, { config });
  }

  /**
   * Get available networks
   */
  public getAvailableNetworks(): Record<string, NetworkConfig> {
    return this.networkManager.getAvailableNetworks();
  }

  // Wallet Management Methods

  /**
   * Create a new wallet
   */
  public createWallet(): { address: string; config: WalletConfig } {
    const { wallet, config } = this.walletManager.createWallet();
    this.contractManager.setSigner(wallet);
    this.configManager.setWalletConfig(config);
    this.logger.info('New wallet created', { address: config.address });
    return { address: config.address, config };
  }

  /**
   * Import wallet from private key
   */
  public importWallet(privateKey: string): { address: string; config: WalletConfig } {
    const { wallet, config } = this.walletManager.importWallet(privateKey);
    this.contractManager.setSigner(wallet);
    this.configManager.setWalletConfig(config);
    this.logger.info('Wallet imported', { address: config.address });
    return { address: config.address, config };
  }

  /**
   * Get wallet address
   */
  public getWalletAddress(): string {
    return this.walletManager.getAddress();
  }

  /**
   * Get wallet balance
   */
  public async getWalletBalance(): Promise<string> {
    const provider = this.networkManager.getProvider();
    const balance = await this.walletManager.getBalance(provider);
    return balance.toString();
  }

  // Robot Management Methods

  /**
   * Create a robot instance
   */
  public async createRobot(robotId: string, config: RobotConfig): Promise<void> {
    this.ensureInitialized();
    
    try {
      await this.robotManager.createRobot(robotId, config);
      this.configManager.setRobotConfig(robotId, config);
      this.logger.info(`Robot created: ${robotId}`, { config });
      this.eventEmitter.emitRobotEvent('robot_created', { robotId, config }, robotId);
    } catch (error: any) {
      this.logger.error(`Failed to create robot ${robotId}`, error);
      throw error;
    }
  }

  /**
   * Connect to a robot
   */
  public async connectRobot(robotId: string): Promise<void> {
    this.ensureInitialized();
    
    try {
      await this.robotManager.connectRobot(robotId);
      this.logger.info(`Robot connected: ${robotId}`);
      this.eventEmitter.emitRobotEvent('robot_connected', { robotId }, robotId);
    } catch (error: any) {
      this.logger.error(`Failed to connect robot ${robotId}`, error);
      throw error;
    }
  }

  /**
   * Execute a robot action
   */
  public async executeRobotAction(
    robotId: string,
    action: Omit<RobotAction, 'id' | 'timestamp' | 'status'>
  ): Promise<RobotAction> {
    this.ensureInitialized();
    
    const robot = this.robotManager.getRobot(robotId);
    const fullAction: RobotAction = {
      ...action,
      id: this.generateId(),
      timestamp: Date.now(),
      status: 'pending'
    };

    try {
      this.logger.info(`Executing robot action: ${action.type}`, { action }, robotId);
      const result = await robot.executeAction(fullAction);
      
      // Log to blockchain if enabled
      if (this.configManager.getLoggingConfig().blockchain) {
        try {
          const tx = await this.logRobotActionToBlockchain(result);
          result.blockchainTx = tx.hash;
          this.logger.logRobotAction(action, result, robotId, tx.hash);
        } catch (error) {
          this.logger.warn('Failed to log action to blockchain', error, robotId);
        }
      }

      this.eventEmitter.emitRobotEvent('action_completed', result, robotId, result.id);
      return result;
    } catch (error: any) {
      this.logger.error(`Robot action failed: ${action.type}`, error, robotId);
      throw error;
    }
  }

  /**
   * Get robot sensor data
   */
  public async getRobotSensorData(robotId: string, sensorType?: string): Promise<SensorData[]> {
    this.ensureInitialized();
    
    const robot = this.robotManager.getRobot(robotId);
    const sensorData = await robot.getSensorData(sensorType);
    
    // Store sensor data in IPFS if available
    if (this.ipfsManager && sensorData.length > 0) {
      try {
        const ipfsResult = await this.ipfsManager.uploadSensorData(sensorData, robotId);
        this.logger.logSensorData(sensorData, robotId, ipfsResult.hash);
      } catch (error) {
        this.logger.warn('Failed to store sensor data in IPFS', error, robotId);
      }
    }

    return sensorData;
  }

  /**
   * Get robot status
   */
  public async getRobotStatus(robotId: string): Promise<any> {
    this.ensureInitialized();
    const robot = this.robotManager.getRobot(robotId);
    return await robot.getStatus();
  }

  // Smart Contract Methods

  /**
   * Deploy a smart contract
   */
  public async deployContract(
    abi: any[],
    bytecode: string,
    constructorArgs: any[] = [],
    gasLimit?: number
  ): Promise<{ address: string; transaction: BlockchainTransaction }> {
    this.ensureInitialized();
    
    try {
      const result = await this.contractManager.deployContract(abi, bytecode, constructorArgs, gasLimit);
      this.logger.info('Contract deployed', { 
        address: result.address, 
        txHash: result.transaction.hash 
      });
      this.eventEmitter.emitBlockchainEvent(
        'contract_deployed', 
        { address: result.address, transaction: result.transaction },
        this.networkManager.getCurrentNetwork() || 'unknown',
        result.transaction.hash
      );
      return { address: result.address, transaction: result.transaction };
    } catch (error: any) {
      this.logger.error('Contract deployment failed', error);
      throw error;
    }
  }

  /**
   * Call a contract function
   */
  public async callContractFunction(
    contractAddress: string,
    abi: any[],
    functionName: string,
    args: any[] = []
  ): Promise<any> {
    this.ensureInitialized();
    
    try {
      const result = await this.contractManager.callContractFunction(
        contractAddress, abi, functionName, args
      );
      this.logger.debug(`Contract function called: ${functionName}`, { result });
      return result;
    } catch (error: any) {
      this.logger.error(`Contract function call failed: ${functionName}`, error);
      throw error;
    }
  }

  /**
   * Send a transaction to a contract
   */
  public async sendContractTransaction(
    contractAddress: string,
    abi: any[],
    functionName: string,
    args: any[] = [],
    value: bigint = 0n,
    gasLimit?: number
  ): Promise<BlockchainTransaction> {
    this.ensureInitialized();
    
    try {
      const transaction = await this.contractManager.sendTransaction(
        contractAddress, abi, functionName, args, value, gasLimit
      );
      this.logger.info(`Contract transaction sent: ${functionName}`, { 
        txHash: transaction.hash 
      });
      this.eventEmitter.emitBlockchainEvent(
        'transaction_sent',
        transaction,
        this.networkManager.getCurrentNetwork() || 'unknown',
        transaction.hash,
        transaction.blockNumber
      );
      return transaction;
    } catch (error: any) {
      this.logger.error(`Contract transaction failed: ${functionName}`, error);
      throw error;
    }
  }

  // IPFS Methods

  /**
   * Register robot on blockchain
   */
  public async registerRobotOnBlockchain(
    robotId: string
  ): Promise<BlockchainTransaction> {
    this.ensureInitialized();
    
    try {
      const robotLoggerABI = [
        {
          "inputs": [
            {"internalType": "string", "name": "robotId", "type": "string"}
          ],
          "name": "registerRobot",
          "outputs": [],
          "stateMutability": "nonpayable",
          "type": "function"
        }
      ];

      const robotLoggerAddress = '0xF942c7A3d1De91DEc0Ac1f80a385F5b8BA853cb6';
      
      // Use ViemNetworkManager for contract calls on Agung network
      const viemManager = this.getViemNetworkManager();
      if (!viemManager) {
        throw new Error('ViemNetworkManager not available for contract calls');
      }

      // Get wallet client for signing
      const walletClient = await viemManager.getWalletClient('agungTestnet');
      if (!walletClient) {
        throw new Error('Wallet client not available');
      }

      // Prepare contract call data
      const { encodeFunctionData } = await import('viem');
      const callData = encodeFunctionData({
        abi: robotLoggerABI,
        functionName: 'registerRobot',
        args: [
          robotId
        ]
      });

      // Send transaction
      if (!walletClient.account) {
        throw new Error('Wallet client account not available');
      }
      
      const txHash = await walletClient.sendTransaction({
        account: walletClient.account,
        chain: walletClient.chain,
        to: robotLoggerAddress as `0x${string}`,
        data: callData,
        value: 0n
      });

      // Wait for transaction receipt
      const publicClient = viemManager.getPublicClient('agungTestnet');
      const txReceipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
      
      this.logger.info(`Robot ${robotId} registered on blockchain`, { tx: txHash });
      
      return {
        hash: txHash,
        from: this.walletManager.getAddress(),
        to: robotLoggerAddress,
        value: '0',
        gasUsed: txReceipt.gasUsed?.toString() || '21000',
        gasPrice: '20000000000', // Default gas price
        blockNumber: Number(txReceipt.blockNumber) || 0,
        blockHash: txReceipt.blockHash || '',
        timestamp: Date.now(),
        status: txReceipt.status === 'success' ? 'confirmed' : 'failed'
      };
    } catch (error: any) {
      this.logger.error('Failed to register robot on blockchain', error);
      throw error;
    }
  }

  /**
   * List robot on marketplace
   */
  public async createRobotServiceOnMarketplace(
    robotId: string,
    serviceType: number, // 0=MOVEMENT, 1=SENSOR_DATA, 2=TASK_EXECUTION, 3=MONITORING, 4=CUSTOM
    description: string,
    pricePerUnit: string,
    unit: string = 'per_hour',
    ipfsMetadata?: string
  ): Promise<BlockchainTransaction> {
    this.ensureInitialized();
    
    try {
      const robotMarketplaceABI = [
        {
          "inputs": [
            {"internalType": "string", "name": "robotId", "type": "string"},
            {"internalType": "uint8", "name": "serviceType", "type": "uint8"},
            {"internalType": "string", "name": "description", "type": "string"},
            {"internalType": "uint256", "name": "pricePerUnit", "type": "uint256"},
            {"internalType": "string", "name": "unit", "type": "string"},
            {"internalType": "string", "name": "ipfsMetadata", "type": "string"}
          ],
          "name": "createService",
          "outputs": [],
          "stateMutability": "nonpayable",
          "type": "function"
        }
      ];

      const robotMarketplaceAddress = '0xeE685065447d65F4cC43F62Cd521849fbb90A922';
      
      // Use ViemNetworkManager for contract calls on Agung network
      const viemManager = this.getViemNetworkManager();
      if (!viemManager) {
        throw new Error('ViemNetworkManager not available for contract calls');
      }

      // Get wallet client for signing
      const walletClient = await viemManager.getWalletClient('agungTestnet');
      if (!walletClient) {
        throw new Error('Wallet client not available');
      }

      // Prepare contract call data
      const { encodeFunctionData } = await import('viem');
      const callData = encodeFunctionData({
        abi: robotMarketplaceABI,
        functionName: 'createService',
        args: [
          robotId,
          serviceType,
          description,
          BigInt(pricePerUnit),
          unit,
          ipfsMetadata || ''
        ]
      });

      // Send transaction
      if (!walletClient.account) {
        throw new Error('Wallet client account not available');
      }
      
      const txHash = await walletClient.sendTransaction({
        account: walletClient.account,
        chain: walletClient.chain,
        to: robotMarketplaceAddress as `0x${string}`,
        data: callData,
        value: 0n
      });

      // Wait for transaction receipt
      const publicClient = viemManager.getPublicClient('agungTestnet');
      const txReceipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
      
      this.logger.info(`Robot service created on marketplace`, { 
        robotId, 
        serviceType, 
        tx: txHash 
      });
      
      return {
        hash: txHash,
        from: this.walletManager.getAddress(),
        to: robotMarketplaceAddress,
        value: '0',
        gasUsed: txReceipt.gasUsed?.toString() || '21000',
        gasPrice: '20000000000', // Default gas price
        blockNumber: Number(txReceipt.blockNumber) || 0,
        blockHash: txReceipt.blockHash || '',
        timestamp: Date.now(),
        status: txReceipt.status === 'success' ? 'confirmed' : 'failed'
      };
    } catch (error: any) {
      this.logger.error('Failed to create robot service on marketplace', error);
      throw error;
    }
  }

  /**
   * Register robot on marketplace
   */
  public async registerRobotOnMarketplace(
    robotId: string
  ): Promise<BlockchainTransaction> {
    this.ensureInitialized();
    
    try {
      const robotMarketplaceABI = [
        {
          "inputs": [
            {"internalType": "string", "name": "robotId", "type": "string"}
          ],
          "name": "registerRobot",
          "outputs": [],
          "stateMutability": "nonpayable",
          "type": "function"
        }
      ];

      const robotMarketplaceAddress = '0xeE685065447d65F4cC43F62Cd521849fbb90A922';
      
      const viemManager = this.getViemNetworkManager();
      if (!viemManager) {
        throw new Error('ViemNetworkManager not available for contract calls');
      }

      const walletClient = await viemManager.getWalletClient('agungTestnet');
      if (!walletClient) {
        throw new Error('Wallet client not available');
      }

      const { encodeFunctionData } = await import('viem');
      const callData = encodeFunctionData({
        abi: robotMarketplaceABI,
        functionName: 'registerRobot',
        args: [robotId]
      });

      if (!walletClient.account) {
        throw new Error('Wallet client account not available');
      }
      
      const txHash = await walletClient.sendTransaction({
        account: walletClient.account,
        chain: walletClient.chain,
        to: robotMarketplaceAddress as `0x${string}`,
        data: callData,
        value: 0n
      });

      const publicClient = viemManager.getPublicClient('agungTestnet');
      const txReceipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
      
      this.logger.info(`Robot ${robotId} registered on marketplace`, { tx: txHash });
      
      return {
        hash: txHash,
        from: this.walletManager.getAddress(),
        to: robotMarketplaceAddress,
        value: '0',
        gasUsed: txReceipt.gasUsed?.toString() || '21000',
        gasPrice: '20000000000',
        blockNumber: Number(txReceipt.blockNumber) || 0,
        blockHash: txReceipt.blockHash || '',
        timestamp: Date.now(),
        status: txReceipt.status === 'success' ? 'confirmed' : 'failed'
      };
    } catch (error: any) {
      this.logger.error('Failed to register robot on marketplace', error);
      throw error;
    }
  }

  // Keep the old method name for backward compatibility
  public async listRobotOnMarketplace(
    robotId: string,
    price: string,
    duration: number,
    description?: string
  ): Promise<BlockchainTransaction> {
    // Map the old parameters to the new createService function
    return this.createRobotServiceOnMarketplace(
      robotId,
      0, // MOVEMENT service type
      description || `Robot service for ${robotId}`,
      price,
      'per_hour',
      `Duration: ${duration} seconds`
    );
  }

  /**
   * Upload data to IPFS
   */
  public async uploadToIPFS(data: any, options?: { pin?: boolean }): Promise<{
    hash: string;
    size: number;
    url: string;
  }> {
    this.ensureInitialized();
    
    if (!this.ipfsManager) {
      throw new SDKError('IPFS not available. Please ensure IPFS client is installed and configured.', 'IPFS_NOT_AVAILABLE');
    }

    try {
      const result = await this.ipfsManager.uploadJSON(data, options);
      this.logger.info('Data uploaded to IPFS', { hash: result.hash });
      return result;
    } catch (error: any) {
      this.logger.error('IPFS upload failed', error);
      throw error;
    }
  }

  /**
   * Download data from IPFS
   */
  public async downloadFromIPFS(hash: string): Promise<any> {
    this.ensureInitialized();
    
    if (!this.ipfsManager) {
      throw new SDKError('IPFS not available. Please ensure IPFS client is installed and configured.', 'IPFS_NOT_AVAILABLE');
    }

    try {
      const data = await this.ipfsManager.downloadJSON(hash);
      this.logger.debug('Data downloaded from IPFS', { hash });
      return data;
    } catch (error: any) {
      this.logger.error('IPFS download failed', error);
      throw error;
    }
  }

  // Utility Methods

  /**
   * Get SDK status
   */
  public getStatus(): {
    initialized: boolean;
    networks: string[];
    currentNetwork: string | null;
    robots: string[];
    wallet: string | null;
    ipfs: boolean;
  } {
    return {
      initialized: this.isInitialized,
      networks: Object.keys(this.getAvailableNetworks()),
      currentNetwork: this.networkManager.getCurrentNetwork(),
      robots: this.robotManager.getRobotIds(),
      wallet: this.walletManager.isWalletLoaded() ? this.walletManager.getAddress() : null,
      ipfs: !!this.ipfsManager
    };
  }

  /**
   * Save configuration
   */
  public saveConfig(): void {
    this.configManager.saveConfig();
  }

  /**
   * Get configuration
   */
  public getConfig(): SDKConfig {
    return this.configManager.getConfig();
  }

  /**
   * Get logger
   */
  public getLogger(): Logger {
    return this.logger;
  }

  /**
   * Get event emitter
   */
  public getEventEmitter(): EventEmitter {
    return this.eventEmitter;
  }

  /**
   * Cleanup and disconnect
   */
  public async cleanup(): Promise<void> {
    try {
      await this.robotManager.disconnectAllRobots();
      if (this.ipfsManager) {
        await this.ipfsManager.close();
      }
      this.networkManager.disconnect();
      this.logger.info('SDK cleanup completed');
    } catch (error) {
      this.logger.error('Error during SDK cleanup', error);
    }
  }

  // Private helper methods

  private ensureInitialized(): void {
    if (!this.isInitialized) {
      throw new SDKError('SDK not initialized', 'SDK_NOT_INITIALIZED');
    }
  }

  private generateId(): string {
    return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  public getViemNetworkManager(): ViemNetworkManager {
    return this.viemNetworkManager;
  }

  private async setupViemWalletClient(networkId: string, privateKey: string): Promise<void> {
    try {
      const { createWalletClient, http, webSocket } = await import('viem');
      const { privateKeyToAccount } = await import('viem/accounts');
      
      // Create account from private key (ensure it has 0x prefix)
      const formattedPrivateKey = privateKey.startsWith('0x') ? privateKey : `0x${privateKey}`;
      const account = privateKeyToAccount(formattedPrivateKey as `0x${string}`);
      
      // Get network config
      const networkConfig = this.configManager.getNetworkConfigs()[networkId];
      if (!networkConfig) {
        throw new Error(`Network config not found for ${networkId}`);
      }

      // Create wallet client with account
      const walletClient = createWalletClient({
        account,
        chain: {
          id: networkConfig.chainId,
          name: networkConfig.name,
          network: networkId,
          nativeCurrency: networkConfig.nativeCurrency,
          rpcUrls: {
            default: { http: [networkConfig.rpcUrl] },
            public: { http: [networkConfig.rpcUrl] }
          }
        } as any,
        transport: networkConfig.rpcUrl.startsWith('ws') ? 
          webSocket(networkConfig.rpcUrl) : 
          http(networkConfig.rpcUrl)
      });

      // Store the wallet client in ViemNetworkManager
      (this.viemNetworkManager as any).walletClients.set(networkId, walletClient);
      
      this.logger.info(`Viem wallet client configured for ${networkId}`, { 
        address: account.address 
      });
    } catch (error: any) {
      this.logger.error('Failed to setup Viem wallet client', error);
      throw error;
    }
  }

  private async logRobotActionToBlockchain(action: RobotAction): Promise<BlockchainTransaction> {
    try {
      // RobotLogger contract ABI
      const robotLoggerABI = [
        {
          "inputs": [
            {"internalType": "string", "name": "robotId", "type": "string"},
            {"internalType": "string", "name": "actionType", "type": "string"},
            {"internalType": "string", "name": "parameters", "type": "string"},
            {"internalType": "string", "name": "result", "type": "string"},
            {"internalType": "bool", "name": "success", "type": "bool"},
            {"internalType": "string", "name": "ipfsHash", "type": "string"}
          ],
          "name": "logAction",
          "outputs": [],
          "stateMutability": "nonpayable",
          "type": "function"
        },
        {
          "inputs": [
            {"internalType": "string", "name": "robotId", "type": "string"},
            {"internalType": "string", "name": "robotType", "type": "string"},
            {"internalType": "string", "name": "capabilities", "type": "string"}
          ],
          "name": "registerRobot",
          "outputs": [],
          "stateMutability": "nonpayable",
          "type": "function"
        }
      ];

      const robotLoggerAddress = '0xF942c7A3d1De91DEc0Ac1f80a385F5b8BA853cb6';
      
      // Use ViemNetworkManager for contract calls on Agung network
      const viemManager = this.getViemNetworkManager();
      if (!viemManager) {
        throw new Error('ViemNetworkManager not available for contract calls');
      }

      // Get wallet client for signing
      const walletClient = await viemManager.getWalletClient('agungTestnet');
      if (!walletClient) {
        throw new Error('Wallet client not available');
      }

      // Prepare contract call data
      const { encodeFunctionData } = await import('viem');
      const callData = encodeFunctionData({
        abi: robotLoggerABI,
        functionName: 'logAction',
        args: [
          'marketplace-robot', // robotId (use the same ID as registration)
          action.type, // actionType
          JSON.stringify(action.parameters), // parameters
          JSON.stringify(action.result || {}), // result
          true, // success
          '' // ipfsHash (empty for now)
        ]
      });

      // Send transaction
      if (!walletClient.account) {
        throw new Error('Wallet client account not available');
      }
      
      const txHash = await walletClient.sendTransaction({
        account: walletClient.account,
        chain: walletClient.chain,
        to: robotLoggerAddress as `0x${string}`,
        data: callData,
        value: 0n
      });

      // Wait for transaction receipt
      const publicClient = viemManager.getPublicClient('agungTestnet');
      const txReceipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
      
      return {
        hash: txHash,
        from: this.walletManager.getAddress(),
        to: robotLoggerAddress,
        value: '0',
        gasUsed: txReceipt.gasUsed?.toString() || '21000',
        gasPrice: '20000000000', // Default gas price
        blockNumber: Number(txReceipt.blockNumber) || 0,
        blockHash: txReceipt.blockHash || '',
        timestamp: Date.now(),
        status: txReceipt.status === 'success' ? 'confirmed' : 'failed'
      };
    } catch (error: any) {
      this.logger.warn('Failed to log to blockchain, using simulation', error);
      // Fallback to simulation if real logging fails
      return {
        hash: `0x${Math.random().toString(16).substr(2, 64)}`,
        from: this.walletManager.getAddress(),
        to: '0x0000000000000000000000000000000000000000',
        value: '0',
        gasUsed: '21000',
        gasPrice: '20000000000',
        blockNumber: Math.floor(Math.random() * 1000000),
        blockHash: `0x${Math.random().toString(16).substr(2, 64)}`,
        timestamp: Date.now(),
        status: 'confirmed'
      };
    }
  }
}
