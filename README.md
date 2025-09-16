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

## 🧪 Live Testing Results

The SDK has been successfully tested on Agung Testnet with **21 successful transactions** covering all major functionality:

### Test Summary
- **✅ Total Transactions**: 21
- **✅ Successful**: 21 (100% success rate)
- **❌ Failed**: 0
- **🤖 Robot ID**: `agung-test-robot-1758029260093`
- **🏦 Wallet**: `0xAdcCb6A49A8875A30306a321230538Ed708b660B`
- **⏰ Test Duration**: ~5 minutes

### Contract Integration

#### RobotLogger Contract (`0xF942c7A3d1De91DEc0Ac1f80a385F5b8BA853cb6`)

**Robot Registration:**
- `0xf98421d71ae450773536cb9a7cb86e43fe55f47be357180e4915a1421e43524b` - [View on Explorer](https://agung-testnet.subscan.io/extrinsic/0xf98421d71ae450773536cb9a7cb86e43fe55f47be357180e4915a1421e43524b)

**Robot Actions Logged:**
- `0x83f3579e6654f2b81fee8fbae764b65618b420ca3981ddfb011fd6acd7a374d0` - Move Forward - [View on Explorer](https://agung-testnet.subscan.io/extrinsic/0x83f3579e6654f2b81fee8fbae764b65618b420ca3981ddfb011fd6acd7a374d0)
- `0x747f4bad251519167ddaa062b1f8d9ba16f160530260f6a466f8cab6e850de02` - Move Backward - [View on Explorer](https://agung-testnet.subscan.io/extrinsic/0x747f4bad251519167ddaa062b1f8d9ba16f160530260f6a466f8cab6e850de02)
- `0x0af74cb42dc466abf24432bcf9512cc27c220cf6bec582a8ef1181c2502ac424` - Rotate Left - [View on Explorer](https://agung-testnet.subscan.io/extrinsic/0x0af74cb42dc466abf24432bcf9512cc27c220cf6bec582a8ef1181c2502ac424)
- `0x09c35390b56d9fd76dc2b148551115ba00e9db741f2bc54f2ca95117b2cb240e` - Move to Position - [View on Explorer](https://agung-testnet.subscan.io/extrinsic/0x09c35390b56d9fd76dc2b148551115ba00e9db741f2bc54f2ca95117b2cb240e)
- `0xf5a12ad6511c78c6420c0f4843debbbb6c3b1a908b80a43ad8b5c5be7bd06f90` - Get Position - [View on Explorer](https://agung-testnet.subscan.io/extrinsic/0xf5a12ad6511c78c6420c0f4843debbbb6c3b1a908b80a43ad8b5c5be7bd06f90)
- `0xd2303e290dbd8d560fd3a647350f816de284b56d24eb31d3fc80d558fef68e81` - Check Battery - [View on Explorer](https://agung-testnet.subscan.io/extrinsic/0xd2303e290dbd8d560fd3a647350f816de284b56d24eb31d3fc80d558fef68e81)
- `0x761a1c887597b04293a9423089fb7fe70b0986ff7474852972e17e12df0e9365` - Get Temperature - [View on Explorer](https://agung-testnet.subscan.io/extrinsic/0x761a1c887597b04293a9423089fb7fe70b0986ff7474852972e17e12df0e9365)
- `0x08361eba66b7108330275db83a05e70f4a0bae10e2c866af56826ab4c794fcf6` - Emergency Stop - [View on Explorer](https://agung-testnet.subscan.io/extrinsic/0x08361eba66b7108330275db83a05e70f4a0bae10e2c866af56826ab4c794fcf6)

#### RobotMarketplace Contract (`0xeE685065447d65F4cC43F62Cd521849fbb90A922`)

**Robot Registration:**
- `0xeb9fa4621c5cfdf2368936893f879b3cf92d2c61653c80ed265f2f4d2dd1b00a` - [View on Explorer](https://agung-testnet.subscan.io/extrinsic/0xeb9fa4621c5cfdf2368936893f879b3cf92d2c61653c80ed265f2f4d2dd1b00a)

**Service Creation:**
- `0xea3cc2cdbefb572c08e7baedd251265668265f4e08eb621cd121901dae7ca52f` - Movement Service - [View on Explorer](https://agung-testnet.subscan.io/extrinsic/0xea3cc2cdbefb572c08e7baedd251265668265f4e08eb621cd121901dae7ca52f)
Service - [View on Explorer](https://agung-testnet.subscan.io/extrinsic/0x3442c1e6a0b12912fdc88d5b569c42f897f45c8e50c7918b8692cc339e1a183a)
- `0x9963c210643693ad33a6aaab4e97528805d54760ef792ef7a570f32d57cbe114` - Task Execution Service - [View on Explorer](https://agung-testnet.subscan.io/extrinsic/0x9963c210643693ad33a6aaab4e97528805d54760ef792ef7a570f32d57cbe114)
- `0x990557ae788a4affd1ff979119ee13a61cc9c594e76eab6e5e00bad745a80081` - Monitoring Service - [View on Explorer](https://agung-testnet.subscan.io/extrinsic/0x990557ae788a4affd1ff979119ee13a61cc9c594e76eab6e5e00bad745a80081)
- `0x7bbf63e4b834e862b62c3b35f34bcc6d207968ab1f7f97cee38c624c5b35feb0` - Custom Service - [View on Explorer](https://agung-testnet.subscan.io/extrinsic/0x7bbf63e4b834e862b62c3b35f34bcc6d207968ab1f7f97cee38c624c5b35feb0)

**Backward Compatibility Test:**
- `0x3360acc6831d8205d1840f2317def06f48002b41fc8c9c546b05ff62a8814375` - Legacy listRobotOnMarketplace - [View on Explorer](https://agung-testnet.subscan.io/extrinsic/0x3360acc6831d8205d1840f2317def06f48002b41fc8c9c546b05ff62a8814375)

### Test Features Verified

✅ **Robot Management**
- Robot creation and connection
- Action execution with blockchain logging
- Sensor data collection
- Real-time status monitoring

✅ **Blockchain Integration**
- Smart contract deployment and interaction
- Transaction signing and broadcasting
- Event listening and processing
- Gas estimation and optimization

✅ **Marketplace Features**
- Robot service creation
- Service type enumeration (MOVEMENT, SENSOR_DATA, TASK_EXECUTION, MONITORING, CUSTOM)
- Price management in AGUNG tokens
- Backward compatibility support

✅ **Network Support**
- Agung Testnet integration
- Viem library compatibility
- Real transaction broadcasting
- Block explorer integration

### Running the Test

To run the complete test suite yourself:

```bash
# Build the project
npm run build

# Run the comprehensive test
node test-complete-agung-sdk.js
```

The test will:
1. Initialize the SDK with Agung Testnet
2. Create and register a robot
3. Execute 8 different robot actions with blockchain logging
4. Create 5 different marketplace services
5. Test backward compatibility features
6. Verify contract read functions
7. Generate a complete transaction log

All transactions are **real and verifiable** on the Agung Testnet block explorer!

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

The SDK integrates with deployed smart contracts on Agung Testnet:

#### RobotLogger Contract (`0xF942c7A3d1De91DEc0Ac1f80a385F5b8BA853cb6`)

Logs robot actions and sensor data on-chain:

```typescript
// Register robot
await sdk.registerRobotOnBlockchain("robot_1");

// Robot actions are automatically logged when executed
const result = await sdk.executeRobotAction("robot_1", {
  type: "move_forward",
  parameters: { distance: 2.0, speed: 1.0 }
});
// This automatically calls logAction with:
// - robotId: "robot_1"
// - actionType: "move_forward" 
// - parameters: '{"distance": 2.0, "speed": 1.0}'
// - result: '{"completed": true}'
// - success: true
// - ipfsHash: ""
```

**Available Functions:**
- `registerRobot(string robotId)` - Register a new robot
- `logAction(string robotId, string actionType, string parameters, string result, bool success, string ipfsHash)` - Log robot action
- `isRobotRegistered(string robotId)` - Check if robot is registered
- `getRobotOwner(string robotId)` - Get robot owner address
- `getTotalActions()` - Get total number of logged actions

#### RobotMarketplace Contract (`0xeE685065447d65F4cC43F62Cd521849fbb90A922`)

Enables trading of robot services:

```typescript
// Register robot on marketplace
await sdk.registerRobotOnMarketplace("robot_1");

// Create service
await sdk.createRobotServiceOnMarketplace(
  "robot_1",
  2, // ServiceType.TASK_EXECUTION
  "Pick and place operations",
  "1000000000000000000", // 1 AGUNG per task
  "per_task",
  "IPFS metadata hash..."
);

// Backward compatibility
await sdk.listRobotOnMarketplace(
  "robot_1",
  "1000000000000000000", // 1 AGUNG
  3600, // 1 hour duration
  "Service description"
);
```

**Service Types:**
- `0` - MOVEMENT
- `1` - SENSOR_DATA  
- `2` - TASK_EXECUTION
- `3` - MONITORING
- `4` - CUSTOM

**Available Functions:**
- `registerRobot(string robotId)` - Register robot for marketplace
- `createService(string robotId, uint8 serviceType, string description, uint256 pricePerUnit, string unit, string ipfsMetadata)` - Create service
- `getService(uint256 serviceId)` - Get service details
- `getServicesForRobot(string robotId)` - Get services for robot
- `getActiveServices()` - Get all active services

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
