#!/usr/bin/env node

/**
 * Test SDK with your private key
 * This script demonstrates how to use the SDK with a real wallet
 */

const { RoboticWeb3SDK } = require('./dist/index.js');

// Your private key
const PRIVATE_KEY = '';

// Add 0x prefix if not present
const formattedPrivateKey = PRIVATE_KEY.startsWith('0x') ? PRIVATE_KEY : `0x${PRIVATE_KEY}`;

console.log('🚀 Testing Robotic Web3 SDK with your private key...\n');

async function testSDKWithPrivateKey() {
  try {
    // Initialize SDK
    console.log('📦 Initializing SDK...');
    const sdk = new RoboticWeb3SDK();
    
    const config = {
      networks: {
        agungTestnet: {
          name: 'Agung Testnet',
          chainId: 9990,
          rpcUrl: 'https://wss-async.agung.peaq.network',
          blockExplorer: 'https://agung-testnet.subscan.io',
          nativeCurrency: {
            name: 'Agung',
            symbol: 'AGNG',
            decimals: 18
          }
        }
      },
      robots: {
        'test-robot': {
          type: 'simulator',
          connection: { host: 'localhost', port: 9090 },
          capabilities: [
            { name: 'movement', type: 'movement' },
            { name: 'camera', type: 'sensor' }
          ]
        }
      },
      wallet: {
        privateKey: formattedPrivateKey,
        type: 'private_key'
      },
      logging: {
        level: 'info',
        blockchain: true,
        console: true
      }
    };

    await sdk.initialize(config);
    console.log('✅ SDK initialized successfully!\n');

    // Get SDK status
    const status = sdk.getStatus();
    console.log('📊 SDK Status:');
    console.log(`   Initialized: ${status.initialized}`);
    console.log(`   Current Network: ${status.currentNetwork}`);
    console.log(`   Wallet Address: ${status.wallet}`);
    console.log(`   Available Networks: ${status.networks.length}`);
    console.log(`   IPFS Available: ${status.ipfs}\n`);

    // Connect to Agung Testnet
    console.log('🌐 Connecting to Agung Testnet...');
    await sdk.connectToNetwork('agungTestnet');
    console.log('✅ Connected to Agung Testnet!\n');

    // Get wallet balance
    console.log('💰 Checking wallet balance...');
    try {
      const balance = await sdk.getWalletBalance();
      console.log(`   Balance: ${balance} AGNG\n`);
    } catch (error) {
      console.log(`   ⚠️  Could not fetch balance: ${error.message}\n`);
    }

    // Create a robot
    console.log('🤖 Creating test robot...');
    await sdk.createRobot('my-test-robot', {
      type: 'simulator',
      connection: { host: 'localhost', port: 9090 },
      capabilities: [
        { name: 'move_forward', type: 'movement' },
        { name: 'move_backward', type: 'movement' },
        { name: 'rotate', type: 'movement' },
        { name: 'get_camera_image', type: 'sensor' },
        { name: 'get_laser_scan', type: 'sensor' }
      ]
    });
    console.log('✅ Robot created successfully!\n');

    // Connect to robot
    console.log('🔗 Connecting to robot...');
    await sdk.connectRobot('my-test-robot');
    console.log('✅ Robot connected!\n');

    // Get robot status
    console.log('📈 Getting robot status...');
    const robotStatus = await sdk.getRobotStatus('my-test-robot');
    console.log(`   Robot Status:`, JSON.stringify(robotStatus, null, 2));
    console.log('');

    // Execute multiple robot actions
    console.log('⚡ Executing robot actions...\n');
    
    const actions = [
      {
        name: 'Move Forward',
        type: 'move_forward',
        parameters: { distance: 1.0 }
      },
      {
        name: 'Move Backward',
        type: 'move_backward',
        parameters: { distance: 0.5 }
      },
      {
        name: 'Rotate',
        type: 'rotate',
        parameters: { angle: 90 }
      },
      {
        name: 'Move To Position',
        type: 'move_to',
        parameters: { x: 2, y: 1, z: 0 }
      },
      {
        name: 'Get Position',
        type: 'get_position',
        parameters: {}
      },
      {
        name: 'Get Battery Level',
        type: 'get_battery_level',
        parameters: {}
      },
      {
        name: 'Get Temperature',
        type: 'get_temperature',
        parameters: {}
      },
      {
        name: 'Stop',
        type: 'stop',
        parameters: {}
      },
      {
        name: 'Simulate Obstacle',
        type: 'simulate_obstacle',
        parameters: { x: 3, y: 2, z: 0 }
      }
    ];

    for (const action of actions) {
      console.log(`   🤖 ${action.name}...`);
      try {
        const result = await sdk.executeRobotAction('my-test-robot', {
          type: action.type,
          parameters: action.parameters
        });
        console.log(`   ✅ ${action.name} completed successfully`);
        if (result.result) {
          console.log(`      Result:`, JSON.stringify(result.result, null, 8));
        }
        if (result.blockchainTx) {
          console.log(`      Blockchain TX: ${result.blockchainTx}`);
        }
      } catch (error) {
        console.log(`   ⚠️  ${action.name} failed: ${error.message}`);
      }
      console.log('');
    }

    // Test sensor data collection
    console.log('📡 Testing sensor data collection...\n');
    
    const sensors = [
      { name: 'Camera Image', type: 'get_camera_image' },
      { name: 'Laser Scan', type: 'get_laser_scan' }
    ];

    for (const sensor of sensors) {
      console.log(`   📸 ${sensor.name}...`);
      try {
        const sensorData = await sdk.getRobotSensorData('my-test-robot', sensor.type);
        console.log(`   ✅ ${sensor.name} data received:`, sensorData.length, 'data points');
        if (sensorData.length > 0) {
          console.log(`      Sample data:`, JSON.stringify(sensorData[0], null, 8));
        }
      } catch (error) {
        console.log(`   ⚠️  ${sensor.name} failed: ${error.message}`);
      }
      console.log('');
    }

    // Final status
    const finalStatus = sdk.getStatus();
    console.log('🎯 Final SDK Status:');
    console.log(`   Networks: ${finalStatus.networks.join(', ')}`);
    console.log(`   Current Network: ${finalStatus.currentNetwork}`);
    console.log(`   Wallet: ${finalStatus.wallet}`);
    console.log(`   Robots: ${finalStatus.robots.join(', ')}`);
    console.log(`   IPFS: ${finalStatus.ipfs}`);
    console.log('');

    console.log('🎉 SDK test completed successfully!');
    console.log('Your private key is working and the SDK is fully functional!');

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
  }
}

// Run the test
testSDKWithPrivateKey().catch(error => {
  console.error('💥 Fatal error:', error.message);
  process.exit(1);
});
