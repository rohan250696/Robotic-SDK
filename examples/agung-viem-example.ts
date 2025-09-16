import { createPublicClient, createWalletClient, http, webSocket } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { agungTestnet } from '../src/blockchain/agungChain';

/**
 * Example demonstrating how to use Agung Network with Viem
 * This shows direct Viem integration for advanced users
 */

async function agungViemExample() {
  console.log('🌋 Agung Network Viem Example\n');

  try {
    // 1. Create a public client for Agung Network
    console.log('🔌 Creating public client for Agung Network...');
    const publicClient = createPublicClient({
      chain: agungTestnet,
      transport: http(agungTestnet.rpcUrls.default.http[0])
    });

    // 2. Test connection
    console.log('📡 Testing connection...');
    const chainId = await publicClient.getChainId();
    const blockNumber = await publicClient.getBlockNumber();
    
    console.log(`✅ Connected to Agung Network`);
    console.log(`   Chain ID: ${chainId}`);
    console.log(`   Latest Block: ${blockNumber}\n`);

    // 3. Create a wallet client (for transactions)
    console.log('💰 Creating wallet client...');
    const account = privateKeyToAccount('0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef' as `0x${string}`);
    
    const walletClient = createWalletClient({
      account,
      chain: agungTestnet,
      transport: http(agungTestnet.rpcUrls.default.http[0])
    });

    console.log(`✅ Wallet created: ${account.address}\n`);

    // 4. Get account balance
    console.log('💰 Checking account balance...');
    const balance = await publicClient.getBalance({
      address: account.address
    });

    const balanceInAGNG = Number(balance) / Math.pow(10, agungTestnet.nativeCurrency.decimals);
    console.log(`   Balance: ${balanceInAGNG} ${agungTestnet.nativeCurrency.symbol}\n`);

    // 5. Get network information
    console.log('📊 Network Information:');
    console.log(`   Name: ${agungTestnet.name}`);
    console.log(`   Chain ID: ${agungTestnet.id}`);
    console.log(`   Testnet: ${agungTestnet.testnet}`);
    console.log(`   Native Currency: ${agungTestnet.nativeCurrency.symbol}`);
    console.log(`   Block Explorer: ${agungTestnet.blockExplorers.default.url}\n`);

    // 6. Simulate robot data logging
    console.log('🤖 Simulating Robot Data Logging:');
    
    const robotData = {
      robotId: 'agung_robot_001',
      action: 'move_forward',
      parameters: { distance: 2.0, speed: 1.0 },
      result: { completed: true, newPosition: { x: 2, y: 0 } },
      timestamp: Date.now(),
      blockNumber: Number(blockNumber)
    };

    console.log('📝 Robot Action Data:', JSON.stringify(robotData, null, 2));
    console.log('\n💡 In a real implementation, this data would be:');
    console.log('   1. Stored on IPFS for decentralized storage');
    console.log('   2. Logged to a smart contract on Agung Network');
    console.log('   3. Indexed by the block explorer\n');

    // 7. Example of getting block information
    console.log('📦 Latest Block Information:');
    const latestBlock = await publicClient.getBlock({
      blockNumber: blockNumber
    });

    console.log(`   Block Number: ${latestBlock.number}`);
    console.log(`   Block Hash: ${latestBlock.hash}`);
    console.log(`   Timestamp: ${new Date(Number(latestBlock.timestamp) * 1000).toISOString()}`);
    console.log(`   Transaction Count: ${latestBlock.transactions.length}\n`);

    // 8. Example of estimating gas
    console.log('⛽ Gas Estimation Example:');
    try {
      // This would be for a real contract call
      const gasEstimate = await publicClient.estimateGas({
        account: account.address,
        to: '0x0000000000000000000000000000000000000000' as `0x${string}`,
        value: 0n,
        data: '0x' as `0x${string}`
      });
      console.log(`   Estimated Gas: ${gasEstimate.toString()}\n`);
    } catch (error) {
      console.log('   Gas estimation failed (expected for invalid call)\n');
    }

    // 9. WebSocket connection example
    console.log('🌐 WebSocket Connection Example:');
    try {
      const wsClient = createPublicClient({
        chain: agungTestnet,
        transport: webSocket(agungTestnet.rpcUrls.default.webSocket[0])
      });

      console.log('✅ WebSocket client created successfully');
      console.log('💡 Use WebSocket for real-time block and transaction monitoring\n');
    } catch (error) {
      console.log('⚠️  WebSocket connection failed (expected if not available)\n');
    }

    // 10. Contract interaction example (simulation)
    console.log('📄 Smart Contract Interaction Example:');
    
    // Example ABI for robot logging contract
    const robotLoggerABI = [
      {
        "inputs": [
          {"internalType": "string", "name": "robotId", "type": "string"},
          {"internalType": "string", "name": "actionType", "type": "string"},
          {"internalType": "string", "name": "parameters", "type": "string"},
          {"internalType": "string", "name": "result", "type": "string"},
          {"internalType": "bool", "name": "success", "type": "bool"}
        ],
        "name": "logAction",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
      }
    ] as const;

    console.log('📋 Contract ABI loaded for RobotLogger');
    console.log('💡 To interact with a deployed contract:');
    console.log('   1. Deploy RobotLogger contract to Agung Network');
    console.log('   2. Use contract address and ABI');
    console.log('   3. Call contract functions using walletClient.writeContract()\n');

    console.log('✅ Agung Network Viem example completed successfully!');

  } catch (error: any) {
    console.error('❌ Example failed:', error.message);
    console.log('\n💡 This is expected if Agung Network is not available');
    console.log('   The example shows how the integration would work');
  }
}

/**
 * Example showing how to use the Agung chain in the SDK
 */
async function agungSDKExample() {
  console.log('\n🔧 Agung Network SDK Integration Example\n');

  try {
    // Import SDK components
    const { RoboticWeb3SDK } = await import('../src/RoboticWeb3SDK');
    const { agungTestnet } = await import('../src/blockchain/agungChain');

    console.log('📦 SDK Components loaded');
    console.log(`🌋 Agung Chain ID: ${agungTestnet.id}`);
    console.log(`🔗 RPC URL: ${agungTestnet.rpcUrls.default.http[0]}\n`);

    // Initialize SDK
    const sdk = new RoboticWeb3SDK({
      logging: {
        level: 'info',
        blockchain: false,
        console: true
      }
    });

    await sdk.initialize();
    console.log('✅ SDK initialized with Agung Network support\n');

    // Show available networks
    const networks = sdk.getAvailableNetworks();
    console.log('📡 Available Networks:');
    Object.keys(networks).forEach(key => {
      const network = networks[key];
      console.log(`   ${key}: ${network.name} (Chain ID: ${network.chainId})`);
    });

    await sdk.cleanup();
    console.log('\n✅ SDK example completed successfully!');

  } catch (error: any) {
    console.error('❌ SDK example failed:', error.message);
  }
}

// Run examples
async function runAgungViemExamples() {
  try {
    await agungViemExample();
    await agungSDKExample();
  } catch (error) {
    console.error('❌ Examples failed:', error);
  }
}

// Export for use in other files
export {
  agungViemExample,
  agungSDKExample,
  runAgungViemExamples
};

// Run if this file is executed directly
if (require.main === module) {
  runAgungViemExamples();
}
