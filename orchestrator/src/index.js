const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const config = require('./config/loader');
const logger = require('./utils/logger');
const authMiddleware = require('./middleware/auth');
const DeviceManager = require('./services/device-manager');
const CommandRouter = require('./services/command-router');
const IntentParser = require('./services/intent-parser');
const AuditLogger = require('./services/audit-logger');

class OrchestratorServer {
  constructor() {
    this.app = express();
    this.server = http.createServer(this.app);
    this.wss = new WebSocket.Server({ server: this.server });
    
    this.deviceManager = new DeviceManager();
    this.commandRouter = new CommandRouter(this.deviceManager);
    this.intentParser = new IntentParser();
    this.auditLogger = new AuditLogger();
    
    this.setupMiddleware();
    this.setupRoutes();
    this.setupWebSocket();
  }

  setupMiddleware() {
    this.app.use(helmet());
    this.app.use(cors());
    this.app.use(express.json());
    
    // Rate limiting
    const limiter = rateLimit({
      windowMs: config.rateLimit.windowMs,
      max: config.rateLimit.maxRequests,
      message: 'Too many requests from this IP'
    });
    this.app.use('/api/', limiter);
    
    // Logging
    this.app.use((req, res, next) => {
      logger.info(`${req.method} ${req.path}`, { ip: req.ip });
      next();
    });
  }

  setupRoutes() {
    // Health check
    this.app.get('/health', (req, res) => {
      res.json({ status: 'healthy', timestamp: Date.now() });
    });

    // Command execution endpoint
    this.app.post('/api/command', authMiddleware, async (req, res) => {
      try {
        const { deviceId, command, args } = req.body;
        
        if (!deviceId || !command) {
          return res.status(400).json({ error: 'deviceId and command required' });
        }

        const result = await this.commandRouter.executeCommand(deviceId, command, args, req.user);
        
        await this.auditLogger.log({
          user: req.user.id,
          deviceId,
          command,
          args,
          result: result.success ? 'success' : 'failure',
          timestamp: Date.now()
        });

        res.json(result);
      } catch (error) {
        logger.error('Command execution error:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Intent-based command (natural language)
    this.app.post('/api/intent', authMiddleware, async (req, res) => {
      try {
        const { text, deviceId } = req.body;
        
        if (!text) {
          return res.status(400).json({ error: 'text required' });
        }

        // Parse intent using LLM
        const intent = await this.intentParser.parse(text);
        
        if (!intent.command) {
          return res.json({ 
            success: false, 
            message: 'Could not understand the command',
            suggestions: intent.suggestions 
          });
        }

        // Execute the parsed command
        const targetDevice = deviceId || intent.deviceId;
        const result = await this.commandRouter.executeCommand(
          targetDevice,
          intent.command,
          intent.args,
          req.user
        );

        await this.auditLogger.log({
          user: req.user.id,
          deviceId: targetDevice,
          originalText: text,
          parsedCommand: intent.command,
          args: intent.args,
          result: result.success ? 'success' : 'failure',
          timestamp: Date.now()
        });

        res.json({
          ...result,
          intent: intent
        });
      } catch (error) {
        logger.error('Intent parsing error:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Get connected devices
    this.app.get('/api/devices', authMiddleware, (req, res) => {
      const devices = this.deviceManager.getDevices();
      res.json({ devices });
    });

    // Get device capabilities
    this.app.get('/api/devices/:deviceId/capabilities', authMiddleware, (req, res) => {
      const device = this.deviceManager.getDevice(req.params.deviceId);
      if (!device) {
        return res.status(404).json({ error: 'Device not found' });
      }
      res.json({ capabilities: device.capabilities });
    });

    // Get audit logs
    this.app.get('/api/audit', authMiddleware, async (req, res) => {
      try {
        const logs = await this.auditLogger.getLogs(req.query);
        res.json({ logs });
      } catch (error) {
        logger.error('Error fetching audit logs:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // Serve static UI files
    this.app.use(express.static('../ui/public'));
  }

  setupWebSocket() {
    this.wss.on('connection', (ws, req) => {
      logger.info('New WebSocket connection');

      let deviceId = null;
      let authenticated = false;

      ws.on('message', async (message) => {
        try {
          const data = JSON.parse(message.toString());

          // Handle authentication
          if (data.type === 'auth') {
            const result = await this.deviceManager.authenticateDevice(data.token);
            if (result.success) {
              deviceId = result.deviceId;
              authenticated = true;
              this.deviceManager.registerDevice(deviceId, ws, result.capabilities);
              ws.send(JSON.stringify({ 
                type: 'auth_success', 
                deviceId,
                capabilities: result.capabilities 
              }));
              logger.info(`Device ${deviceId} authenticated`);
            } else {
              ws.send(JSON.stringify({ type: 'auth_failed', reason: result.reason }));
              ws.close();
            }
            return;
          }

          if (!authenticated) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
            return;
          }

          // Handle heartbeat
          if (data.type === 'heartbeat') {
            this.deviceManager.updateHeartbeat(deviceId, data);
            ws.send(JSON.stringify({ type: 'heartbeat_ack', timestamp: Date.now() }));
            return;
          }

          // Handle command response
          if (data.type === 'command_response') {
            this.commandRouter.handleResponse(data);
            return;
          }

          // Handle device status update
          if (data.type === 'status') {
            this.deviceManager.updateStatus(deviceId, data.status);
            return;
          }

        } catch (error) {
          logger.error('WebSocket message error:', error);
          ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
        }
      });

      ws.on('close', () => {
        if (deviceId) {
          this.deviceManager.unregisterDevice(deviceId);
          logger.info(`Device ${deviceId} disconnected`);
        }
      });

      ws.on('error', (error) => {
        logger.error('WebSocket error:', error);
      });
    });
  }

  start() {
    const port = config.server.port;
    this.server.listen(port, config.server.host, () => {
      logger.info(`Jarvis Orchestrator running on ${config.server.host}:${port}`);
      logger.info(`WebSocket server running on port ${port}`);
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  }
}

// Start server
if (require.main === module) {
  const orchestrator = new OrchestratorServer();
  orchestrator.start();

  // Graceful shutdown
  process.on('SIGINT', () => {
    logger.info('Shutting down gracefully...');
    process.exit(0);
  });
}

module.exports = OrchestratorServer;
