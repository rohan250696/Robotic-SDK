// Test setup file
import 'dotenv/config';

// Mock console methods to reduce noise in tests
const originalConsole = console;
global.console = {
  ...originalConsole,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'error'; // Reduce logging noise in tests

// Mock ethers.js for tests that don't need real blockchain connection
jest.mock('ethers', () => ({
  ethers: {
    JsonRpcProvider: jest.fn().mockImplementation(() => ({
      getBlockNumber: jest.fn().mockResolvedValue(1000),
      getNetwork: jest.fn().mockResolvedValue({ chainId: 31337n }),
      getFeeData: jest.fn().mockResolvedValue({ gasPrice: 20000000000n }),
      getBlock: jest.fn().mockResolvedValue({ timestamp: Date.now() }),
      getBalance: jest.fn().mockResolvedValue(1000000000000000000n),
      getTransaction: jest.fn().mockResolvedValue(null),
      getTransactionReceipt: jest.fn().mockResolvedValue(null),
      waitForTransaction: jest.fn().mockResolvedValue({
        hash: '0x123',
        blockNumber: 1000,
        gasUsed: '21000'
      })
    })),
    Wallet: jest.fn().mockImplementation(() => ({
      address: '0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6',
      privateKey: '0x1234567890abcdef',
      signMessage: jest.fn().mockResolvedValue('0xsigned'),
      signTransaction: jest.fn().mockResolvedValue('0xsigned'),
      sendTransaction: jest.fn().mockResolvedValue({
        hash: '0x123',
        wait: jest.fn().mockResolvedValue({
          hash: '0x123',
          blockNumber: 1000,
          gasUsed: '21000'
        })
      })
    })),
    ContractFactory: jest.fn().mockImplementation(() => ({
      deploy: jest.fn().mockResolvedValue({
        waitForDeployment: jest.fn().mockResolvedValue(true),
        getAddress: jest.fn().mockResolvedValue('0xContractAddress'),
        deploymentTransaction: jest.fn().mockReturnValue({
          hash: '0x123',
          from: '0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6',
          to: null,
          value: '0',
          gasPrice: '20000000000'
        })
      })
    })),
    Contract: jest.fn().mockImplementation(() => ({
      getDeployTransaction: jest.fn().mockReturnValue({}),
      [Symbol.asyncIterator]: jest.fn().mockResolvedValue([])
    })),
    HDNodeWallet: {
      fromMnemonic: jest.fn().mockReturnValue({
        privateKey: '0x1234567890abcdef'
      })
    },
    Mnemonic: {
      fromPhrase: jest.fn().mockReturnValue({}),
      fromEntropy: jest.fn().mockReturnValue({
        phrase: 'test test test test test test test test test test test junk'
      })
    },
    randomBytes: jest.fn().mockReturnValue(new Uint8Array(16))
  }
}));

// Mock IPFS client
jest.mock('ipfs-http-client', () => ({
  create: jest.fn().mockResolvedValue({
    version: jest.fn().mockResolvedValue({ version: '1.0.0' }),
    add: jest.fn().mockResolvedValue({
      cid: { toString: jest.fn().mockReturnValue('QmTestHash') },
      size: 100,
      path: 'test.json'
    }),
    cat: jest.fn().mockResolvedValue([]),
    files: {
      stat: jest.fn().mockResolvedValue({
        size: 100,
        type: 'file'
      })
    },
    ls: jest.fn().mockResolvedValue([]),
    pin: {
      add: jest.fn().mockResolvedValue(true),
      rm: jest.fn().mockResolvedValue(true),
      ls: jest.fn().mockResolvedValue([])
    }
  })
}));

// Mock rclnodejs for ROS 2 tests
jest.mock('rclnodejs', () => ({
  isInitialized: false,
  init: jest.fn().mockResolvedValue(true),
  createNode: jest.fn().mockReturnValue({
    createPublisher: jest.fn().mockReturnValue({
      publish: jest.fn()
    }),
    createSubscription: jest.fn().mockReturnValue({}),
    destroy: jest.fn()
  }),
  spin: jest.fn()
}));

// Global test utilities
global.testUtils = {
  createMockNetworkConfig: () => ({
    name: 'Test Network',
    chainId: 31337,
    rpcUrl: 'http://localhost:8545',
    blockExplorer: 'http://localhost:3000',
    nativeCurrency: {
      name: 'Test Ether',
      symbol: 'ETH',
      decimals: 18
    }
  }),
  
  createMockRobotConfig: () => ({
    type: 'simulator',
    connection: {
      host: 'localhost',
      port: 11311,
      namespace: '/test'
    },
    capabilities: []
  }),
  
  createMockWalletConfig: () => ({
    address: '0x742d35Cc6634C0532925a3b8D4C9db96C4b4d8b6',
    privateKey: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
    type: 'private_key'
  })
};

// Cleanup after each test
afterEach(() => {
  jest.clearAllMocks();
});
