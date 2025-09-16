import { createPublicClient, createWalletClient, http, webSocket, PublicClient, WalletClient } from 'viem';
import { agungTestnet } from 'viem/chains';
import { NetworkConfig, BlockchainError } from '../types';

/**
 * ViemNetworkManager handles connections to various blockchain networks using Viem
 * Supports Ethereum, Polygon, Agung Testnet, and custom networks
 */
export class ViemNetworkManager {
  private clients: Map<string, PublicClient> = new Map();
  private walletClients: Map<string, WalletClient> = new Map();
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
        name: agungTestnet.name,
        chainId: agungTestnet.id,
        rpcUrl: agungTestnet.rpcUrls.default.http[0],
        blockExplorer: agungTestnet.blockExplorers.default.url,
        nativeCurrency: {
          name: agungTestnet.nativeCurrency.name,
          symbol: agungTestnet.nativeCurrency.symbol,
          decimals: agungTestnet.nativeCurrency.decimals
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
      const chainConfig = {
        id: config.chainId,
        name: config.name,
        network: key,
        nativeCurrency: config.nativeCurrency || {
          name: 'Ether',
          symbol: 'ETH',
          decimals: 18
        },
        rpcUrls: {
          default: { http: [config.rpcUrl] },
          public: { http: [config.rpcUrl] }
        }
      } as const;

      // Add blockExplorers only if blockExplorer is provided
      if (config.blockExplorer) {
        (chainConfig as any).blockExplorers = {
          default: { name: 'Explorer', url: config.blockExplorer }
        };
      }

      const client = createPublicClient({
        chain: chainConfig as any,
        transport: config.rpcUrl.startsWith('ws') ? webSocket(config.rpcUrl) : http(config.rpcUrl)
      });

      this.clients.set(key, client as any);
      this.configs.set(key, config);
    } catch (error: any) {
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

    const client = this.clients.get(networkKey);
    if (!client) {
      throw new BlockchainError(
        `Client for network ${networkKey} not found`,
        'CLIENT_NOT_FOUND'
      );
    }

    try {
      // Test connection
      const blockNumber = await client.getBlockNumber();
      console.log(`Connected to ${config.name} (Chain ID: ${config.chainId}) - Latest Block: ${blockNumber}`);

      this.currentNetwork = networkKey;
      return config;
    } catch (error: any) {
      throw new BlockchainError(
        `Failed to connect to network ${networkKey}`,
        'CONNECTION_FAILED',
        { error, config }
      );
    }
  }

  /**
   * Get client for current or specified network
   */
  public getClient(networkKey?: string): PublicClient {
    const key = networkKey || this.currentNetwork;
    if (!key) {
      throw new BlockchainError(
        'No network selected and no network specified',
        'NO_NETWORK_SELECTED'
      );
    }

    const client = this.clients.get(key);
    if (!client) {
      throw new BlockchainError(
        `Client for network ${key} not found`,
        'CLIENT_NOT_FOUND'
      );
    }

    return client;
  }

  /**
   * Get wallet client for current or specified network
   */
  public getPublicClient(networkKey?: string): PublicClient {
    const key = networkKey || this.currentNetwork;
    if (!key) {
      throw new BlockchainError(
        'No network selected and no network specified',
        'NO_NETWORK_SELECTED'
      );
    }

    const client = this.clients.get(key);
    if (!client) {
      throw new BlockchainError(
        `No public client found for network: ${key}`,
        'CLIENT_NOT_FOUND'
      );
    }

    return client;
  }

  public getWalletClient(networkKey?: string): WalletClient {
    const key = networkKey || this.currentNetwork;
    if (!key) {
      throw new BlockchainError(
        'No network selected and no network specified',
        'NO_NETWORK_SELECTED'
      );
    }

    const walletClient = this.walletClients.get(key);
    if (!walletClient) {
      // Create wallet client if it doesn't exist
      const config = this.configs.get(key);
      if (!config) {
        throw new BlockchainError(
          `Network ${key} not found`,
          'NETWORK_NOT_FOUND'
        );
      }

      const walletChainConfig = {
        id: config.chainId,
        name: config.name,
        network: key,
        nativeCurrency: config.nativeCurrency || {
          name: 'Ether',
          symbol: 'ETH',
          decimals: 18
        },
        rpcUrls: {
          default: { http: [config.rpcUrl] },
          public: { http: [config.rpcUrl] }
        }
      } as any;

      const newWalletClient = createWalletClient({
        chain: walletChainConfig as any,
        transport: config.rpcUrl.startsWith('ws') ? webSocket(config.rpcUrl) : http(config.rpcUrl)
      });

      this.walletClients.set(key, newWalletClient);
      return newWalletClient;
    }

    return walletClient;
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
      const client = this.getClient(networkKey);
      await client.getBlockNumber();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get latest block number
   */
  public async getLatestBlockNumber(networkKey?: string): Promise<number> {
    const client = this.getClient(networkKey);
    const blockNumber = await client.getBlockNumber();
    return Number(blockNumber);
  }

  /**
   * Get network information
   */
  public async getNetworkInfo(networkKey?: string): Promise<{
    chainId: number;
    blockNumber: number;
    gasPrice: bigint;
  }> {
    const client = this.getClient(networkKey);
    const config = this.getNetworkConfig(networkKey);
    
    const [blockNumber, feeData] = await Promise.all([
      client.getBlockNumber(),
      client.estimateFeesPerGas()
    ]);

    return {
      chainId: config.chainId,
      blockNumber: Number(blockNumber),
      gasPrice: feeData.gasPrice || 0n
    };
  }

  /**
   * Get balance for an address
   */
  public async getBalance(address: `0x${string}`, networkKey?: string): Promise<bigint> {
    const client = this.getClient(networkKey);
    return await client.getBalance({ address });
  }

  /**
   * Get transaction receipt
   */
  public async getTransactionReceipt(hash: `0x${string}`, networkKey?: string) {
    const client = this.getClient(networkKey);
    return await client.getTransactionReceipt({ hash });
  }

  /**
   * Wait for transaction confirmation
   */
  public async waitForTransactionReceipt(hash: `0x${string}`, networkKey?: string) {
    const client = this.getClient(networkKey);
    return await client.waitForTransactionReceipt({ hash });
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
    const removed = this.clients.delete(networkKey) && 
                   this.walletClients.delete(networkKey) && 
                   this.configs.delete(networkKey);
    if (this.currentNetwork === networkKey) {
      this.currentNetwork = null;
    }
    return removed;
  }

  /**
   * Get Agung Testnet configuration
   */
  public getAgungTestnetConfig(): NetworkConfig {
    return {
      name: agungTestnet.name,
      chainId: agungTestnet.id,
      rpcUrl: agungTestnet.rpcUrls.default.http[0],
      blockExplorer: agungTestnet.blockExplorers.default.url,
      nativeCurrency: {
        name: agungTestnet.nativeCurrency.name,
        symbol: agungTestnet.nativeCurrency.symbol,
        decimals: agungTestnet.nativeCurrency.decimals
      }
    };
  }
}
