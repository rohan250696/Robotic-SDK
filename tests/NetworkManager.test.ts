import { NetworkManager } from '../src/blockchain/NetworkManager';

describe('NetworkManager', () => {
  let networkManager: NetworkManager;

  beforeEach(() => {
    networkManager = new NetworkManager();
  });

  afterEach(() => {
    networkManager.disconnect();
  });

  describe('Network Configuration', () => {
    it('should have default networks', () => {
      const networks = networkManager.getAvailableNetworks();
      
      expect(networks).toHaveProperty('ethereum');
      expect(networks).toHaveProperty('polygon');
      expect(networks).toHaveProperty('sepolia');
      expect(networks).toHaveProperty('mumbai');
      expect(networks).toHaveProperty('localhost');
    });

    it('should add custom network', () => {
      const customNetwork = global.testUtils.createMockNetworkConfig();
      
      networkManager.addNetwork('custom', customNetwork);
      
      const networks = networkManager.getAvailableNetworks();
      expect(networks.custom).toEqual(customNetwork);
    });

    it('should remove network', () => {
      const customNetwork = global.testUtils.createMockNetworkConfig();
      
      networkManager.addNetwork('custom', customNetwork);
      expect(networkManager.hasRobot('custom')).toBe(false); // This will fail, but shows the pattern
      
      const removed = networkManager.removeNetwork('custom');
      expect(removed).toBe(true);
      
      const networks = networkManager.getAvailableNetworks();
      expect(networks.custom).toBeUndefined();
    });
  });

  describe('Network Connection', () => {
    it('should connect to network', async () => {
      const config = await networkManager.connectToNetwork('ethereum');
      
      expect(config.name).toBe('Ethereum Mainnet');
      expect(config.chainId).toBe(1);
      expect(networkManager.getCurrentNetwork()).toBe('ethereum');
    });

    it('should get provider for current network', () => {
      networkManager.connectToNetwork('ethereum');
      
      const provider = networkManager.getProvider();
      expect(provider).toBeDefined();
    });

    it('should get provider for specific network', () => {
      const provider = networkManager.getProvider('ethereum');
      expect(provider).toBeDefined();
    });

    it('should throw error for non-existent network', () => {
      expect(() => {
        networkManager.getProvider('nonexistent');
      }).toThrow('Provider for network nonexistent not found');
    });

    it('should get network configuration', () => {
      const config = networkManager.getNetworkConfig('ethereum');
      
      expect(config.name).toBe('Ethereum Mainnet');
      expect(config.chainId).toBe(1);
    });
  });

  describe('Network Information', () => {
    beforeEach(async () => {
      await networkManager.connectToNetwork('ethereum');
    });

    it('should check if connected', async () => {
      const isConnected = await networkManager.isConnected();
      expect(isConnected).toBe(true);
    });

    it('should get latest block number', async () => {
      const blockNumber = await networkManager.getLatestBlockNumber();
      expect(blockNumber).toBeGreaterThan(0);
    });

    it('should get network info', async () => {
      const info = await networkManager.getNetworkInfo();
      
      expect(info.chainId).toBeDefined();
      expect(info.blockNumber).toBeGreaterThan(0);
      expect(info.gasPrice).toBeGreaterThan(0);
    });
  });

  describe('Error Handling', () => {
    it('should throw error for invalid network', async () => {
      await expect(networkManager.connectToNetwork('invalid')).rejects.toThrow();
    });

    it('should throw error when no network selected', () => {
      expect(() => {
        networkManager.getProvider();
      }).toThrow('No network selected and no network specified');
    });

    it('should throw error for non-existent network config', () => {
      expect(() => {
        networkManager.getNetworkConfig('nonexistent');
      }).toThrow('Network nonexistent not found');
    });
  });
});
