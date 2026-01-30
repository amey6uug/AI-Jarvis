#!/usr/bin/env node
/**
 * Pairing Simulator - Lite Version
 * Tests agent pairing and command execution locally
 */

import http from 'http';
import { WebSocket, WebSocketServer } from 'ws';
import crypto from 'crypto';

const HTTP_PORT = 8080;
const WS_PORT = 8081;

console.log('🧪 Jarvis Pairing Test Harness\n');

// Mock storage
const tokens = new Map();
const devices = new Map();

// ============================================================================
//  HTTP SERVER (Pairing API)
// ============================================================================

const httpServer = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // Generate QR
  if (req.method === 'POST' && req.url === '/api/pairing/qr') {
    const token = crypto.randomBytes(32).toString('hex');
    tokens.set(token, { timestamp: Date.now() });
    
    console.log(`✅ Generated pairing token: ${token.substring(0, 16)}...`);
    
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      token,
      qrData: JSON.stringify({ token, wsUrl: `ws://localhost:${WS_PORT}` }),
      expiresIn: 300
    }));
    return;
  }

  // Complete pairing
  if (req.method === 'POST' && req.url === '/api/pairing/complete') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const { token, deviceId, deviceName } = JSON.parse(body);
        
        if (!tokens.has(token)) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid token' }));
          return;
        }

        tokens.delete(token);
        console.log(`✅ Device paired: ${deviceName} (${deviceId.substring(0, 8)}...)`);
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, deviceId }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // Get devices
  if (req.method === 'GET' && req.url === '/api/devices') {
    const deviceList = Array.from(devices.entries()).map(([id, info]) => ({
      id,
      name: info.name,
      status: info.ws ? 'online' : 'offline'
    }));
    
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ devices: deviceList }));
    return;
  }

  // Send command
  if (req.method === 'POST' && req.url.startsWith('/api/command/')) {
    const deviceId = req.url.split('/').pop();
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const command = JSON.parse(body);
        const device = devices.get(deviceId);
        
        if (!device || !device.ws) {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Device offline' }));
          return;
        }

        const message = {
          type: 'command',
          id: crypto.randomBytes(16).toString('hex'),
          command: command.action,
          args: command.args || {},
          timestamp: Date.now()
        };

        device.ws.send(JSON.stringify(message));
        console.log(`📤 Command sent: ${command.action}`);
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, commandId: message.id }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end('Not Found');
});

// ============================================================================
//  WEBSOCKET SERVER
// ============================================================================

const wss = new WebSocketServer({ port: WS_PORT });

wss.on('connection', (ws) => {
  let deviceId = null;

  console.log('🔌 WebSocket connection received');

  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data.toString());

      if (message.type === 'pair') {
        deviceId = message.deviceId;
        const deviceName = message.deviceName;
        
        devices.set(deviceId, { ws, name: deviceName });
        
        ws.send(JSON.stringify({
          type: 'pair_ack',
          success: true,
          timestamp: Date.now()
        }));
        
        console.log(`✅ Device connected: ${deviceName}`);
      }

      else if (message.type === 'heartbeat') {
        ws.send(JSON.stringify({
          type: 'heartbeat_ack',
          timestamp: Date.now()
        }));
        process.stdout.write('💓 ');
      }

      else if (message.type === 'ack') {
        console.log(`\n📬 ACK: ${message.commandId} - ${message.status}`);
        if (message.result) {
          console.log('   Result:', JSON.stringify(message.result, null, 2));
        }
      }

      else if (message.type === 'nack') {
        console.log(`\n❌ NACK: ${message.commandId} - ${message.error}`);
      }

    } catch (err) {
      console.error('Error:', err.message);
    }
  });

  ws.on('close', () => {
    if (deviceId) {
      console.log(`\n🔌 Device disconnected: ${devices.get(deviceId)?.name}`);
      devices.delete(deviceId);
    }
  });
});

// ============================================================================
//  START SERVERS
// ============================================================================

httpServer.listen(HTTP_PORT, () => {
  console.log(`✅ HTTP Server: http://localhost:${HTTP_PORT}`);
  console.log(`✅ WebSocket Server: ws://localhost:${WS_PORT}\n`);
  console.log('📋 Test Commands:\n');
  console.log('1. Start agent in another terminal:');
  console.log('   cd C:\\jarvis-laptop-agent');
  console.log('   npm start\n');
  console.log('2. Wait for agent to connect, then send test commands:\n');
  console.log('   # Open URL');
  console.log('   curl -X POST http://localhost:8080/api/command/<deviceId> \\');
  console.log('        -H "Content-Type: application/json" \\');
  console.log('        -d \'{"action":"open_url","args":{"url":"https://example.com"}}\'\n');
  console.log('   # Notification');
  console.log('   curl -X POST http://localhost:8080/api/command/<deviceId> \\');
  console.log('        -H "Content-Type: application/json" \\');
  console.log('        -d \'{"action":"notification","args":{"title":"Test","body":"Hello!"}}\'\n');
  console.log('   # System Info');
  console.log('   curl -X POST http://localhost:8080/api/command/<deviceId> \\');
  console.log('        -H "Content-Type: application/json" \\');
  console.log('        -d \'{"action":"system_info","args":{}}\'\n');
  console.log('   # Get device ID:');
  console.log('   curl http://localhost:8080/api/devices\n');
  console.log('═══════════════════════════════════════════════════════════════\n');
});
