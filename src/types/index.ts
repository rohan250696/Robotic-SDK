// Core types for the Robotic Web3 SDK

export interface NetworkConfig {
  name: string;
  chainId: number;
  rpcUrl: string;
  blockExplorer?: string;
  nativeCurrency?: {
    name: string;
    symbol: string;
    decimals: number;
  };
}

export interface RobotConfig {
  type: 'ros2' | 'simulator' | 'custom';
  connection: {
    host?: string;
    port?: number;
    namespace?: string;
    domainId?: number;
  };
  capabilities: RobotCapability[];
}

export interface RobotCapability {
  name: string;
  type: 'movement' | 'sensor' | 'actuator' | 'communication';
  parameters?: Record<string, any>;
}

export interface SensorData {
  timestamp: number;
  type: string;
  value: any;
  unit?: string;
  metadata?: Record<string, any>;
}

export interface RobotAction {
  id: string;
  type: string;
  parameters: Record<string, any>;
  timestamp: number;
  status: 'pending' | 'executing' | 'completed' | 'failed';
  result?: any;
  blockchainTx?: string;
}

export interface WalletConfig {
  privateKey?: string;
  mnemonic?: string;
  address: string;
  type: 'private_key' | 'mnemonic' | 'hardware';
}

export interface ContractConfig {
  address: string;
  abi: any[];
  bytecode?: string;
}

export interface BlockchainTransaction {
  hash: string;
  from: string;
  to: string;
  value: string;
  gasUsed: string;
  gasPrice: string;
  blockNumber: number;
  blockHash: string;
  timestamp: number;
  status: 'pending' | 'confirmed' | 'failed';
}

export interface IPFSConfig {
  gateway: string;
  apiUrl?: string;
  pinningService?: string;
  apiKey?: string;
}

export interface SDKConfig {
  networks: Record<string, NetworkConfig>;
  robots: Record<string, RobotConfig>;
  wallet: WalletConfig;
  ipfs?: IPFSConfig;
  logging: {
    level: 'debug' | 'info' | 'warn' | 'error';
    blockchain: boolean;
    console: boolean;
  };
}

export interface LogEntry {
  id: string;
  timestamp: number;
  level: 'debug' | 'info' | 'warn' | 'error';
  message: string;
  data?: any;
  robotId?: string;
  actionId?: string;
  blockchainTx?: string;
  ipfsHash?: string;
}

// Event types for SDK
export interface SDKEvent {
  type: string;
  data: any;
  timestamp: number;
}

export interface RobotEvent extends SDKEvent {
  robotId: string;
  actionId?: string;
}

export interface BlockchainEvent extends SDKEvent {
  network: string;
  transactionHash?: string;
  blockNumber?: number;
}

// Error types
export class SDKError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: any
  ) {
    super(message);
    this.name = 'SDKError';
  }
}

export class BlockchainError extends SDKError {
  constructor(message: string, code: string, details?: any) {
    super(message, code, details);
    this.name = 'BlockchainError';
  }
}

export class RobotError extends SDKError {
  constructor(message: string, code: string, details?: any) {
    super(message, code, details);
    this.name = 'RobotError';
  }
}

export class WalletError extends SDKError {
  constructor(message: string, code: string, details?: any) {
    super(message, code, details);
    this.name = 'WalletError';
  }
}
