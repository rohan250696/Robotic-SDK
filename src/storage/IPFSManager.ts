import { IPFSConfig } from '../types';

// Dynamic import for IPFS client to handle module resolution issues
let ipfsClientModule: any = null;

/**
 * IPFSManager handles decentralized storage operations
 * Provides file upload, download, and pinning capabilities
 */
export class IPFSManager {
  private client: any = null;
  private config: IPFSConfig;

  constructor(config?: IPFSConfig) {
    this.config = config || {
      gateway: 'https://ipfs.io/ipfs/',
      apiUrl: 'http://localhost:5001'
    };
  }

  /**
   * Initialize IPFS client
   */
  public async initialize(): Promise<void> {
    try {
      // Dynamic import of IPFS client
      if (!ipfsClientModule) {
        try {
          ipfsClientModule = await import('ipfs-http-client');
        } catch (importError) {
          throw new Error('IPFS client not available. Please install ipfs-http-client package.');
        }
      }
      
      if (this.config.apiUrl) {
        this.client = ipfsClientModule.create({
          url: this.config.apiUrl,
          headers: this.config.apiKey ? {
            'Authorization': `Bearer ${this.config.apiKey}`
          } : {}
        });
      } else {
        // Use public IPFS gateway
        this.client = ipfsClientModule.create({
          url: 'https://ipfs.infura.io:5001/api/v0'
        });
      }

      // Test connection
      const version = await this.client.version();
      console.log('Connected to IPFS:', version);
    } catch (error: any) {
      throw new Error(`Failed to initialize IPFS client: ${error.message}`);
    }
  }

  /**
   * Check if IPFS is initialized
   */
  public isInitialized(): boolean {
    return this.client !== null;
  }

  /**
   * Upload data to IPFS
   */
  public async uploadData(data: string | Uint8Array, options?: {
    pin?: boolean;
    wrapWithDirectory?: boolean;
  }): Promise<{
    hash: string;
    size: number;
    url: string;
  }> {
    if (!this.client) {
      throw new Error('IPFS client not initialized');
    }

    try {
      const result = await this.client.add(data, {
        pin: options?.pin ?? true,
        wrapWithDirectory: options?.wrapWithDirectory ?? false
      });

      const hash = result.cid.toString();
      const size = result.size;
      const url = `${this.config.gateway}${hash}`;

      return { hash, size, url };
    } catch (error: any) {
      throw new Error(`Failed to upload data to IPFS: ${error.message}`);
    }
  }

  /**
   * Upload file to IPFS
   */
  public async uploadFile(file: File | Buffer, options?: {
    pin?: boolean;
    wrapWithDirectory?: boolean;
    filename?: string;
  }): Promise<{
    hash: string;
    size: number;
    url: string;
    filename?: string;
  }> {
    if (!this.client) {
      throw new Error('IPFS client not initialized');
    }

    try {
      const result = await this.client.add(file, {
        pin: options?.pin ?? true,
        wrapWithDirectory: options?.wrapWithDirectory ?? false
      });

      const hash = result.cid.toString();
      const size = result.size;
      const url = `${this.config.gateway}${hash}`;
      const filename = options?.filename || result.path;

      return { hash, size, url, filename };
    } catch (error: any) {
      throw new Error(`Failed to upload file to IPFS: ${error.message}`);
    }
  }

  /**
   * Upload JSON data to IPFS
   */
  public async uploadJSON(data: any, options?: {
    pin?: boolean;
    filename?: string;
  }): Promise<{
    hash: string;
    size: number;
    url: string;
  }> {
    const jsonString = JSON.stringify(data, null, 2);
    return await this.uploadData(jsonString, {
      pin: options?.pin ?? true,
      wrapWithDirectory: false
    });
  }

  /**
   * Download data from IPFS
   */
  public async downloadData(hash: string): Promise<Uint8Array> {
    if (!this.client) {
      throw new Error('IPFS client not initialized');
    }

    try {
      const chunks: Uint8Array[] = [];
      
      for await (const chunk of this.client.cat(hash)) {
        chunks.push(chunk);
      }

      // Concatenate all chunks
      const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
      const result = new Uint8Array(totalLength);
      let offset = 0;

      for (const chunk of chunks) {
        result.set(chunk, offset);
        offset += chunk.length;
      }

      return result;
    } catch (error: any) {
      throw new Error(`Failed to download data from IPFS: ${error.message}`);
    }
  }

  /**
   * Download JSON data from IPFS
   */
  public async downloadJSON(hash: string): Promise<any> {
    const data = await this.downloadData(hash);
    const text = new TextDecoder().decode(data);
    return JSON.parse(text);
  }

  /**
   * Get file information from IPFS
   */
  public async getFileInfo(hash: string): Promise<{
    hash: string;
    size: number;
    type?: string;
    links?: any[];
  }> {
    if (!this.client) {
      throw new Error('IPFS client not initialized');
    }

    try {
      const stat = await this.client.files.stat(`/ipfs/${hash}`);
      const links = await this.client.ls(hash);

      return {
        hash,
        size: stat.size,
        type: stat.type,
        links: await this.asyncIterableToArray(links)
      };
    } catch (error: any) {
      throw new Error(`Failed to get file info from IPFS: ${error.message}`);
    }
  }

  /**
   * Pin a hash to IPFS
   */
  public async pinHash(hash: string): Promise<{
    hash: string;
    pinned: boolean;
  }> {
    if (!this.client) {
      throw new Error('IPFS client not initialized');
    }

    try {
      await this.client.pin.add(hash);
      return { hash, pinned: true };
    } catch (error: any) {
      throw new Error(`Failed to pin hash ${hash}: ${error.message}`);
    }
  }

  /**
   * Unpin a hash from IPFS
   */
  public async unpinHash(hash: string): Promise<{
    hash: string;
    unpinned: boolean;
  }> {
    if (!this.client) {
      throw new Error('IPFS client not initialized');
    }

    try {
      await this.client.pin.rm(hash);
      return { hash, unpinned: true };
    } catch (error: any) {
      throw new Error(`Failed to unpin hash ${hash}: ${error.message}`);
    }
  }

  /**
   * Get pinned hashes
   */
  public async getPinnedHashes(): Promise<string[]> {
    if (!this.client) {
      throw new Error('IPFS client not initialized');
    }

    try {
      const pins = await this.client.pin.ls();
      const pinArray = await this.asyncIterableToArray(pins);
      return pinArray.map((pin: any) => pin.cid.toString());
    } catch (error: any) {
      throw new Error(`Failed to get pinned hashes: ${error.message}`);
    }
  }

  /**
   * Check if hash is pinned
   */
  public async isHashPinned(hash: string): Promise<boolean> {
    try {
      const pinnedHashes = await this.getPinnedHashes();
      return pinnedHashes.includes(hash);
    } catch (error) {
      return false;
    }
  }

  /**
   * Get IPFS gateway URL for a hash
   */
  public getGatewayURL(hash: string): string {
    return `${this.config.gateway}${hash}`;
  }

  /**
   * Get IPFS configuration
   */
  public getConfig(): IPFSConfig {
    return this.config;
  }

  /**
   * Update IPFS configuration
   */
  public updateConfig(config: Partial<IPFSConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Close IPFS connection
   */
  public async close(): Promise<void> {
    if (this.client) {
      // IPFS HTTP client doesn't have a close method, just set to null
      this.client = null;
    }
  }

  /**
   * Upload robot sensor data to IPFS
   */
  public async uploadSensorData(sensorData: any[], robotId: string): Promise<{
    hash: string;
    size: number;
    url: string;
  }> {
    const data = {
      robotId,
      timestamp: Date.now(),
      sensorData,
      metadata: {
        count: sensorData.length,
        types: [...new Set(sensorData.map(d => d.type))]
      }
    };

    return await this.uploadJSON(data, {
      pin: true,
      filename: `sensor_data_${robotId}_${Date.now()}.json`
    });
  }

  /**
   * Upload robot action log to IPFS
   */
  public async uploadActionLog(actions: any[], robotId: string): Promise<{
    hash: string;
    size: number;
    url: string;
  }> {
    const data = {
      robotId,
      timestamp: Date.now(),
      actions,
      metadata: {
        count: actions.length,
        actionTypes: [...new Set(actions.map(a => a.type))]
      }
    };

    return await this.uploadJSON(data, {
      pin: true,
      filename: `action_log_${robotId}_${Date.now()}.json`
    });
  }

  /**
   * Upload robot configuration to IPFS
   */
  public async uploadRobotConfig(config: any, robotId: string): Promise<{
    hash: string;
    size: number;
    url: string;
  }> {
    const data = {
      robotId,
      timestamp: Date.now(),
      config,
      version: '1.0.0'
    };

    return await this.uploadJSON(data, {
      pin: true,
      filename: `robot_config_${robotId}.json`
    });
  }

  /**
   * Helper method to convert AsyncIterable to Array
   */
  private async asyncIterableToArray<T>(iterable: AsyncIterable<T>): Promise<T[]> {
    const result: T[] = [];
    for await (const item of iterable) {
      result.push(item);
    }
    return result;
  }
}
