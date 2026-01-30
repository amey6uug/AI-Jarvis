#!/usr/bin/env node
/**
 * Simple Pairing Simulator for Minimal Orchestrator
 * Simulates an Android agent connecting and executing commands
 */

import http from 'http';
import { WebSocket } from 'ws';
import { randomBytes } from 'crypto';

const ORCHESTRATOR_URL = process.argv[2] || 'http://localhost:8080';
const WS_URL = 'ws://localhost:8081';

console.log('🤖 Jarvis Pairing Simulation\n');
console.log(`📡 Orchestrator: ${ORCHESTRATOR_URL}\n`);

const deviceId = randomBytes(16).toString('hex');
const deviceName = `Test Device (Simulator)`;

/**
 * Step 1: Request pairing QR from orchestrator
 */
async function requestPairingQR() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📲 Step 1: Requesting pairing QR...\n');

  return new Promise((resolve, reject) => {
    const url = new URL('/api/pairing/qr', ORCHESTRATOR_URL);
    
    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      (res) => {
        let data = '';
        res.on('data', chunk => { data += chunk; });
        res.on('end', () => {
          if (res.statusCode === 200) {
            const response = JSON.parse(data);
            console.log('✅ QR generated successfully');
            console.log(`   Token: ${response.token.substring(0, 16)}...`);
            console.log(`   Expires in: ${response.expiresIn}s\n`);
            resolve(response);
          } else {
            reject(new Error(`Failed to get QR: ${res.statusCode}`));
          }
        });
      }
    );

    req.on('error', reject);
    req.write(JSON.stringify({}));
    req.end();
  });
}

/**
 * Step 2: Complete pairing (simulates scanning QR)
 */
async function completePairing(token) {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🔗 Step 2: Completing pairing...\n');

  return new Promise((resolve, reject) => {
    const url = new URL('/api/pairing/complete', ORCHESTRATOR_URL);
    
    const pairingData = JSON.stringify({
      token,
      deviceId,
      deviceName,
      publicKey: 'simulated-public-key-' + randomBytes(8).toString('hex')
    });

    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname,
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(pairingData)
        },
      },
      (res) => {
        let data = '';
        res.on('data', chunk => { data += chunk; });
        res.on('end', () => {
          if (res.statusCode === 200) {
            const response = JSON.parse(data);
            console.log('✅ Pairing completed successfully');
            console.log(`   Device ID: ${deviceId.substring(0, 16)}...`);
            console.log(`   Device Name: ${deviceName}\n`);
            resolve(response);
          } else {
            reject(new Error(`Pairing failed: ${res.statusCode} - ${data}`));
          }
        });
      }
    );

    req.on('error', reject);
    req.write(pairingData);
    req.end();
  });
}

/**
 * Step 3: Connect WebSocket and listen for commands
 */
function connectWebSocket() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🔌 Step 3: Connecting to WebSocket...\n');

  const ws = new WebSocket(WS_URL);
  let heartbeatInterval;

  ws.on('open', () => {
    console.log('✅ WebSocket connected\n');

    // Send initial pairing message
    ws.send(JSON.stringify({
      type: 'pair',
      deviceId,
      deviceName,
      timestamp: Date.now()
    }));

    // Start heartbeat
    heartbeatInterval = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          type: 'heartbeat',
          deviceId,
          timestamp: Date.now()
        }));
        process.stdout.write('💓 ');
      }
    }, 30000); // Every 30 seconds
  });

  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data.toString());

      if (message.type === 'pair_ack') {
        console.log('✅ Pairing acknowledged by server');
        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('🎯 Device is now ONLINE and ready for commands!');
        console.log('\n📝 Test commands:');
        console.log(`   curl -X POST http://localhost:8080/api/command/${deviceId} \\`);
        console.log(`        -H "Content-Type: application/json" \\`);
        console.log(`        -d '{"action":"open_url","args":{"url":"https://example.com"}}'`);
        console.log('\n   OR');
        console.log(`   curl -X POST http://localhost:8080/api/command/${deviceId} \\`);
        console.log(`        -H "Content-Type: application/json" \\`);
        console.log(`        -d '{"action":"notification","args":{"title":"Test","body":"Hello!"}}'`);
        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
      }

      else if (message.type === 'heartbeat_ack') {
        // Silent heartbeat ack
      }

      else if (message.type === 'command') {
        console.log(`\n📥 Command received: ${message.command}`);
        console.log(`   Command ID: ${message.id}`);
        console.log(`   Args:`, message.args);

        // Simulate command execution
        setTimeout(() => {
          const result = executeCommand(message.command, message.args);
          
          ws.send(JSON.stringify({
            type: 'ack',
            commandId: message.id,
            status: result.success ? 'success' : 'error',
            result: result.data,
            timestamp: Date.now()
          }));

          console.log(`✅ Command executed: ${message.command}`);
          if (result.data) {
            console.log(`   Result:`, result.data);
          }
        }, 500); // Simulate processing time
      }

    } catch (error) {
      console.error('Error processing message:', error.message);
    }
  });

  ws.on('close', () => {
    console.log('\n🔌 WebSocket disconnected');
    clearInterval(heartbeatInterval);
    process.exit(0);
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error.message);
    clearInterval(heartbeatInterval);
  });
}

/**
 * Simulate command execution
 */
function executeCommand(command, args) {
  switch (command) {
    case 'open_url':
      return {
        success: true,
        data: { url: args.url, opened: true }
      };

    case 'notification':
      return {
        success: true,
        data: { title: args.title, body: args.body, shown: true }
      };

    case 'clipboard_get':
      return {
        success: true,
        data: { content: 'Simulated clipboard content' }
      };

    case 'clipboard_set':
      return {
        success: true,
        data: { content: args.content, set: true }
      };

    case 'app_list':
      return {
        success: true,
        data: {
          apps: [
            { package: 'com.example.app1', name: 'App 1' },
            { package: 'com.example.app2', name: 'App 2' }
          ]
        }
      };

    case 'app_launch':
      return {
        success: true,
        data: { package: args.package, launched: true }
      };

    default:
      return {
        success: false,
        data: { error: `Unknown command: ${command}` }
      };
  }
}

/**
 * Main execution
 */
async function main() {
  try {
    // Step 1: Get pairing QR
    const qrResponse = await requestPairingQR();

    // Step 2: Complete pairing
    await completePairing(qrResponse.token);

    // Step 3: Connect WebSocket
    connectWebSocket();

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

main();
