/**
 * Jarvis Next Gen Orchestrator - Main Server
 * Production-grade mTLS WebSocket server with capability enforcement
 */

import https from 'https';
import { readFileSync } from 'fs';
import { WebSocketServer } from 'ws';
import { config } from './config/loader.js';
import { DeviceRegistry } from './storage/database.js';
import { AuditLogger } from './storage/audit.js';
import { PairingManager } from './services/pairing.js';
import { WebSocketHandler } from './services/ws-handler.js';
import { CommandRouter } from './services/command-router.js';

class JarvisOrchestrator {
  private registry: DeviceRegistry;
  private audit: AuditLogger;
  private pairing: PairingManager;
  private router: CommandRouter;
  private wsHandler: WebSocketHandler;
  private server: https.Server;
  private wss: WebSocketServer;

  constructor() {
    console.log('🤖 Starting Jarvis Next Gen Orchestrator...');

    // Initialize storage
    this.registry = new DeviceRegistry(config.database.path, config.database.encryptionKey);
    this.audit = new AuditLogger(config.audit.logPath, config.audit.hmacSecret, config.audit.rotationSizeMB);

    // Initialize services
    this.pairing = new PairingManager(this.registry, this.audit);
    this.router = new CommandRouter(this.registry, this.audit);
    this.wsHandler = new WebSocketHandler(this.registry, this.audit, this.router);

    // Create HTTPS server
    this.server = this.createHTTPSServer();

    // Create WebSocket server
    this.wss = new WebSocketServer({ 
      server: this.server,
      path: '/ws'
    });

    // Setup WebSocket handling
    this.wss.on('connection', (ws, req) => {
      this.wsHandler.handleConnection(ws, req);
    });

    // Setup HTTP routes
    this.setupRoutes();

    // Cleanup tasks
    setInterval(() => {
      this.pairing.cleanupExpiredTokens();
    }, 60000); // Every minute

    console.log('✅ Orchestrator initialized');
  }

  /**
   * Create HTTPS server with mTLS
   */
  private createHTTPSServer(): https.Server {
    const options = {
      key: readFileSync(config.tls.keyPath),
      cert: readFileSync(config.tls.certPath),
      ca: readFileSync(config.tls.caPath),
      requestCert: config.tls.requestCert,
      rejectUnauthorized: config.tls.rejectUnauthorized,
    };

    return https.createServer(options, (req, res) => {
      this.handleHTTPRequest(req, res);
    });
  }

  /**
   * Setup HTTP routes
   */
  private setupRoutes(): void {
    // Routes are handled in handleHTTPRequest
  }

  /**
   * Handle HTTP requests
   */
  private async handleHTTPRequest(
    req: https.IncomingMessage,
    res: https.ServerResponse
  ): Promise<void> {
    const url = req.url || '/';
    const method = req.method || 'GET';

    // CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    try {
      // Health check
      if (url === '/' && method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ 
          status: 'ok', 
          service: 'jarvis-orchestrator',
          version: '2.0.0',
        }));
        return;
      }

      // Generate pairing QR
      if (url === '/api/pairing/qr' && method === 'POST') {
        const { token, qrCode, qrData } = await this.pairing.generatePairingQR();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ token, qrCode, qrData }));
        return;
      }

      // Pair device
      if (url.startsWith('/api/pairing/pair/') && method === 'POST') {
        const token = url.split('/').pop() || '';
        const body = await this.readBody(req);
        const request = JSON.parse(body);
        
        const response = await this.pairing.pairDevice(token, request);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(response));
        return;
      }

      // List devices
      if (url === '/api/devices' && method === 'GET') {
        const devices = this.registry.getAllDevices().map(d => ({
          id: d.id,
          name: d.name,
          capabilities: d.capabilities,
          sensitiveCapabilities: d.sensitiveCapabilities,
          isOnline: d.isOnline,
          lastSeen: d.lastSeen,
        }));
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ devices }));
        return;
      }

      // Send command
      if (url === '/api/command' && method === 'POST') {
        const body = await this.readBody(req);
        const { deviceId, command, args } = JSON.parse(body);
        
        const result = await this.router.routeCommand(deviceId, command, args);
        
        // If doesn't require confirmation, send immediately
        if (!result.requiresConfirmation) {
          const cmd = this.router.getPendingCommand(result.commandId);
          if (cmd) {
            await this.wsHandler.sendCommand(deviceId, cmd);
          }
        } else {
          // Request confirmation
          const cmd = this.router.getPendingCommand(result.commandId);
          if (cmd) {
            await this.wsHandler.requestConfirmation(deviceId, cmd);
          }
        }
        
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
        return;
      }

      // Get audit log
      if (url.startsWith('/api/audit') && method === 'GET') {
        const params = new URLSearchParams(url.split('?')[1] || '');
        const filters: any = {};
        
        if (params.has('deviceId')) filters.deviceId = params.get('deviceId');
        if (params.has('limit')) filters.limit = parseInt(params.get('limit') || '100');
        
        const entries = this.audit.getEntries(filters);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ entries }));
        return;
      }

      // Verify audit chain
      if (url === '/api/audit/verify' && method === 'GET') {
        const result = this.audit.verifyChain();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
        return;
      }

      // Get command definitions
      if (url === '/api/commands' && method === 'GET') {
        const definitions = this.router.getCommandDefinitions();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ commands: definitions }));
        return;
      }

      // Not found
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Not found' }));

    } catch (error: any) {
      console.error('HTTP request error:', error);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: error.message }));
    }
  }

  /**
   * Read request body
   */
  private readBody(req: https.IncomingMessage): Promise<string> {
    return new Promise((resolve, reject) => {
      let body = '';
      req.on('data', chunk => { body += chunk.toString(); });
      req.on('end', () => resolve(body));
      req.on('error', reject);
    });
  }

  /**
   * Start server
   */
  start(): void {
    this.server.listen(config.port, config.host, () => {
      console.log(`\n🚀 Jarvis Orchestrator running:`);
      console.log(`   HTTPS API: https://${config.host}:${config.port}`);
      console.log(`   WebSocket: wss://${config.host}:${config.port}/ws`);
      console.log(`\n📋 Configuration:`);
      console.log(`   Database: ${config.database.path}`);
      console.log(`   Audit Log: ${config.audit.logPath}`);
      console.log(`   TLS Cert: ${config.tls.certPath}`);
      console.log(`\n✨ Ready for pairing!\n`);
    });
  }

  /**
   * Shutdown server
   */
  shutdown(): void {
    console.log('\n🛑 Shutting down...');
    this.wsHandler.destroy();
    this.wss.close();
    this.server.close();
    this.registry.close();
    console.log('✅ Shutdown complete\n');
  }
}

// Start server
const orchestrator = new JarvisOrchestrator();
orchestrator.start();

// Graceful shutdown
process.on('SIGINT', () => {
  orchestrator.shutdown();
  process.exit(0);
});

process.on('SIGTERM', () => {
  orchestrator.shutdown();
  process.exit(0);
});

export { JarvisOrchestrator };
