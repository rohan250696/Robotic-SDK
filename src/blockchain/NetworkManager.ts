import { JsonRpcProvider } from 'ethers';
import { NetworkConfig, BlockchainError } from '../types';

/**
 * NetworkManager handles connections to various blockchain networks
 * Supports Ethereum, Polygon, and custom networks
 */
export class NetworkManager {
  private providers: Map<string, JsonRpcProvider> = new Map();
  private configs: Map<string, NetworkConfig> = new Map();
  private currentNetwork: string | null = null;

  constructor() {
    this.initializeDefaultNetworks();
  }

  /**
   * Initialize default network configurations
   */
  private initializeDefaultNetworks(): void {
    const defaultNetworks: Record<string, NetworkConfig> = {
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
      mumbai: {
        name: 'Polygon Mumbai Testnet',
        chainId: 80001,
        rpcUrl: 'https://polygon-mumbai.infura.io/v3/YOUR_PROJECT_ID',
        blockExplorer: 'https://mumbai.polygonscan.com',
        nativeCurrency: {
          name: 'Mumbai Matic',
          symbol: 'MATIC',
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
    };

    Object.entries(defaultNetworks).forEach(([key, config]) => {
      this.addNetwork(key, config);
    });
  }

  /**
   * Add a custom network configuration
   */
  public addNetwork(key: string, config: NetworkConfig): void {
    try {
      const provider = new JsonRpcProvider(config.rpcUrl);
      this.providers.set(key, provider);
      this.configs.set(key, config);
    } catch (error) {
      throw new BlockchainError(
        `Failed to add network ${key}`,
        'NETWORK_ADD_FAILED',
        { error, config }
      );
    }
  }

  /**
   * Connect to a specific network
   */
  public async connectToNetwork(networkKey: string): Promise<NetworkConfig> {
    const config = this.configs.get(networkKey);
    if (!config) {
      throw new BlockchainError(
        `Network ${networkKey} not found`,
        'NETWORK_NOT_FOUND',
        { availableNetworks: Array.from(this.configs.keys()) }
      );
    }

    const provider = this.providers.get(networkKey);
    if (!provider) {
      throw new BlockchainError(
        `Provider for network ${networkKey} not found`,
        'PROVIDER_NOT_FOUND'
      );
    }

    try {
      // Test connection
      const network = await provider.getNetwork();
      if (network.chainId !== BigInt(config.chainId)) {
        console.warn(
          `Chain ID mismatch: expected ${config.chainId}, got ${network.chainId}`
        );
      }

      this.currentNetwork = networkKey;
      console.log(`Connected to ${config.name} (Chain ID: ${config.chainId})`);
      
      return config;
    } catch (error) {
      throw new BlockchainError(
        `Failed to connect to network ${networkKey}`,
        'CONNECTION_FAILED',
        { error, config }
      );
    }
  }

  /**
   * Get provider for current or specified network
   */
  public getProvider(networkKey?: string): JsonRpcProvider {
    const key = networkKey || this.currentNetwork;
    if (!key) {
      throw new BlockchainError(
        'No network selected and no network specified',
        'NO_NETWORK_SELECTED'
      );
    }

    const provider = this.providers.get(key);
    if (!provider) {
      throw new BlockchainError(
        `Provider for network ${key} not found`,
        'PROVIDER_NOT_FOUND'
      );
    }

    return provider;
  }

  /**
   * Get network configuration
   */
  public getNetworkConfig(networkKey?: string): NetworkConfig {
    const key = networkKey || this.currentNetwork;
    if (!key) {
      throw new BlockchainError(
        'No network selected and no network specified',
        'NO_NETWORK_SELECTED'
      );
    }

    const config = this.configs.get(key);
    if (!config) {
      throw new BlockchainError(
        `Network ${key} not found`,
        'NETWORK_NOT_FOUND'
      );
    }

    return config;
  }

  /**
   * Get current network key
   */
  public getCurrentNetwork(): string | null {
    return this.currentNetwork;
  }

  /**
   * Get all available networks
   */
  public getAvailableNetworks(): Record<string, NetworkConfig> {
    const networks: Record<string, NetworkConfig> = {};
    this.configs.forEach((config, key) => {
      networks[key] = config;
    });
    return networks;
  }

  /**
   * Check if network is connected
   */
  public async isConnected(networkKey?: string): Promise<boolean> {
    try {
      const provider = this.getProvider(networkKey);
      await provider.getBlockNumber();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get latest block number
   */
  public async getLatestBlockNumber(networkKey?: string): Promise<number> {
    const provider = this.getProvider(networkKey);
    return await provider.getBlockNumber();
  }

  /**
   * Get network information
   */
  public async getNetworkInfo(networkKey?: string): Promise<{
    chainId: bigint;
    blockNumber: number;
    gasPrice: bigint;
  }> {
    const provider = this.getProvider(networkKey);
      const [network, blockNumber, gasPrice] = await Promise.all([
        provider.getNetwork(),
        provider.getBlockNumber(),
        provider.getFeeData().then((fee: any) => fee.gasPrice || 0n)
      ]);

    return {
      chainId: network.chainId,
      blockNumber,
      gasPrice
    };
  }

  /**
   * Disconnect from current network
   */
  public disconnect(): void {
    this.currentNetwork = null;
  }

  /**
   * Remove a network configuration
   */
  public removeNetwork(networkKey: string): boolean {
    const removed = this.providers.delete(networkKey) && this.configs.delete(networkKey);
    if (this.currentNetwork === networkKey) {
      this.currentNetwork = null;
    }
    return removed;
  }
}
