import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';
import { SDKConfig, NetworkConfig, RobotConfig, WalletConfig, IPFSConfig } from '../types';

/**
 * ConfigManager handles SDK configuration loading, saving, and validation
 */
export class ConfigManager {
  private config: SDKConfig;
  private configPath: string;

  constructor(configPath?: string) {
    this.configPath = configPath || join(process.cwd(), 'robotic-web3-config.json');
    this.config = this.getDefaultConfig();
    this.loadConfig();
  }

  /**
   * Get default SDK configuration
   */
  private getDefaultConfig(): SDKConfig {
    return {
      networks: {
        agungTestnet: {
          name: 'Agung Testnet',
          chainId: 9990,
          rpcUrl: 'https://wss-async.agung.peaq.network',
          blockExplorer: 'https://agung-testnet.subscan.io',
          nativeCurrency: {
            name: 'Agung',
            symbol: 'AGUNG',
            decimals: 18
          }
        },
        ethereum: {
          name: 'Ethereum Mainnet',
          chainId: 1,
          rpcUrl: 'https://mainnet.infura.io/v3/YOUR_PROJECT_ID',
          blockExplorer: 'https://etherscan.io',
          nativeCurrency: {
            name: 'Ether',
            symbol: 'ETH',
            decimals: 18
          }
        },
        polygon: {
          name: 'Polygon Mainnet',
          chainId: 137,
          rpcUrl: 'https://polygon-mainnet.infura.io/v3/YOUR_PROJECT_ID',
          blockExplorer: 'https://polygonscan.com',
          nativeCurrency: {
            name: 'Matic',
            symbol: 'MATIC',
            decimals: 18
          }
        },
        sepolia: {
          name: 'Ethereum Sepolia Testnet',
          chainId: 11155111,
          rpcUrl: 'https://sepolia.infura.io/v3/YOUR_PROJECT_ID',
          blockExplorer: 'https://sepolia.etherscan.io',
          nativeCurrency: {
            name: 'Sepolia Ether',
            symbol: 'ETH',
            decimals: 18
          }
        },
        localhost: {
          name: 'Local Development',
          chainId: 31337,
          rpcUrl: 'http://localhost:8545',
          blockExplorer: 'http://localhost:3000',
          nativeCurrency: {
            name: 'Local Ether',
            symbol: 'ETH',
            decimals: 18
          }
        }
      },
      robots: {
        simulator: {
          type: 'simulator',
          connection: {
            host: 'localhost',
            port: 11311,
            namespace: '/simulator'
          },
          capabilities: [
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
              name: 'get_position',
              type: 'sensor',
              parameters: {}
            },
            {
              name: 'get_battery_level',
              type: 'sensor',
              parameters: {}
            }
          ]
        }
      },
      wallet: {
        address: '',
        type: 'private_key'
      },
      ipfs: {
        gateway: 'https://ipfs.io/ipfs/',
        apiUrl: 'http://localhost:5001'
      },
      logging: {
        level: 'info',
        blockchain: false,
        console: true
      }
    };
  }

  /**
   * Load configuration from file
   */
  public loadConfig(): void {
    if (existsSync(this.configPath)) {
      try {
        const configData = readFileSync(this.configPath, 'utf8');
        const loadedConfig = JSON.parse(configData);
        this.config = { ...this.config, ...loadedConfig };
        console.log('Configuration loaded from:', this.configPath);
      } catch (error) {
        console.warn('Failed to load configuration file, using defaults:', error);
      }
    }
  }

  /**
   * Save configuration to file
   */
  public saveConfig(): void {
    try {
      writeFileSync(this.configPath, JSON.stringify(this.config, null, 2));
      console.log('Configuration saved to:', this.configPath);
    } catch (error) {
      console.error('Failed to save configuration:', error);
      throw error;
    }
  }

  /**
   * Get full configuration
   */
  public getConfig(): SDKConfig {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  public updateConfig(updates: Partial<SDKConfig>): void {
    this.config = { ...this.config, ...updates };
  }

  /**
   * Get network configuration
   */
  public getNetworkConfig(networkKey: string): NetworkConfig | null {
    return this.config.networks[networkKey] || null;
  }

  /**
   * Add or update network configuration
   */
  public setNetworkConfig(networkKey: string, config: NetworkConfig): void {
    this.config.networks[networkKey] = config;
  }

  /**
   * Remove network configuration
   */
  public removeNetworkConfig(networkKey: string): boolean {
    if (this.config.networks[networkKey]) {
      delete this.config.networks[networkKey];
      return true;
    }
    return false;
  }

  /**
   * Get all network configurations
   */
  public getNetworkConfigs(): Record<string, NetworkConfig> {
    return { ...this.config.networks };
  }

  /**
   * Get robot configuration
   */
  public getRobotConfig(robotKey: string): RobotConfig | null {
    return this.config.robots[robotKey] || null;
  }

  /**
   * Add or update robot configuration
   */
  public setRobotConfig(robotKey: string, config: RobotConfig): void {
    this.config.robots[robotKey] = config;
  }

  /**
   * Remove robot configuration
   */
  public removeRobotConfig(robotKey: string): boolean {
    if (this.config.robots[robotKey]) {
      delete this.config.robots[robotKey];
      return true;
    }
    return false;
  }

  /**
   * Get all robot configurations
   */
  public getRobotConfigs(): Record<string, RobotConfig> {
    return { ...this.config.robots };
  }

  /**
   * Get wallet configuration
   */
  public getWalletConfig(): WalletConfig {
    return { ...this.config.wallet };
  }

  /**
   * Set wallet configuration
   */
  public setWalletConfig(config: WalletConfig): void {
    this.config.wallet = config;
  }

  /**
   * Get IPFS configuration
   */
  public getIPFSConfig(): IPFSConfig | undefined {
    return this.config.ipfs ? { ...this.config.ipfs } : undefined;
  }

  /**
   * Set IPFS configuration
   */
  public setIPFSConfig(config: IPFSConfig): void {
    this.config.ipfs = config;
  }

  /**
   * Get logging configuration
   */
  public getLoggingConfig(): typeof this.config.logging {
    return { ...this.config.logging };
  }

  /**
   * Set logging configuration
   */
  public setLoggingConfig(config: Partial<typeof this.config.logging>): void {
    this.config.logging = { ...this.config.logging, ...config };
  }

  /**
   * Validate configuration
   */
  public validateConfig(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Validate networks
    Object.entries(this.config.networks).forEach(([key, network]) => {
      if (!network.name || !network.chainId || !network.rpcUrl) {
        errors.push(`Network ${key} is missing required fields (name, chainId, rpcUrl)`);
      }
    });

    // Validate robots
    Object.entries(this.config.robots).forEach(([key, robot]) => {
      if (!robot.type) {
        errors.push(`Robot ${key} is missing type`);
      }
      if (!['ros2', 'simulator', 'custom'].includes(robot.type)) {
        errors.push(`Robot ${key} has invalid type: ${robot.type}`);
      }
    });

    // Validate wallet
    if (!this.config.wallet.address && !this.config.wallet.privateKey && !this.config.wallet.mnemonic) {
      errors.push('Wallet configuration is incomplete - need address, privateKey, or mnemonic');
    }

    // Validate logging
    if (!['debug', 'info', 'warn', 'error'].includes(this.config.logging.level)) {
      errors.push(`Invalid logging level: ${this.config.logging.level}`);
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Reset configuration to defaults
   */
  public resetConfig(): void {
    this.config = this.getDefaultConfig();
  }

  /**
   * Export configuration (without sensitive data)
   */
  public exportConfig(): Partial<SDKConfig> {
    const exportedConfig = { ...this.config };
    
    // Remove sensitive data
    if (exportedConfig.wallet) {
      exportedConfig.wallet = {
        address: exportedConfig.wallet.address,
        type: exportedConfig.wallet.type
      };
    }

    return exportedConfig;
  }

  /**
   * Import configuration
   */
  public importConfig(config: Partial<SDKConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get configuration file path
   */
  public getConfigPath(): string {
    return this.configPath;
  }

  /**
   * Set configuration file path
   */
  public setConfigPath(path: string): void {
    this.configPath = path;
  }

  /**
   * Create configuration from environment variables
   */
  public loadFromEnvironment(): void {
    // Load from environment variables if available
    if (process.env.AGUNG_TESTNET_RPC_URL) {
      this.setNetworkConfig('agungTestnet', {
        ...this.getNetworkConfig('agungTestnet')!,
        rpcUrl: process.env.AGUNG_TESTNET_RPC_URL
      });
    }

    if (process.env.ETHEREUM_RPC_URL) {
      this.setNetworkConfig('ethereum', {
        ...this.getNetworkConfig('ethereum')!,
        rpcUrl: process.env.ETHEREUM_RPC_URL
      });
    }

    if (process.env.POLYGON_RPC_URL) {
      this.setNetworkConfig('polygon', {
        ...this.getNetworkConfig('polygon')!,
        rpcUrl: process.env.POLYGON_RPC_URL
      });
    }

    if (process.env.PRIVATE_KEY && process.env.WALLET_ADDRESS) {
      this.setWalletConfig({
        address: process.env.WALLET_ADDRESS,
        privateKey: process.env.PRIVATE_KEY,
        type: 'private_key'
      });
    }

    if (process.env.IPFS_GATEWAY_URL) {
      this.setIPFSConfig({
        ...this.getIPFSConfig()!,
        gateway: process.env.IPFS_GATEWAY_URL
      });
    }

    if (process.env.IPFS_API_URL) {
      this.setIPFSConfig({
        ...this.getIPFSConfig()!,
        apiUrl: process.env.IPFS_API_URL
      });
    }

    if (process.env.LOG_LEVEL) {
      this.setLoggingConfig({
        level: process.env.LOG_LEVEL as any
      });
    }
  }
}
