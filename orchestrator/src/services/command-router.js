const logger = require('../utils/logger');
const fs = require('fs');
const path = require('path');

// Load command schema
const schemaPath = path.join(__dirname, '../../../shared/command-schema.json');
const commandSchema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));

class CommandRouter {
  constructor(deviceManager) {
    this.deviceManager = deviceManager;
    this.pendingConfirmations = new Map();
  }

  async executeCommand(deviceId, commandName, args, user) {
    try {
      // Validate command exists
      const commandDef = commandSchema.commands[commandName];
      if (!commandDef) {
        return { 
          success: false, 
          error: `Unknown command: ${commandName}` 
        };
      }

      // Check if device is connected
      const device = this.deviceManager.getDevice(deviceId);
      if (!device) {
        return { 
          success: false, 
          error: `Device ${deviceId} is not connected` 
        };
      }

      // Validate device has required capabilities
      const requiredCaps = commandDef.capabilities || [];
      for (const cap of requiredCaps) {
        if (!this.deviceManager.hasCapability(deviceId, cap)) {
          return {
            success: false,
            error: `Device lacks required capability: ${cap}`
          };
        }
      }

      // Validate arguments
      const validationResult = this.validateArgs(commandName, args);
      if (!validationResult.valid) {
        return {
          success: false,
          error: `Invalid arguments: ${validationResult.error}`
        };
      }

      // Check if confirmation is required
      if (commandDef.requiresConfirmation) {
        const confirmationId = this.generateConfirmationId();
        this.pendingConfirmations.set(confirmationId, {
          deviceId,
          commandName,
          args,
          user,
          timestamp: Date.now()
        });

        return {
          success: false,
          requiresConfirmation: true,
          confirmationId,
          message: `Command "${commandName}" requires confirmation. Use /api/confirm/${confirmationId} to proceed.`
        };
      }

      // Execute command
      const result = await this.deviceManager.sendCommand(deviceId, {
        command: commandName,
        args
      });

      logger.info(`Command executed: ${commandName} on ${deviceId}`, { user: user.id });

      return {
        success: true,
        result
      };

    } catch (error) {
      logger.error('Command execution error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async confirmCommand(confirmationId, user) {
    const pending = this.pendingConfirmations.get(confirmationId);
    if (!pending) {
      return {
        success: false,
        error: 'Invalid or expired confirmation ID'
      };
    }

    // Check if confirmation is not too old (5 minutes)
    if (Date.now() - pending.timestamp > 300000) {
      this.pendingConfirmations.delete(confirmationId);
      return {
        success: false,
        error: 'Confirmation expired'
      };
    }

    // Execute the pending command
    this.pendingConfirmations.delete(confirmationId);
    return await this.executeCommand(
      pending.deviceId,
      pending.commandName,
      pending.args,
      user
    );
  }

  validateArgs(commandName, args) {
    const commandDef = commandSchema.commands[commandName];
    const argDefs = commandDef.args || {};

    for (const [argName, argDef] of Object.entries(argDefs)) {
      const value = args[argName];

      // Check required
      if (argDef.required && (value === undefined || value === null)) {
        return { valid: false, error: `Missing required argument: ${argName}` };
      }

      // Skip validation if not provided and not required
      if (value === undefined || value === null) continue;

      // Type validation
      if (argDef.type === 'string' && typeof value !== 'string') {
        return { valid: false, error: `${argName} must be a string` };
      }
      if (argDef.type === 'integer' && !Number.isInteger(value)) {
        return { valid: false, error: `${argName} must be an integer` };
      }

      // Pattern validation
      if (argDef.pattern && typeof value === 'string') {
        const regex = new RegExp(argDef.pattern);
        if (!regex.test(value)) {
          return { valid: false, error: `${argName} does not match required pattern` };
        }
      }

      // Enum validation
      if (argDef.enum && !argDef.enum.includes(value)) {
        return { valid: false, error: `${argName} must be one of: ${argDef.enum.join(', ')}` };
      }

      // Range validation
      if (argDef.min !== undefined && value < argDef.min) {
        return { valid: false, error: `${argName} must be at least ${argDef.min}` };
      }
      if (argDef.max !== undefined && value > argDef.max) {
        return { valid: false, error: `${argName} must be at most ${argDef.max}` };
      }

      // Length validation
      if (argDef.maxLength && typeof value === 'string' && value.length > argDef.maxLength) {
        return { valid: false, error: `${argName} must be at most ${argDef.maxLength} characters` };
      }
    }

    return { valid: true };
  }

  handleResponse(data) {
    const { id: commandId, deviceId, result, error } = data;
    
    if (error) {
      this.deviceManager.handleCommandResponse(deviceId, commandId, {
        success: false,
        error
      });
    } else {
      this.deviceManager.handleCommandResponse(deviceId, commandId, {
        success: true,
        result
      });
    }
  }

  generateConfirmationId() {
    return `confirm-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

module.exports = CommandRouter;
