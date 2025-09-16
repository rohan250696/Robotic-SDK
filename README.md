# Robotic Web3 SDK

A comprehensive TypeScript SDK for connecting robotics to Web3 blockchain networks. This SDK enables robots to interact with smart contracts, store data on IPFS, and participate in decentralized robotic ecosystems.

## 🌟 Features

- **Multi-Blockchain Support**: Connect to Ethereum, Polygon, and custom networks
- **Robot Abstraction**: Unified interface for ROS 2, simulators, and custom robots
- **Smart Contract Integration**: Deploy, call, and interact with contracts
- **Decentralized Storage**: IPFS integration for storing robot data
- **Wallet Management**: Create, import, and manage wallets
- **Event System**: Real-time event handling for robot and blockchain events
- **Comprehensive Logging**: Console, blockchain, and IPFS logging
- **TypeScript Support**: Full type safety and IntelliSense support

## 🚀 Quick Start

### Installation

```bash
npm install robotic-web3-sdk
```

### Basic Usage

```typescript
import { RoboticWeb3SDK } from 'robotic-web3-sdk';

async function main() {
  // Initialize SDK
  const sdk = new RoboticWeb3SDK({
    logging: {
      level: 'info',
      blockchain: true,
      console: true
    }
  });

  await sdk.initialize();

  // Create wallet
  const { address } = sdk.createWallet();
  console.log('Wallet created:', address);

  // Connect to network
  await sdk.connectToNetwork('sepolia');

  // Create and connect robot
  await sdk.createRobot('my_robot', {
    type: 'simulator',
    connection: { host: 'localhost' },
    capabilities: []
  });

  await sdk.connectRobot('my_robot');

  // Execute robot action
  const result = await sdk.executeRobotAction('my_robot', {
    type: 'move_forward',
    parameters: { distance: 2.0, speed: 1.0 }
  });

  console.log('Action completed:', result);

  // Get sensor data
  const sensorData = await sdk.getRobotSensorData('my_robot');
  console.log('Sensor data:', sensorData);

  // Upload to IPFS
  const ipfsResult = await sdk.uploadToIPFS({
    robotId: 'my_robot',
    action: result,
    sensorData,
    timestamp: Date.now()
  });

  console.log('Data uploaded to IPFS:', ipfsResult.url);

  // Cleanup
  await sdk.cleanup();
}

main().catch(console.error);
```

### Agung Testnet Integration

The SDK includes built-in support for Agung Testnet, a custom testnet perfect for development and testing:

```typescript
import { RoboticWeb3SDK } from 'robotic-web3-sdk';

async function agungTestnetExample() {
  const sdk = new RoboticWeb3SDK();
  await sdk.initialize();

  // Agung Testnet is pre-configured
  await sdk.connectToNetwork('agungTestnet');
  
  // Create wallet and get test tokens
  sdk.createWallet();
  
  // Your robot operations on Agung Testnet
  await sdk.createRobot('robot1', { type: 'simulator' });
  await sdk.connectRobot('robot1');
  
  // Execute actions and log to blockchain
  const result = await sdk.executeRobotAction('robot1', {
    type: 'move_forward',
    parameters: { distance: 2.0, speed: 1.0 }
  });
  
  console.log('Action completed on Agung Testnet:', result);
}
```

**Agung Testnet Details:**
- **Chain ID**: 9990
- **Native Currency**: AGUNG
- **RPC URL**: `https://wss-async.agung.peaq.network`
- **Block Explorer**: `https://agung-testnet.subscan.io`

## 📚 Documentation

### Core Components

#### 1. Network Management

```typescript
import { NetworkManager } from 'robotic-web3-sdk';

const networkManager = new NetworkManager();

// Add custom network
networkManager.addNetwork('custom', {
  name: 'Custom Network',
  chainId: 12345,
  rpcUrl: 'https://custom-rpc.com',
  blockExplorer: 'https://custom-explorer.com'
});

// Connect to network
await networkManager.connectToNetwork('ethereum');
```

#### 2. Wallet Management

```typescript
import { WalletManager } from 'robotic-web3-sdk';

const walletManager = new WalletManager();

// Create new wallet
const { wallet, config } = walletManager.createWallet();

// Import existing wallet
const { wallet: importedWallet } = walletManager.importWallet('0x...');

// Create from mnemonic
const { wallet: mnemonicWallet } = walletManager.createWalletFromMnemonic(
  'word1 word2 word3...'
);
```

#### 3. Robot Management

```typescript
import { RobotManager } from 'robotic-web3-sdk';

const robotManager = new RobotManager();

// Create ROS 2 robot
const ros2Robot = await robotManager.createRobot('ros2_bot', {
  type: 'ros2',
  connection: {
    host: '192.168.1.100',
    namespace: '/robot1',
    domainId: 0
  },
  capabilities: []
});

// Create simulator robot
const simRobot = await robotManager.createRobot('sim_bot', {
  type: 'simulator',
  connection: {
    host: 'localhost',
    namespace: '/simulator'
  },
  capabilities: []
});

// Execute action
const action = await ros2Robot.executeAction({
  id: 'action_1',
  type: 'move_forward',
  parameters: { distance: 1.0, speed: 0.5 },
  timestamp: Date.now(),
  status: 'pending'
});
```

#### 4. Smart Contract Integration

```typescript
import { ContractManager } from 'robotic-web3-sdk';

const contractManager = new ContractManager(networkManager);

// Deploy contract
const { contract, address } = await contractManager.deployContract(
  contractABI,
  contractBytecode,
  constructorArgs
);

// Call contract function
const result = await contractManager.callContractFunction(
  contractAddress,
  contractABI,
  'functionName',
  args
);

// Send transaction
const tx = await contractManager.sendTransaction(
  contractAddress,
  contractABI,
  'functionName',
  args,
  value,
  gasLimit
);
```

#### 5. IPFS Integration

```typescript
import { IPFSManager } from 'robotic-web3-sdk';

const ipfsManager = new IPFSManager({
  gateway: 'https://ipfs.io/ipfs/',
  apiUrl: 'http://localhost:5001'
});

await ipfsManager.initialize();

// Upload data
const result = await ipfsManager.uploadJSON({
  robotId: 'robot1',
  sensorData: [...],
  timestamp: Date.now()
});

// Download data
const data = await ipfsManager.downloadJSON(result.hash);
```

### Smart Contracts

The SDK includes example smart contracts for common robotic use cases:

#### RobotLogger Contract

Logs robot actions and sensor data on-chain:

```solidity
// Register robot
robotLogger.registerRobot("robot_1");

// Log action
robotLogger.logAction(
  "robot_1",
  "move_forward",
  '{"distance": 2.0, "speed": 1.0}',
  '{"completed": true}',
  true,
  "QmIPFSHash..."
);
```

#### RobotMarketplace Contract

Enables trading of robot services:

```solidity
// Create service
marketplace.createService(
  "robot_1",
  ServiceType.TASK_EXECUTION,
  "Pick and place operations",
  1000000000000000000, // 1 ETH per task
  "per_task",
  "QmMetadataHash..."
);

// Create order
marketplace.createOrder{value: 1 ether}(serviceId, 1);
```

### Configuration

Create a `robotic-web3-config.json` file:

```json
{
  "networks": {
    "ethereum": {
      "name": "Ethereum Mainnet",
      "chainId": 1,
      "rpcUrl": "https://mainnet.infura.io/v3/YOUR_PROJECT_ID",
      "blockExplorer": "https://etherscan.io"
    },
    "sepolia": {
      "name": "Ethereum Sepolia Testnet",
      "chainId": 11155111,
      "rpcUrl": "https://sepolia.infura.io/v3/YOUR_PROJECT_ID",
      "blockExplorer": "https://sepolia.etherscan.io"
    }
  },
  "robots": {
    "simulator": {
      "type": "simulator",
      "connection": {
        "host": "localhost",
        "namespace": "/simulator"
      },
      "capabilities": []
    }
  },
  "wallet": {
    "address": "0x...",
    "type": "private_key"
  },
  "ipfs": {
    "gateway": "https://ipfs.io/ipfs/",
    "apiUrl": "http://localhost:5001"
  },
  "logging": {
    "level": "info",
    "blockchain": false,
    "console": true
  }
}
```

### Environment Variables

Set up environment variables for sensitive data:

```bash
# Blockchain
AGUNG_TESTNET_RPC_URL=https://wss-async.agung.peaq.network
ETHEREUM_RPC_URL=https://mainnet.infura.io/v3/YOUR_PROJECT_ID
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_PROJECT_ID

# Wallet
PRIVATE_KEY=your_private_key_here
WALLET_ADDRESS=your_wallet_address_here

# IPFS
IPFS_GATEWAY_URL=https://ipfs.io/ipfs/
IPFS_API_URL=http://localhost:5001

# Logging
LOG_LEVEL=info
LOG_TO_BLOCKCHAIN=true
```

## 🔧 Development

### Prerequisites

- Node.js 16+
- TypeScript
- ROS 2 (for ROS 2 robot support)
- IPFS node (for decentralized storage)

### Building

```bash
# Install dependencies
npm install

# Build the project
npm run build

# Run tests
npm test

# Run linting
npm run lint
```

### Running Examples

```bash
# Run basic usage example
npm run dev examples/basic-usage.ts

# Run smart contract example
npm run dev examples/smart-contract-example.ts
```

## 🤖 Robot Support

### ROS 2 Integration

For ROS 2 robots, install the required dependencies:

```bash
# Install ROS 2
sudo apt install ros-humble-desktop

# Install rclnodejs
npm install rclnodejs
```

### Simulator

The SDK includes a built-in simulator for testing without hardware:

```typescript
const robot = new SimulatorRobot({
  type: 'simulator',
  connection: { host: 'localhost' },
  capabilities: []
});
```

### Custom Robots

Implement the `RobotInterface` for custom robot types:

```typescript
import { RobotInterface } from 'robotic-web3-sdk';

class CustomRobot extends RobotInterface {
  protected async connect(): Promise<void> {
    // Custom connection logic
  }

  protected async performAction(action: RobotAction): Promise<any> {
    // Custom action execution
  }

  // Implement other required methods...
}
```

## 📊 Event System

The SDK provides a comprehensive event system:

```typescript
const eventEmitter = sdk.getEventEmitter();

// Subscribe to events
eventEmitter.on('robot:action_completed', (event) => {
  console.log('Action completed:', event.data);
});

eventEmitter.on('blockchain:transaction_sent', (event) => {
  console.log('Transaction sent:', event.data);
});

// Wait for specific events
const event = await eventEmitter.waitForEvent('robot:action_completed', 30000);
```

## 🔒 Security Considerations

- **Private Keys**: Never commit private keys to version control
- **Network Security**: Use secure RPC endpoints
- **Robot Safety**: Implement proper safety checks for robot actions
- **Smart Contracts**: Audit contracts before deployment to mainnet
- **IPFS**: Be aware that IPFS data is public by default

## 🐛 Troubleshooting

### Common Issues

1. **ROS 2 Connection Failed**
   - Ensure ROS 2 is properly installed
   - Check network connectivity
   - Verify ROS_DOMAIN_ID settings

2. **IPFS Upload Failed**
   - Ensure IPFS node is running
   - Check IPFS configuration
   - Verify network connectivity

3. **Blockchain Transaction Failed**
   - Check wallet balance
   - Verify network connection
   - Ensure sufficient gas limit

### Debug Mode

Enable debug logging for detailed information:

```typescript
const sdk = new RoboticWeb3SDK({
  logging: {
    level: 'debug',
    console: true
  }
});
```

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🤝 Contributing

Contributions are welcome! Please read our [Contributing Guide](CONTRIBUTING.md) for details.

## 📞 Support

- GitHub Issues: [Report bugs or request features](https://github.com/your-org/robotic-web3-sdk/issues)
- Documentation: [Full API documentation](https://docs.robotic-web3-sdk.com)
- Discord: [Join our community](https://discord.gg/robotic-web3)

## 🗺️ Roadmap

- [ ] Hardware wallet support
- [ ] More robot platforms (Arduino, Raspberry Pi)
- [ ] Advanced smart contract templates
- [ ] Mobile app integration
- [ ] Cloud deployment tools
- [ ] Analytics dashboard
- [ ] Multi-signature wallet support
- [ ] Cross-chain compatibility

---

Built with ❤️ for the decentralized robotics community.
