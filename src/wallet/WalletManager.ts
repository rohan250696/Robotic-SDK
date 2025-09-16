import { ethers, Wallet, HDNodeWallet, Mnemonic } from 'ethers';
import { WalletConfig, WalletError } from '../types';

/**
 * WalletManager handles wallet operations including creation, import, and signing
 * Supports private key, mnemonic, and hardware wallet integration
 */
export class WalletManager {
  private wallet: Wallet | null = null;
  private config: WalletConfig | null = null;

  constructor() {}

  /**
   * Create a new wallet with random private key
   */
  public createWallet(): {
    wallet: Wallet;
    config: WalletConfig;
  } {
    try {
      const wallet = Wallet.createRandom();
      this.wallet = wallet as any;
      this.config = {
        address: wallet.address,
        privateKey: wallet.privateKey,
        type: 'private_key'
      };

      return {
        wallet: wallet as any,
        config: this.config
      };
    } catch (error: any) {
      throw new WalletError(
        `Failed to create wallet: ${error.message}`,
        'WALLET_CREATION_FAILED',
        { error: error.message }
      );
    }
  }

  /**
   * Create wallet from mnemonic
   */
  public createWalletFromMnemonic(
    mnemonic: string,
    path: string = "m/44'/60'/0'/0/0"
  ): {
    wallet: Wallet;
    config: WalletConfig;
  } {
    try {
      const mnemonicObj = Mnemonic.fromPhrase(mnemonic);
      const hdNode = HDNodeWallet.fromMnemonic(mnemonicObj, path);
      this.wallet = new Wallet(hdNode.privateKey);
      this.config = {
        address: this.wallet.address,
        mnemonic,
        type: 'mnemonic'
      };

      return {
        wallet: this.wallet,
        config: this.config
      };
    } catch (error: any) {
      throw new WalletError(
        `Failed to create wallet from mnemonic: ${error.message}`,
        'MNEMONIC_WALLET_CREATION_FAILED',
        { error: error.message, mnemonic: mnemonic.substring(0, 10) + '...' }
      );
    }
  }

  /**
   * Import wallet from private key
   */
  public importWallet(privateKey: string): {
    wallet: Wallet;
    config: WalletConfig;
  } {
    try {
      // Remove 0x prefix if present
      const cleanPrivateKey = privateKey.startsWith('0x') ? privateKey.slice(2) : privateKey;
      this.wallet = new Wallet(`0x${cleanPrivateKey}`);
      this.config = {
        address: this.wallet.address,
        privateKey: this.wallet.privateKey,
        type: 'private_key'
      };

      return {
        wallet: this.wallet,
        config: this.config
      };
    } catch (error: any) {
      throw new WalletError(
        `Failed to import wallet: ${error.message}`,
        'WALLET_IMPORT_FAILED',
        { error: error.message, privateKey: privateKey.substring(0, 10) + '...' }
      );
    }
  }

  /**
   * Load wallet from configuration
   */
  public loadWallet(config: WalletConfig): Wallet {
    try {
      switch (config.type) {
        case 'private_key':
          if (!config.privateKey) {
            throw new Error('Private key is required for private_key type');
          }
          this.wallet = new Wallet(config.privateKey);
          break;

        case 'mnemonic': {
          if (!config.mnemonic) {
            throw new Error('Mnemonic is required for mnemonic type');
          }
          const mnemonicObj = Mnemonic.fromPhrase(config.mnemonic);
          const hdNode = HDNodeWallet.fromMnemonic(mnemonicObj);
          this.wallet = new Wallet(hdNode.privateKey);
          break;
        }

        case 'hardware':
          throw new Error('Hardware wallet integration not yet implemented');

        default:
          throw new Error(`Unsupported wallet type: ${config.type}`);
      }

      this.config = config;
      return this.wallet;
    } catch (error: any) {
      throw new WalletError(
        `Failed to load wallet: ${error.message}`,
        'WALLET_LOAD_FAILED',
        { error: error.message, configType: config.type }
      );
    }
  }

  /**
   * Get current wallet
   */
  public getWallet(): Wallet {
    if (!this.wallet) {
      throw new WalletError(
        'No wallet loaded',
        'NO_WALLET_LOADED'
      );
    }
    return this.wallet;
  }

  /**
   * Get wallet configuration
   */
  public getConfig(): WalletConfig | null {
    return this.config;
  }

  /**
   * Check if wallet is loaded
   */
  public isWalletLoaded(): boolean {
    return this.wallet !== null;
  }

  /**
   * Get wallet address
   */
  public getAddress(): string {
    const wallet = this.getWallet();
    return wallet.address;
  }

  /**
   * Get wallet balance
   */
  public async getBalance(provider?: ethers.Provider): Promise<bigint> {
    const wallet = this.getWallet();
    if (!provider) {
      throw new WalletError(
        'Provider is required to get balance',
        'PROVIDER_REQUIRED'
      );
    }
    return await provider.getBalance(wallet.address);
  }

  /**
   * Sign a message
   */
  public async signMessage(message: string): Promise<string> {
    const wallet = this.getWallet();
    try {
      return await wallet.signMessage(message);
    } catch (error: any) {
      throw new WalletError(
        `Failed to sign message: ${error.message}`,
        'MESSAGE_SIGNING_FAILED',
        { error: error.message }
      );
    }
  }

  /**
   * Sign a transaction
   */
  public async signTransaction(transaction: ethers.TransactionRequest): Promise<string> {
    const wallet = this.getWallet();
    try {
      return await wallet.signTransaction(transaction);
    } catch (error: any) {
      throw new WalletError(
        `Failed to sign transaction: ${error.message}`,
        'TRANSACTION_SIGNING_FAILED',
        { error: error.message, transaction }
      );
    }
  }

  /**
   * Send a transaction
   */
  public async sendTransaction(
    transaction: ethers.TransactionRequest,
    provider: ethers.Provider
  ): Promise<ethers.TransactionResponse> {
    const wallet = this.getWallet();
    const connectedWallet = wallet.connect(provider);
    
    try {
      return await connectedWallet.sendTransaction(transaction);
    } catch (error: any) {
      throw new WalletError(
        `Failed to send transaction: ${error.message}`,
        'TRANSACTION_SEND_FAILED',
        { error: error.message, transaction }
      );
    }
  }

  /**
   * Generate mnemonic
   */
  public static generateMnemonic(_wordlist?: string): string {
    try {
      const mnemonic = Mnemonic.fromEntropy(ethers.randomBytes(16));
      return mnemonic.phrase;
    } catch (error: any) {
      throw new WalletError(
        `Failed to generate mnemonic: ${error.message}`,
        'MNEMONIC_GENERATION_FAILED',
        { error: error.message }
      );
    }
  }

  /**
   * Validate mnemonic
   */
  public static validateMnemonic(mnemonic: string): boolean {
    try {
      Mnemonic.fromPhrase(mnemonic);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Validate private key
   */
  public static validatePrivateKey(privateKey: string): boolean {
    try {
      new Wallet(privateKey);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get wallet from mnemonic at specific index
   */
  public static getWalletFromMnemonic(
    mnemonic: string,
    index: number = 0,
    path: string = "m/44'/60'/0'/0"
  ): Wallet {
    try {
      const mnemonicObj = Mnemonic.fromPhrase(mnemonic);
      const hdNode = HDNodeWallet.fromMnemonic(mnemonicObj, `${path}/${index}`);
      return new Wallet(hdNode.privateKey);
    } catch (error: any) {
      throw new WalletError(
        `Failed to get wallet from mnemonic: ${error.message}`,
        'MNEMONIC_WALLET_DERIVATION_FAILED',
        { error: error.message, index, path }
      );
    }
  }

  /**
   * Clear wallet (for security)
   */
  public clearWallet(): void {
    this.wallet = null;
    this.config = null;
  }

  /**
   * Export wallet configuration (without private key for security)
   */
  public exportConfig(): Omit<WalletConfig, 'privateKey' | 'mnemonic'> | null {
    if (!this.config) {
      return null;
    }

    const { privateKey, mnemonic, ...safeConfig } = this.config;
    return safeConfig;
  }

  /**
   * Export wallet configuration with private key (use with caution)
   */
  public exportFullConfig(): WalletConfig | null {
    return this.config;
  }
}
