#!/usr/bin/env node
/**
 * Minimal Jarvis Orchestrator for Testing
 * Simple HTTP + WebSocket server for testing pairing and commands
 */

import http from 'http';
import { WebSocketServer } from 'ws';
import { randomBytes } from 'crypto';

const HTTP_PORT = 8080;
const WS_PORT = 8081;

// In-memory storage
const pairingTokens = new Map(); // token -> { deviceId, timestamp }
const devices = new Map(); // deviceId -> { ws, name, lastSeen }

console.log('🚀 Minimal Jarvis Orchestrator Starting...\n');

// HTTP Server for pairing
const httpServer = http.createServer((req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // POST /api/pairing/qr - Generate pairing QR
  if (req.method === 'POST' && req.url === '/api/pairing/qr') {
    const token = randomBytes(32).toString('hex');
    pairingTokens.set(token, { timestamp: Date.now() });
    
    const response = {
      token,
      qrData: JSON.stringify({
        token,
        wsUrl: `ws://localhost:${WS_PORT}`,
        timestamp: Date.now()
      }),
      expiresIn: 300
    };
    
    console.log(`📲 Generated pairing QR, token: ${token.substring(0, 16)}...`);
    
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(response));
    return;
  }

  // POST /api/pairing/complete - Complete pairing
  if (req.method === 'POST' && req.url === '/api/pairing/complete') {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      try {
        const { token, deviceId, deviceName, publicKey } = JSON.parse(body);
        
        if (!pairingTokens.has(token)) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid or expired token' }));
          return;
        }

        pairingTokens.delete(token);
        console.log(`✅ Device paired: ${deviceName} (${deviceId.substring(0, 8)}...)`);
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
          success: true, 
          deviceId,
          message: 'Pairing successful'
        }));
      } catch (error) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid request body' }));
      }
    });
    return;
  }

  // GET /api/devices - List paired devices
  if (req.method === 'GET' && req.url === '/api/devices') {
    const deviceList = Array.from(devices.entries()).map(([id, info]) => ({
      id,
      name: info.name,
      status: (Date.now() - info.lastSeen < 60000) ? 'online' : 'offline',
      lastSeen: info.lastSeen
    }));
    
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ devices: deviceList }));
    return;
  }

  // POST /api/command - Send command to device
  if (req.method === 'POST' && req.url.startsWith('/api/command/')) {
    const deviceId = req.url.split('/').pop();
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      try {
        const command = JSON.parse(body);
        const device = devices.get(deviceId);
        
        if (!device || !device.ws) {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Device not found or offline' }));
          return;
        }

        // Send command to device
        const message = {
          type: 'command',
          id: randomBytes(16).toString('hex'),
          command: command.action,
          args: command.args || {},
          timestamp: Date.now()
        };

        device.ws.send(JSON.stringify(message));
        console.log(`📤 Command sent to ${device.name}: ${command.action}`);
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, commandId: message.id }));
      } catch (error) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid request body' }));
      }
    });
    return;
  }

  // 404
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

// WebSocket Server for device connections
const wss = new WebSocketServer({ port: WS_PORT });

wss.on('connection', (ws, req) => {
  let deviceId = null;
  let deviceName = 'Unknown Device';

  console.log('🔌 WebSocket connection received');

  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data.toString());

      // Handle pairing
      if (message.type === 'pair') {
        deviceId = message.deviceId;
        deviceName = message.deviceName || `Device ${deviceId.substring(0, 8)}`;
        
        devices.set(deviceId, { ws, name: deviceName, lastSeen: Date.now() });
        
        ws.send(JSON.stringify({
          type: 'pair_ack',
          success: true,
          timestamp: Date.now()
        }));
        
        console.log(`✅ Device connected: ${deviceName} (${deviceId.substring(0, 8)}...)`);
      }

      // Handle heartbeat
      else if (message.type === 'heartbeat') {
        if (deviceId && devices.has(deviceId)) {
          devices.get(deviceId).lastSeen = Date.now();
        }
        
        ws.send(JSON.stringify({
          type: 'heartbeat_ack',
          timestamp: Date.now()
        }));
      }

      // Handle command ACK
      else if (message.type === 'ack') {
        console.log(`📬 ACK received: ${message.commandId} - ${message.status}`);
        if (message.result) {
          console.log(`   Result:`, message.result);
        }
      }

      // Handle command NACK (error)
      else if (message.type === 'nack') {
        console.log(`❌ NACK received: ${message.commandId} - ${message.error}`);
      }

    } catch (error) {
      console.error('Error parsing WebSocket message:', error.message);
    }
  });

  ws.on('close', () => {
    if (deviceId && devices.has(deviceId)) {
      console.log(`🔌 Device disconnected: ${deviceName}`);
      devices.delete(deviceId);
    }
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error.message);
  });
});

httpServer.listen(HTTP_PORT, () => {
  console.log(`✅ HTTP Server listening on http://localhost:${HTTP_PORT}`);
  console.log(`✅ WebSocket Server listening on ws://localhost:${WS_PORT}`);
  console.log('');
  console.log('📋 Available endpoints:');
  console.log(`   POST http://localhost:${HTTP_PORT}/api/pairing/qr`);
  console.log(`   POST http://localhost:${HTTP_PORT}/api/pairing/complete`);
  console.log(`   GET  http://localhost:${HTTP_PORT}/api/devices`);
  console.log(`   POST http://localhost:${HTTP_PORT}/api/command/{deviceId}`);
  console.log('');
  console.log('🎮 Ready for pairing simulator!');
  console.log('   Run: node tools/pairing-sim.js http://localhost:8080');
  console.log('');
});
