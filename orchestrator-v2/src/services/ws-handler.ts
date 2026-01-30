/**
 * WebSocket connection handler
 */

import { WebSocket } from 'ws';
import { IncomingMessage } from 'http';
import { WSMessage, Command, CommandResponse } from '../types.js';
import { DeviceRegistry } from '../storage/database.js';
import { AuditLogger } from '../storage/audit.js';
import { CommandRouter } from './command-router.js';
import { getCertificateFingerprint } from '../utils/crypto.js';
import { config } from '../config/loader.js';

interface ConnectedDevice {
  deviceId: string;
  ws: WebSocket;
  lastHeartbeat: number;
}

export class WebSocketHandler {
  private registry: DeviceRegistry;
  private audit: AuditLogger;
  private router: CommandRouter;
  private connections: Map<string, ConnectedDevice> = new Map();
  private heartbeatInterval: NodeJS.Timeout;

  constructor(registry: DeviceRegistry, audit: AuditLogger, router: CommandRouter) {
    this.registry = registry;
    this.audit = audit;
    this.router = router;

    // Start heartbeat monitor
    this.heartbeatInterval = setInterval(() => this.checkHeartbeats(), config.heartbeat.intervalMs);
  }

  /**
   * Handle new WebSocket connection
   */
  async handleConnection(ws: WebSocket, req: IncomingMessage): Promise<void> {
    console.log('New WebSocket connection attempt');

    let deviceId: string | null = null;
    let authenticated = false;

    // Authenticate device via TLS certificate
    try {
      const cert = (req.socket as any).getPeerCertificate();
      if (!cert || !cert.fingerprint256) {
        throw new Error('No client certificate provided');
      }

      // Format fingerprint to match our format
      const fingerprint = 'sha256:' + cert.fingerprint256;

      // Look up device
      const device = this.registry.getDeviceByFingerprint(fingerprint);
      if (!device) {
        throw new Error('Unknown device certificate');
      }

      deviceId = device.id;
      authenticated = true;

      // Register connection
      this.connections.set(deviceId, {
        deviceId,
        ws,
        lastHeartbeat: Date.now(),
      });

      // Update device status
      this.registry.updateDeviceStatus(deviceId, true);

      // Log connection
      this.audit.log(deviceId, 'device_connected', { result: 'success' });

      console.log(`Device authenticated: ${device.name} (${deviceId})`);

      // Send auth success
      this.sendMessage(ws, {
        type: 'auth',
        timestamp: new Date().toISOString(),
        payload: { success: true, deviceId },
      });

    } catch (error) {
      console.error('Authentication failed:', error);
      
      this.sendMessage(ws, {
        type: 'error',
        timestamp: new Date().toISOString(),
        payload: { error: 'Authentication failed' },
      });

      ws.close();
      return;
    }

    // Handle messages
    ws.on('message', async (data: Buffer) => {
      try {
        const message: WSMessage = JSON.parse(data.toString());
        await this.handleMessage(deviceId!, ws, message);
      } catch (error) {
        console.error('Message handling error:', error);
        this.sendMessage(ws, {
          type: 'error',
          timestamp: new Date().toISOString(),
          payload: { error: 'Invalid message format' },
        });
      }
    });

    // Handle disconnection
    ws.on('close', () => {
      if (deviceId) {
        this.connections.delete(deviceId);
        this.registry.updateDeviceStatus(deviceId, false);
        this.audit.log(deviceId, 'device_disconnected', { result: 'success' });
        console.log(`Device disconnected: ${deviceId}`);
      }
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      if (deviceId) {
        this.audit.log(deviceId, 'websocket_error', { 
          error: error.message,
          result: 'failure',
        });
      }
    });
  }

  /**
   * Handle incoming message from device
   */
  private async handleMessage(deviceId: string, ws: WebSocket, message: WSMessage): Promise<void> {
    switch (message.type) {
      case 'heartbeat':
        this.handleHeartbeat(deviceId);
        break;

      case 'command_response':
        this.handleCommandResponse(deviceId, message);
        break;

      case 'status':
        this.handleStatusUpdate(deviceId, message);
        break;

      case 'confirmation_response':
        this.handleConfirmationResponse(deviceId, message);
        break;

      default:
        console.warn(`Unknown message type: ${message.type}`);
    }
  }

  /**
   * Handle heartbeat from device
   */
  private handleHeartbeat(deviceId: string): void {
    const connection = this.connections.get(deviceId);
    if (connection) {
      connection.lastHeartbeat = Date.now();
      this.registry.updateLastSeen(deviceId);
    }
  }

  /**
   * Handle command response from device
   */
  private handleCommandResponse(deviceId: string, message: WSMessage): void {
    const response: CommandResponse = message.payload;
    
    this.audit.log(deviceId, 'command_response', {
      command: 'response',
      args: { commandId: response.commandId },
      result: response.success ? 'success' : 'failure',
      error: response.error,
    });

    // Notify router (for pending command tracking)
    this.router.handleCommandResponse(deviceId, response);
  }

  /**
   * Handle status update from device
   */
  private handleStatusUpdate(deviceId: string, message: WSMessage): void {
    // Log status update
    this.audit.log(deviceId, 'status_update', {
      args: message.payload,
      result: 'success',
    });
  }

  /**
   * Handle confirmation response
   */
  private handleConfirmationResponse(deviceId: string, message: WSMessage): void {
    this.router.handleConfirmationResponse(deviceId, message.payload);
  }

  /**
   * Send command to device
   */
  async sendCommand(deviceId: string, command: Command): Promise<void> {
    const connection = this.connections.get(deviceId);
    if (!connection) {
      throw new Error('Device not connected');
    }

    this.sendMessage(connection.ws, {
      type: 'command',
      id: command.id,
      timestamp: new Date().toISOString(),
      payload: command,
    });

    this.audit.log(deviceId, 'command_sent', {
      command: command.command,
      args: command.args,
      result: 'pending',
    });
  }

  /**
   * Request confirmation from user
   */
  async requestConfirmation(deviceId: string, command: Command): Promise<void> {
    // In Phase 1, we'll simulate confirmation via console
    // In Phase 2, this will integrate with Electron UI
    
    console.log('\n=== CONFIRMATION REQUIRED ===');
    console.log(`Device: ${deviceId}`);
    console.log(`Command: ${command.command}`);
    console.log(`Args: ${JSON.stringify(command.args)}`);
    console.log('===========================\n');

    // For now, auto-approve after logging
    // TODO: Replace with actual UI confirmation in Phase 2
    setTimeout(() => {
      this.router.handleConfirmationResponse(deviceId, {
        commandId: command.id,
        approved: true,
      });
    }, 2000);
  }

  /**
   * Check for timed-out connections
   */
  private checkHeartbeats(): void {
    const now = Date.now();
    const timeout = config.heartbeat.timeoutMs;

    for (const [deviceId, connection] of this.connections.entries()) {
      if (now - connection.lastHeartbeat > timeout) {
        console.warn(`Device heartbeat timeout: ${deviceId}`);
        connection.ws.close();
        this.connections.delete(deviceId);
        this.registry.updateDeviceStatus(deviceId, false);
        this.audit.log(deviceId, 'heartbeat_timeout', { result: 'failure' });
      }
    }
  }

  /**
   * Send message to WebSocket client
   */
  private sendMessage(ws: WebSocket, message: WSMessage): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  /**
   * Get connected devices
   */
  getConnectedDevices(): string[] {
    return Array.from(this.connections.keys());
  }

  /**
   * Check if device is connected
   */
  isDeviceConnected(deviceId: string): boolean {
    return this.connections.has(deviceId);
  }

  /**
   * Cleanup
   */
  destroy(): void {
    clearInterval(this.heartbeatInterval);
    for (const connection of this.connections.values()) {
      connection.ws.close();
    }
    this.connections.clear();
  }
}
