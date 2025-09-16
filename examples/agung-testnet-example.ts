import { RoboticWeb3SDK } from '../src/RoboticWeb3SDK';
import { ViemNetworkManager } from '../src/blockchain/ViemNetworkManager';
import { agungTestnet } from 'viem/chains';

/**
 * Example demonstrating how to use the Agung Testnet with the Robotic Web3 SDK
 * This example shows how to:
 * 1. Connect to Agung Testnet
 * 2. Create a wallet and get test tokens
 * 3. Deploy and interact with smart contracts
 * 4. Execute robot actions and log them on-chain
 */

async function agungTestnetExample() {
  console.log('🌋 Starting Agung Testnet Example...\n');

  // 1. Initialize the SDK with Agung Testnet configuration
  const sdk = new RoboticWeb3SDK({
    logging: {
      level: 'info',
      blockchain: true,
      console: true
    }
  });

  await sdk.initialize();
  console.log('✅ SDK initialized successfully\n');

  // 2. Add Agung Testnet configuration
  const agungConfig = {
    name: 'Agung Testnet',
    chainId: agungTestnet.id,
    rpcUrl: agungTestnet.rpcUrls.default.http[0],
    blockExplorer: agungTestnet.blockExplorers?.default?.url,
    nativeCurrency: {
      name: agungTestnet.nativeCurrency.name,
      symbol: agungTestnet.nativeCurrency.symbol,
      decimals: agungTestnet.nativeCurrency.decimals
    }
  };

  sdk.addNetwork('agungTestnet', agungConfig);
  console.log('🌋 Added Agung Testnet configuration\n');

  // 3. Connect to Agung Testnet
  try {
    await sdk.connectToNetwork('agungTestnet');
    console.log('🌋 Connected to Agung Testnet successfully\n');
  } catch (error) {
    console.error('❌ Failed to connect to Agung Testnet:', error);
    console.log('💡 Make sure you have test AGUNG tokens in your wallet\n');
    return;
  }

  // 4. Create or import a wallet
  let walletAddress: string;
  try {
    // Try to import an existing wallet first
    const privateKey = process.env.PRIVATE_KEY;
    if (privateKey) {
      const { address } = sdk.importWallet(privateKey);
      walletAddress = address;
      console.log(`💰 Imported wallet: ${address}\n`);
    } else {
      const { address } = sdk.createWallet();
      walletAddress = address;
      console.log(`💰 Created new wallet: ${address}\n`);
      console.log('💡 Add some test AGUNG tokens to this wallet to continue\n');
    }
  } catch (error) {
    console.error('❌ Wallet creation/import failed:', error);
    return;
  }

  // 5. Check wallet balance
  try {
    const balance = await sdk.getWalletBalance();
    console.log(`💰 Wallet balance: ${balance} AGUNG\n`);
  } catch (error) {
    console.error('❌ Failed to get wallet balance:', error);
  }

  // 6. Create a simulator robot
  const robotId = 'agung_robot';
  try {
    await sdk.createRobot(robotId, {
      type: 'simulator',
      connection: {
        host: 'localhost',
        namespace: '/agung_robot'
      },
      capabilities: []
    });

    await sdk.connectRobot(robotId);
    console.log(`🤖 Robot ${robotId} created and connected\n`);
  } catch (error) {
    console.error('❌ Failed to create robot:', error);
    return;
  }

  // 7. Execute robot actions and log them
  console.log('🚀 Executing robot actions on Agung Testnet...\n');

  try {
    // Move forward action
    const moveResult = await sdk.executeRobotAction(robotId, {
      type: 'move_forward',
      parameters: { distance: 1.5, speed: 1.0 }
    });
    console.log('📍 Move forward completed:', moveResult.result);

    // Rotate action
    const rotateResult = await sdk.executeRobotAction(robotId, {
      type: 'rotate',
      parameters: { angle: 90, speed: 1.0 }
    });
    console.log('🔄 Rotate completed:', rotateResult.result);

    // Get sensor data
    const sensorData = await sdk.getRobotSensorData(robotId);
    console.log('📊 Sensor data collected:', sensorData.length, 'data points');

  } catch (error) {
    console.error('❌ Robot action failed:', error);
  }

  // 8. Upload robot data to IPFS (if configured)
  try {
    const robotData = {
      robotId,
      actions: ['move_forward', 'rotate'],
      sensorData: await sdk.getRobotSensorData(robotId),
      timestamp: Date.now(),
      network: 'agungTestnet'
    };

    const ipfsResult = await sdk.uploadToIPFS(robotData);
    console.log('📤 Robot data uploaded to IPFS:', ipfsResult.url);
  } catch (error) {
    console.log('⚠️  IPFS not configured, skipping upload');
  }

  // 9. Example smart contract interaction (if you have the contract deployed)
  try {
    console.log('\n🔗 Smart Contract Interaction Example:');
    
    // Example contract ABI (RobotLogger)
    const robotLoggerABI = [
      {
        "inputs": [{"internalType": "string", "name": "robotId", "type": "string"}],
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

    // If you have a deployed contract address, uncomment these lines:
    /*
    const contractAddress = '0x...'; // Your deployed contract address
    
    // Register robot
    const registerTx = await sdk.sendContractTransaction(
      contractAddress,
      robotLoggerABI,
      'registerRobot',
      [robotId]
    );
    console.log('📝 Robot registered, tx:', registerTx.hash);

    // Log action
    const logTx = await sdk.sendContractTransaction(
      contractAddress,
      robotLoggerABI,
      'logAction',
      [
        robotId,
        'move_forward',
        JSON.stringify({ distance: 1.5, speed: 1.0 }),
        JSON.stringify({ completed: true, newPosition: { x: 1.5, y: 0 } }),
        true,
        'QmExampleIPFSHash...'
      ]
    );
    console.log('📝 Action logged, tx:', logTx.hash);
    */
    
    console.log('💡 Deploy a RobotLogger contract to enable on-chain logging');
    
  } catch (error) {
    console.error('❌ Smart contract interaction failed:', error);
  }

  // 10. Get final status
  const status = sdk.getStatus();
  console.log('\n📋 Final Status:');
  console.log('  Network:', status.networks);
  console.log('  Robots:', status.robots);
  console.log('  Wallet:', status.wallet);
  console.log('  IPFS:', status.ipfs ? 'Configured' : 'Not configured');

  // 11. Cleanup
  await sdk.cleanup();
  console.log('\n✅ Agung Testnet example completed successfully!');
}

/**
 * Example showing how to use ViemNetworkManager directly with Agung Testnet
 */
async function viemDirectExample() {
  console.log('\n🔧 Viem Direct Example with Agung Testnet...\n');

  const viemManager = new ViemNetworkManager();

  try {
    // Connect to Agung Testnet
    await viemManager.connectToNetwork('agungTestnet');
    console.log('🌋 Connected to Agung Testnet via Viem\n');

    // Get network info
    const networkInfo = await viemManager.getNetworkInfo();
    console.log('📊 Network Info:');
    console.log('  Chain ID:', networkInfo.chainId);
    console.log('  Block Number:', networkInfo.blockNumber);
    console.log('  Gas Price:', networkInfo.gasPrice.toString(), 'wei');

    // Get latest block
    const latestBlock = await viemManager.getLatestBlockNumber();
    console.log('  Latest Block:', latestBlock);

    // Check connection status
    const isConnected = await viemManager.isConnected();
    console.log('  Connected:', isConnected);

  } catch (error) {
    console.error('❌ Viem direct example failed:', error);
  }
}

// Run examples
async function runAgungExamples() {
  try {
    await agungTestnetExample();
    await viemDirectExample();
  } catch (error) {
    console.error('❌ Example failed:', error);
  }
}

// Export for use in other files
export {
  agungTestnetExample,
  viemDirectExample,
  runAgungExamples
};

// Run if this file is executed directly
if (require.main === module) {
  runAgungExamples();
}
