#!/usr/bin/env node
/**
 * Pairing Simulation Tool
 * Simulates an Android agent connecting to the orchestrator
 * 
 * Usage: node pairing-sim.js [orchestrator-url]
 */

import https from 'https';
import { readFileSync } from 'fs';
import { WebSocket } from 'ws';
import { randomBytes } from 'crypto';

const ORCHESTRATOR_URL = process.argv[2] || 'https://localhost:8443';
const CA_CERT_PATH = '../orchestrator-v2/config/keys/ca.crt';
const CLIENT_CERT_PATH = '../orchestrator-v2/config/keys/client-template.crt';
const CLIENT_KEY_PATH = '../orchestrator-v2/config/keys/client-template.key';

console.log('🤖 Jarvis Pairing Simulation\n');
console.log(`📡 Orchestrator: ${ORCHESTRATOR_URL}\n`);

// Configure HTTPS agent with TLS
const agent = new https.Agent({
  ca: readFileSync(CA_CERT_PATH),
  rejectUnauthorized: false, // For self-signed certs
});

/**
 * Step 1: Request pairing QR from orchestrator
 */
async function requestPairingQR() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📲 Step 1: Requesting pairing QR...\n');

  return new Promise((resolve, reject) => {
    const req = https.request(
      `${ORCHESTRATOR_URL}/api/pairing/qr`,
      {
        method: 'POST',
        agent,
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
            console.log(`   Server: ${response.qrData.host}:${response.qrData.port}`);
            console.log(`   Fingerprint: ${response.qrData.serverFingerprint.substring(0, 30)}...`);
            console.log('');
            resolve(response);
          } else {
            reject(new Error(`QR request failed: ${res.statusCode} - ${data}`));
          }
        });
      }
    );

    req.on('error', reject);
    req.end();
  });
}

/**
 * Step 2: Pair device with orchestrator
 */
async function pairDevice(token) {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🔗 Step 2: Pairing device...\n');

  // Simulate device public key (in real Android, this comes from Keystore)
  const devicePublicKey = randomBytes(64).toString('hex');

  const pairingRequest = {
    deviceName: 'test-android-simulator',
    publicKey: devicePublicKey,
    capabilities: [
      'open_url',
      'notification',
      'screenshot',
      'camera_stream',
      'accessibility_actions',
      'clipboard',
      'remote_shell', // Sensitive
    ],
  };

  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(pairingRequest);
    const req = https.request(
      `${ORCHESTRATOR_URL}/api/pairing/pair/${token}`,
      {
        method: 'POST',
        agent,
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData),
        },
      },
      (res) => {
        let data = '';
        res.on('data', chunk => { data += chunk; });
        res.on('end', () => {
          if (res.statusCode === 200) {
            const response = JSON.parse(data);
            console.log('✅ Device paired successfully!');
            console.log(`   Device ID: ${response.deviceId}`);
            console.log(`   WebSocket URL: ${response.wsUrl}`);
            console.log('');
            resolve(response);
          } else {
            reject(new Error(`Pairing failed: ${res.statusCode} - ${data}`));
          }
        });
      }
    );

    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

/**
 * Step 3: Connect via WebSocket with client certificate
 */
async function connectWebSocket(pairingResponse) {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🔌 Step 3: Connecting via WebSocket...\n');

  const wsUrl = pairingResponse.wsUrl;
  
  // In real implementation, use the client cert/key from pairing response
  // For this simulation, we use the template cert
  const ws = new WebSocket(wsUrl, {
    ca: readFileSync(CA_CERT_PATH),
    cert: readFileSync(CLIENT_CERT_PATH),
    key: readFileSync(CLIENT_KEY_PATH),
    rejectUnauthorized: false,
  });

  return new Promise((resolve, reject) => {
    ws.on('open', () => {
      console.log('✅ WebSocket connected');
      console.log('');
    });

    ws.on('message', (data) => {
      const message = JSON.parse(data.toString());
      
      switch (message.type) {
        case 'auth':
          if (message.payload.success) {
            console.log('✅ Authenticated with orchestrator');
            console.log(`   Device ID: ${message.payload.deviceId}`);
            console.log('');
            resolve({ ws, deviceId: message.payload.deviceId });
          } else {
            reject(new Error('Authentication failed'));
          }
          break;

        case 'command':
          console.log(`📨 Command received: ${message.payload.command}`);
          console.log(`   Args: ${JSON.stringify(message.payload.args)}`);
          
          // Simulate command execution
          setTimeout(() => {
            const response = {
              type: 'command_response',
              timestamp: new Date().toISOString(),
              payload: {
                commandId: message.payload.id,
                success: true,
                output: `Simulated execution of ${message.payload.command}`,
                timestamp: new Date().toISOString(),
              },
            };
            ws.send(JSON.stringify(response));
            console.log('   ✅ Response sent\n');
          }, 500);
          break;

        case 'error':
          console.error(`❌ Error from server: ${message.payload.error}`);
          break;
      }
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error.message);
      reject(error);
    });

    ws.on('close', () => {
      console.log('🔌 WebSocket disconnected\n');
    });
  });
}

/**
 * Step 4: Send heartbeats
 */
function startHeartbeat(ws, deviceId) {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('💓 Step 4: Starting heartbeat (every 30s)...\n');

  const interval = setInterval(() => {
    if (ws.readyState === WebSocket.OPEN) {
      const heartbeat = {
        type: 'heartbeat',
        timestamp: new Date().toISOString(),
        payload: { deviceId },
      };
      ws.send(JSON.stringify(heartbeat));
      console.log('💓 Heartbeat sent');
    } else {
      clearInterval(interval);
    }
  }, 30000);

  return interval;
}

/**
 * Main simulation flow
 */
async function runSimulation() {
  try {
    // Step 1: Get pairing QR
    const qrResponse = await requestPairingQR();
    
    // Step 2: Pair device
    const pairingResponse = await pairDevice(qrResponse.token);
    
    // Step 3: Connect WebSocket
    const { ws, deviceId } = await connectWebSocket(pairingResponse);
    
    // Step 4: Heartbeat
    const heartbeatInterval = startHeartbeat(ws, deviceId);
    
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✨ Simulation running successfully!\n');
    console.log('📋 Test commands:');
    console.log(`   curl -X POST ${ORCHESTRATOR_URL}/api/command -k \\`);
    console.log(`     -H "Content-Type: application/json" \\`);
    console.log(`     -d '{"deviceId":"${deviceId}","command":"open_url","args":{"url":"https://example.com"}}'`);
    console.log('');
    console.log('Press Ctrl+C to stop...\n');

    // Keep alive
    process.on('SIGINT', () => {
      console.log('\n🛑 Stopping simulation...');
      clearInterval(heartbeatInterval);
      ws.close();
      process.exit(0);
    });

  } catch (error) {
    console.error('\n❌ Simulation failed:', error.message);
    process.exit(1);
  }
}

// Run simulation
runSimulation();
