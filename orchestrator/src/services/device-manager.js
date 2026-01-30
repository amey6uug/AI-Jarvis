const logger = require('../utils/logger');
const { verifyDeviceToken } = require('../middleware/auth');
const config = require('../config/loader');

class DeviceManager {
  constructor() {
    this.devices = new Map();
    this.heartbeats = new Map();
    this.startHeartbeatMonitor();
  }

  async authenticateDevice(token) {
    const result = verifyDeviceToken(token);
    if (!result.valid) {
      logger.warn('Device authentication failed:', result.reason);
      return { success: false, reason: result.reason };
    }

    return {
      success: true,
      deviceId: result.deviceId,
      capabilities: result.capabilities
    };
  }

  registerDevice(deviceId, ws, capabilities) {
    this.devices.set(deviceId, {
      id: deviceId,
      ws: ws,
      capabilities: capabilities || [],
      status: 'online',
      connectedAt: Date.now(),
      lastHeartbeat: Date.now()
    });

    logger.info(`Device registered: ${deviceId}`, { capabilities });
  }

  unregisterDevice(deviceId) {
    this.devices.delete(deviceId);
    this.heartbeats.delete(deviceId);
    logger.info(`Device unregistered: ${deviceId}`);
  }

  getDevice(deviceId) {
    return this.devices.get(deviceId);
  }

  getDevices() {
    return Array.from(this.devices.values()).map(device => ({
      id: device.id,
      capabilities: device.capabilities,
      status: device.status,
      connectedAt: device.connectedAt,
      lastHeartbeat: device.lastHeartbeat
    }));
  }

  updateHeartbeat(deviceId, data) {
    const device = this.devices.get(deviceId);
    if (device) {
      device.lastHeartbeat = Date.now();
      this.heartbeats.set(deviceId, data);
    }
  }

  updateStatus(deviceId, status) {
    const device = this.devices.get(deviceId);
    if (device) {
      device.status = status;
    }
  }

  sendCommand(deviceId, command) {
    const device = this.devices.get(deviceId);
    if (!device) {
      throw new Error(`Device ${deviceId} not found or offline`);
    }

    if (device.ws.readyState !== 1) { // WebSocket.OPEN
      throw new Error(`Device ${deviceId} connection not ready`);
    }

    return new Promise((resolve, reject) => {
      const commandId = `cmd-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const timeout = setTimeout(() => {
        reject(new Error('Command timeout'));
      }, 30000);

      // Store resolver for this command
      device.pendingCommands = device.pendingCommands || new Map();
      device.pendingCommands.set(commandId, { resolve, reject, timeout });

      // Send command
      device.ws.send(JSON.stringify({
        type: 'command',
        id: commandId,
        command: command.command,
        args: command.args,
        timestamp: Date.now()
      }));
    });
  }

  handleCommandResponse(deviceId, commandId, response) {
    const device = this.devices.get(deviceId);
    if (!device || !device.pendingCommands) return;

    const pending = device.pendingCommands.get(commandId);
    if (pending) {
      clearTimeout(pending.timeout);
      pending.resolve(response);
      device.pendingCommands.delete(commandId);
    }
  }

  hasCapability(deviceId, capability) {
    const device = this.devices.get(deviceId);
    if (!device) return false;
    return device.capabilities.includes(capability);
  }

  startHeartbeatMonitor() {
    setInterval(() => {
      const now = Date.now();
      const timeout = config.devices.heartbeatTimeout;

      for (const [deviceId, device] of this.devices.entries()) {
        if (now - device.lastHeartbeat > timeout) {
          logger.warn(`Device ${deviceId} heartbeat timeout, disconnecting`);
          device.ws.close();
          this.unregisterDevice(deviceId);
        }
      }
    }, config.devices.heartbeatInterval);
  }
}

module.exports = DeviceManager;
