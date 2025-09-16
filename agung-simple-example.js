/**
 * Simple Agung Testnet Example
 * This demonstrates the core functionality without complex TypeScript issues
 */

const { ethers } = require('ethers');

// Agung Network configuration
const AGUNG_NETWORK = {
  name: 'Agung Network',
  chainId: 9990,
  rpcUrl: 'https://wss-async.agung.peaq.network',
  blockExplorer: 'https://agung-testnet.subscan.io',
  nativeCurrency: {
    name: 'Agung',
    symbol: 'AGNG',
    decimals: 18
  }
};

async function agungTestnetDemo() {
  console.log('🌋 Agung Testnet Demo - Robotic Web3 SDK\n');

  try {
    // 1. Create a provider for Agung Network
    console.log('🔌 Connecting to Agung Network...');
    const provider = new ethers.JsonRpcProvider(AGUNG_NETWORK.rpcUrl);
    
    // Test connection
    const network = await provider.getNetwork();
    console.log(`✅ Connected to: ${network.name} (Chain ID: ${network.chainId})\n`);

    // 2. Create a wallet
    console.log('💰 Creating wallet...');
    const wallet = ethers.Wallet.createRandom();
    console.log(`✅ Wallet created: ${wallet.address}\n`);

    // 3. Connect wallet to provider
    const connectedWallet = wallet.connect(provider);
    console.log('🔗 Wallet connected to Agung Testnet\n');

    // 4. Check balance
    try {
      const balance = await connectedWallet.getBalance();
      const balanceInAgung = ethers.formatEther(balance);
      console.log(`💰 Balance: ${balanceInAgung} AGNG\n`);
    } catch (error) {
      console.log('⚠️  Could not get balance (expected if no tokens)\n');
    }

    // 5. Get latest block info
    try {
      const blockNumber = await provider.getBlockNumber();
      const latestBlock = await provider.getBlock(blockNumber);
      console.log(`📊 Latest Block: ${blockNumber}`);
      console.log(`⏰ Block Time: ${new Date(latestBlock.timestamp * 1000).toISOString()}\n`);
    } catch (error) {
      console.log('⚠️  Could not get block info\n');
    }

    // 6. Simulate robot actions
    console.log('🤖 Simulating Robot Actions:');
    
    const robotActions = [
      { type: 'move_forward', distance: 2.0, speed: 1.0 },
      { type: 'rotate', angle: 90, speed: 1.0 },
      { type: 'get_sensor_data', sensorType: 'laser' }
    ];

    for (const action of robotActions) {
      console.log(`  🚀 Executing: ${action.type}`);
      
      // Simulate action execution time
      await new Promise(resolve => setTimeout(resolve, 500));
      
      console.log(`  ✅ Completed: ${JSON.stringify(action)}\n`);
    }

    // 7. Create a simple logging contract (simulation)
    console.log('📝 Smart Contract Integration Demo:');
    
    // Example contract ABI for robot logging
    const robotLoggerABI = [
      "function logAction(string robotId, string actionType, string parameters, string result, bool success) public",
      "event ActionLogged(uint256 indexed logId, string indexed robotId, string actionType, bool success)"
    ];

    console.log('📄 Contract ABI loaded for RobotLogger');
    console.log('💡 To deploy this contract, you would need:');
    console.log('   1. Contract bytecode');
    console.log('   2. Some AGUNG tokens for gas fees');
    console.log('   3. Deploy using: contractFactory.deploy()\n');

    // 8. Simulate data logging
    console.log('📊 Data Logging Simulation:');
    
    const logData = {
      robotId: 'agung_robot_001',
      actions: robotActions,
      timestamp: Date.now(),
      network: 'agung_testnet',
      blockNumber: await provider.getBlockNumber()
    };

    console.log('📝 Log Entry:', JSON.stringify(logData, null, 2));
    console.log('\n💾 In a real implementation, this data would be:');
    console.log('   - Stored on IPFS for decentralized storage');
    console.log('   - Logged to smart contracts on Agung Testnet');
    console.log('   - Indexed for easy retrieval\n');

    // 9. Network statistics
    console.log('📈 Agung Network Statistics:');
    console.log(`   Chain ID: ${AGUNG_NETWORK.chainId}`);
    console.log(`   RPC URL: ${AGUNG_NETWORK.rpcUrl}`);
    console.log(`   Block Explorer: ${AGUNG_NETWORK.blockExplorer}`);
    console.log(`   Native Currency: ${AGUNG_NETWORK.nativeCurrency.symbol}\n`);

    console.log('✅ Agung Testnet demo completed successfully!');
    console.log('\n🚀 Next Steps:');
    console.log('   1. Get test AGUNG tokens from faucet');
    console.log('   2. Deploy RobotLogger smart contract');
    console.log('   3. Connect real robot hardware');
    console.log('   4. Start logging robot actions on-chain!');

  } catch (error) {
    console.error('❌ Demo failed:', error.message);
    console.log('\n💡 This is expected if Agung Testnet is not available');
    console.log('   The demo shows how the integration would work');
  }
}

// Run the demo
if (require.main === module) {
  agungTestnetDemo().catch(console.error);
}

module.exports = { agungTestnetDemo, AGUNG_NETWORK };
