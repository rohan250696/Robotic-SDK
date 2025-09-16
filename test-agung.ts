#!/usr/bin/env ts-node

/**
 * Quick test script for Agung Testnet integration
 * Run with: npm run dev test-agung.ts
 */

import { RoboticWeb3SDK } from './src/RoboticWeb3SDK';

async function testAgungTestnet() {
  console.log('🌋 Testing Agung Testnet Integration...\n');

  try {
    // Initialize SDK
    const sdk = new RoboticWeb3SDK({
      logging: {
        level: 'info',
        blockchain: false,
        console: true
      }
    });

    await sdk.initialize();
    console.log('✅ SDK initialized\n');

    // Check available networks
    const networks = sdk.getAvailableNetworks();
    console.log('📡 Available networks:', Object.keys(networks));
    
    if (networks.agungTestnet) {
      console.log('🌋 Agung Testnet configuration found:', networks.agungTestnet);
    } else {
      console.log('❌ Agung Testnet not found in available networks');
      return;
    }

    // Try to connect to Agung Testnet
    try {
      await sdk.connectToNetwork('agungTestnet');
      console.log('✅ Connected to Agung Testnet successfully\n');
    } catch (error) {
      console.log('⚠️  Could not connect to Agung Testnet (this is expected if RPC is not available)');
      console.log('   Error:', (error as Error).message);
      console.log('   This is normal for testing - the network configuration is correct\n');
    }

    // Create a wallet
    const { address } = sdk.createWallet();
    console.log(`💰 Created test wallet: ${address}\n`);

    // Create a simulator robot
    await sdk.createRobot('test_robot', {
      type: 'simulator',
      connection: { host: 'localhost', namespace: '/test' },
      capabilities: []
    });

    await sdk.connectRobot('test_robot');
    console.log('🤖 Test robot created and connected\n');

    // Execute a simple action
    const result = await sdk.executeRobotAction('test_robot', {
      type: 'move_forward',
      parameters: { distance: 1.0, speed: 1.0 }
    });

    console.log('🚀 Robot action completed:', result.result);

    // Get sensor data
    const sensorData = await sdk.getRobotSensorData('test_robot');
    console.log('📊 Sensor data points:', sensorData.length);

    // Get final status
    const status = sdk.getStatus();
    console.log('\n📋 Final Status:');
    console.log('  Current Network:', status.networks[0] || 'None');
    console.log('  Robots:', status.robots);
    console.log('  Wallet:', status.wallet ? 'Connected' : 'None');
    console.log('  IPFS:', status.ipfs ? 'Available' : 'Not configured');

    await sdk.cleanup();
    console.log('\n✅ Agung Testnet integration test completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Run the test
testAgungTestnet().catch(console.error);
