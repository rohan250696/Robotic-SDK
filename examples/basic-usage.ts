import { RoboticWeb3SDK } from '../src/RoboticWeb3SDK';

/**
 * Basic usage example for the Robotic Web3 SDK
 * This example demonstrates how to:
 * 1. Initialize the SDK
 * 2. Connect to a blockchain network
 * 3. Set up a wallet
 * 4. Create and connect to a robot
 * 5. Execute robot actions
 * 6. Log data to blockchain and IPFS
 */

async function basicUsageExample() {
  console.log('🤖 Starting Robotic Web3 SDK Basic Usage Example...\n');

  // 1. Initialize the SDK
  const sdk = new RoboticWeb3SDK({
    logging: {
      level: 'info',
      blockchain: true,
      console: true
    }
  });

  await sdk.initialize();
  console.log('✅ SDK initialized successfully\n');

  // 2. Create a wallet
  const { address, config } = sdk.createWallet();
  console.log(`💰 Wallet created: ${address}\n`);

  // 3. Connect to Sepolia testnet
  try {
    await sdk.connectToNetwork('sepolia');
    console.log('🌐 Connected to Sepolia testnet\n');
  } catch (error) {
    console.log('⚠️  Could not connect to Sepolia, using localhost\n');
    await sdk.connectToNetwork('localhost');
  }

  // 4. Create a simulator robot
  const robotId = 'demo_robot';
  await sdk.createRobot(robotId, {
    type: 'simulator',
    connection: {
      host: 'localhost',
      namespace: '/demo'
    },
    capabilities: []
  });

  // 5. Connect to the robot
  await sdk.connectRobot(robotId);
  console.log(`🤖 Robot ${robotId} connected\n`);

  // 6. Execute robot actions
  console.log('🚀 Executing robot actions...\n');

  // Move forward
  const moveForwardResult = await sdk.executeRobotAction(robotId, {
    type: 'move_forward',
    parameters: { distance: 2.0, speed: 1.0 }
  });
  console.log('📍 Move forward result:', moveForwardResult.result);

  // Rotate
  const rotateResult = await sdk.executeRobotAction(robotId, {
    type: 'rotate',
    parameters: { angle: 90, speed: 1.0 }
  });
  console.log('🔄 Rotate result:', rotateResult.result);

  // Get sensor data
  const sensorData = await sdk.getRobotSensorData(robotId);
  console.log('📊 Sensor data:', sensorData);

  // 7. Get robot status
  const status = await sdk.getRobotStatus(robotId);
  console.log('📈 Robot status:', status);

  // 8. Upload data to IPFS (if configured)
  try {
    const ipfsResult = await sdk.uploadToIPFS({
      robotId,
      actions: [moveForwardResult, rotateResult],
      sensorData,
      timestamp: Date.now()
    });
    console.log('📤 Data uploaded to IPFS:', ipfsResult.url);
  } catch (error) {
    console.log('⚠️  IPFS not configured, skipping upload');
  }

  // 9. Get SDK status
  const sdkStatus = sdk.getStatus();
  console.log('📋 SDK Status:', sdkStatus);

  // 10. Cleanup
  await sdk.cleanup();
  console.log('🧹 Cleanup completed');

  console.log('\n✅ Basic usage example completed successfully!');
}

/**
 * Example with smart contract deployment
 */
async function smartContractExample() {
  console.log('\n🔗 Starting Smart Contract Example...\n');

  const sdk = new RoboticWeb3SDK();
  await sdk.initialize();

  // Create wallet and connect to network
  sdk.createWallet();
  await sdk.connectToNetwork('localhost'); // or 'sepolia' for testnet

  // RobotLogger contract ABI (simplified)
  const robotLoggerABI = [
    {
      "inputs": [
        {"internalType": "string", "name": "robotId", "type": "string"}
      ],
      "name": "registerRobot",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {"internalType": "string", "name": "robotId", "type": "string"},
        {"internalType": "string", "name": "actionType", "type": "string"},
        {"internalType": "string", "name": "parameters", "type": "string"},
        {"internalType": "string", "name": "result", "type": "string"},
        {"internalType": "bool", "name": "success", "type": "bool"},
        {"internalType": "string", "name": "ipfsHash", "type": "string"}
      ],
      "name": "logAction",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    }
  ];

  // Contract bytecode (you would get this from compilation)
  const robotLoggerBytecode = "0x608060405234801561001057600080fd5b50..."; // Truncated for example

  try {
    // Deploy the contract
    console.log('📄 Deploying RobotLogger contract...');
    const deploymentResult = await sdk.deployContract(
      robotLoggerABI,
      robotLoggerBytecode,
      [] // constructor arguments
    );
    
    console.log('✅ Contract deployed at:', deploymentResult.address);
    console.log('📝 Transaction hash:', deploymentResult.transaction.hash);

    // Register a robot
    console.log('\n🤖 Registering robot...');
    const registerTx = await sdk.sendContractTransaction(
      deploymentResult.address,
      robotLoggerABI,
      'registerRobot',
      ['demo_robot']
    );
    console.log('✅ Robot registered, tx:', registerTx.hash);

    // Log an action
    console.log('\n📝 Logging robot action...');
    const logTx = await sdk.sendContractTransaction(
      deploymentResult.address,
      robotLoggerABI,
      'logAction',
      [
        'demo_robot',
        'move_forward',
        JSON.stringify({ distance: 2.0, speed: 1.0 }),
        JSON.stringify({ completed: true, newPosition: { x: 2, y: 0 } }),
        true,
        'QmExampleIPFSHash...'
      ]
    );
    console.log('✅ Action logged, tx:', logTx.hash);

  } catch (error) {
    console.error('❌ Smart contract example failed:', error);
  }

  await sdk.cleanup();
  console.log('\n✅ Smart contract example completed!');
}

/**
 * Example with multiple robots
 */
async function multiRobotExample() {
  console.log('\n👥 Starting Multi-Robot Example...\n');

  const sdk = new RoboticWeb3SDK();
  await sdk.initialize();

  // Create multiple robots
  const robotIds = ['robot_1', 'robot_2', 'robot_3'];
  
  for (const robotId of robotIds) {
    await sdk.createRobot(robotId, {
      type: 'simulator',
      connection: { host: 'localhost', namespace: `/${robotId}` },
      capabilities: []
    });
    
    await sdk.connectRobot(robotId);
    console.log(`✅ ${robotId} connected`);
  }

  // Execute actions on all robots simultaneously
  const actionPromises = robotIds.map(async (robotId, index) => {
    const result = await sdk.executeRobotAction(robotId, {
      type: 'move_forward',
      parameters: { distance: 1.0 + index, speed: 1.0 }
    });
    return { robotId, result };
  });

  const results = await Promise.all(actionPromises);
  console.log('\n🚀 All robots completed their actions:');
  results.forEach(({ robotId, result }) => {
    console.log(`  ${robotId}: ${JSON.stringify(result.result)}`);
  });

  await sdk.cleanup();
  console.log('\n✅ Multi-robot example completed!');
}

// Run examples
async function runExamples() {
  try {
    await basicUsageExample();
    await smartContractExample();
    await multiRobotExample();
  } catch (error) {
    console.error('❌ Example failed:', error);
  }
}

// Export for use in other files
export {
  basicUsageExample,
  smartContractExample,
  multiRobotExample,
  runExamples
};

// Run if this file is executed directly
if (require.main === module) {
  runExamples();
}
