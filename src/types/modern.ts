// Modern TypeScript types with enhanced type safety and utility types

/**
 * Utility types for better type safety
 */
export type NonEmptyString<T extends string> = T extends '' ? never : T;
export type PositiveNumber<T extends number> = T extends 0 | -0 | 0n | -0n ? never : T;
export type Branded<T, B> = T & { __brand: B };

// Branded types for better type safety
export type Address = Branded<string, 'Address'>;
export type ChainId = Branded<number, 'ChainId'>;
export type TransactionHash = Branded<string, 'TransactionHash'>;
export type RobotId = Branded<string, 'RobotId'>;
export type ActionId = Branded<string, 'ActionId'>;

/**
 * Result type for better error handling (inspired by Rust's Result)
 */
export type Result<T, E = Error> = 
  | { success: true; data: T }
  | { success: false; error: E };

/**
 * Optional type with better semantics
 */
export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

/**
 * Network configuration with branded types
 */
export interface ModernNetworkConfig {
  readonly name: NonEmptyString<string>;
  readonly chainId: ChainId;
  readonly rpcUrl: NonEmptyString<string>;
  readonly blockExplorer?: NonEmptyString<string>;
  readonly nativeCurrency?: {
    readonly name: NonEmptyString<string>;
    readonly symbol: NonEmptyString<string>;
    readonly decimals: PositiveNumber<number>;
  };
}

/**
 * Robot configuration with strict typing
 */
export interface ModernRobotConfig {
  readonly type: 'ros2' | 'simulator' | 'custom';
  readonly connection: {
    readonly host?: NonEmptyString<string>;
    readonly port?: PositiveNumber<number>;
    readonly namespace?: NonEmptyString<string>;
    readonly domainId?: PositiveNumber<number>;
  };
  readonly capabilities: readonly RobotCapability[];
}

/**
 * Robot capability with strict typing
 */
export interface RobotCapability {
  readonly name: NonEmptyString<string>;
  readonly type: 'movement' | 'sensor' | 'actuator' | 'communication';
  readonly parameters?: Readonly<Record<NonEmptyString<string>, unknown>>;
}

/**
 * Sensor data with strict typing
 */
export interface SensorData {
  readonly timestamp: PositiveNumber<number>;
  readonly type: NonEmptyString<string>;
  readonly value: unknown;
  readonly unit?: NonEmptyString<string>;
  readonly metadata?: Readonly<Record<NonEmptyString<string>, unknown>>;
}

/**
 * Robot action with strict typing
 */
export interface RobotAction {
  readonly id: ActionId;
  readonly type: NonEmptyString<string>;
  readonly parameters: Readonly<Record<NonEmptyString<string>, unknown>>;
  readonly timestamp: PositiveNumber<number>;
  readonly status: 'pending' | 'executing' | 'completed' | 'failed';
  readonly result?: unknown;
  readonly blockchainTx?: TransactionHash;
}

/**
 * Wallet configuration with branded types
 */
export interface ModernWalletConfig {
  readonly address: Address;
  readonly privateKey?: NonEmptyString<string>;
  readonly mnemonic?: NonEmptyString<string>;
  readonly type: 'private_key' | 'mnemonic' | 'hardware';
}

/**
 * Async state management
 */
export type AsyncState<T> = 
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: Error };

/**
 * Event types with strict typing
 */
export interface SDKEvent {
  readonly type: NonEmptyString<string>;
  readonly data: unknown;
  readonly timestamp: PositiveNumber<number>;
}

export interface RobotEvent extends SDKEvent {
  readonly robotId: RobotId;
  readonly actionId?: ActionId;
}

export interface BlockchainEvent extends SDKEvent {
  readonly network: NonEmptyString<string>;
  readonly transactionHash?: TransactionHash;
  readonly blockNumber?: PositiveNumber<number>;
}

/**
 * Log entry with strict typing
 */
export interface LogEntry {
  readonly id: NonEmptyString<string>;
  readonly timestamp: PositiveNumber<number>;
  readonly level: 'debug' | 'info' | 'warn' | 'error';
  readonly message: NonEmptyString<string>;
  readonly data?: unknown;
  readonly robotId?: RobotId;
  readonly actionId?: ActionId;
}

/**
 * IPFS configuration with strict typing
 */
export interface ModernIPFSConfig {
  readonly apiUrl?: NonEmptyString<string>;
  readonly apiKey?: NonEmptyString<string>;
  readonly gatewayUrl?: NonEmptyString<string>;
  readonly pinningService?: NonEmptyString<string>;
  readonly pinningServiceToken?: NonEmptyString<string>;
}

/**
 * SDK configuration with strict typing
 */
export interface ModernSDKConfig {
  readonly networks: Readonly<Record<NonEmptyString<string>, ModernNetworkConfig>>;
  readonly robots: Readonly<Record<RobotId, ModernRobotConfig>>;
  readonly wallet: ModernWalletConfig;
  readonly ipfs?: ModernIPFSConfig;
  readonly logging: {
    readonly level: 'debug' | 'info' | 'warn' | 'error';
    readonly blockchain: boolean;
    readonly console: boolean;
  };
}

/**
 * Type guards for runtime type checking
 */
export const isNonEmptyString = (value: unknown): value is NonEmptyString<string> => 
  typeof value === 'string' && value.length > 0;

export const isPositiveNumber = (value: unknown): value is PositiveNumber<number> => 
  typeof value === 'number' && value > 0;

export const isAddress = (value: unknown): value is Address => 
  typeof value === 'string' && /^0x[a-fA-F0-9]{40}$/.test(value);

export const isChainId = (value: unknown): value is ChainId => 
  typeof value === 'number' && Number.isInteger(value) && value > 0;

export const isTransactionHash = (value: unknown): value is TransactionHash => 
  typeof value === 'string' && /^0x[a-fA-F0-9]{64}$/.test(value);

/**
 * Utility functions for type-safe operations
 */
export const createAddress = (value: string): Address => {
  if (!isAddress(value)) {
    throw new Error(`Invalid address: ${value}`);
  }
  return value as Address;
};

export const createChainId = (value: number): ChainId => {
  if (!isChainId(value)) {
    throw new Error(`Invalid chain ID: ${value}`);
  }
  return value as ChainId;
};

export const createTransactionHash = (value: string): TransactionHash => {
  if (!isTransactionHash(value)) {
    throw new Error(`Invalid transaction hash: ${value}`);
  }
  return value as TransactionHash;
};

export const createRobotId = (value: string): RobotId => {
  if (!isNonEmptyString(value)) {
    throw new Error(`Invalid robot ID: ${value}`);
  }
  return value as RobotId;
};

export const createActionId = (value: string): ActionId => {
  if (!isNonEmptyString(value)) {
    throw new Error(`Invalid action ID: ${value}`);
  }
  return value as ActionId;
};

/**
 * Result utility functions
 */
export const createSuccess = <T>(data: T): Result<T, never> => ({ success: true, data });
export const createError = <E>(error: E): Result<never, E> => ({ success: false, error });

export const isSuccess = <T, E>(result: Result<T, E>): result is { success: true; data: T } => 
  result.success;

export const isError = <T, E>(result: Result<T, E>): result is { success: false; error: E } => 
  !result.success;

/**
 * Async state utility functions
 */
export const createIdleState = <T>(): AsyncState<T> => ({ status: 'idle' });
export const createLoadingState = <T>(): AsyncState<T> => ({ status: 'loading' });
export const createSuccessState = <T>(data: T): AsyncState<T> => ({ status: 'success', data });
export const createErrorState = <T>(error: Error): AsyncState<T> => ({ status: 'error', error });
