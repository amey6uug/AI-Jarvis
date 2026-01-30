/**
 * Command router with capability enforcement
 */

import { Command, CommandResponse, PendingConfirmation, CommandDefinition } from '../types.js';
import { DeviceRegistry } from '../storage/database.js';
import { AuditLogger } from '../storage/audit.js';
import { generateUUID } from '../utils/crypto.js';

// Command definitions with capabilities and validation
const COMMAND_DEFINITIONS: Record<string, CommandDefinition> = {
  open_url: {
    name: 'open_url',
    description: 'Open URL in browser',
    capabilities: ['open_url'],
    requiresConfirmation: false,
    args: {
      url: {
        type: 'string',
        required: true,
        description: 'URL to open',
        pattern: '^https?://.+',
      },
    },
  },
  send_notification: {
    name: 'send_notification',
    description: 'Send system notification',
    capabilities: ['notification'],
    requiresConfirmation: false,
    args: {
      title: {
        type: 'string',
        required: true,
        description: 'Notification title',
      },
      message: {
        type: 'string',
        required: true,
        description: 'Notification message',
      },
    },
  },
  screenshot: {
    name: 'screenshot',
    description: 'Capture screenshot',
    capabilities: ['screenshot'],
    requiresConfirmation: false,
    args: {},
  },
  paste_clipboard: {
    name: 'paste_clipboard',
    description: 'Set clipboard content',
    capabilities: ['clipboard'],
    requiresConfirmation: false,
    args: {
      text: {
        type: 'string',
        required: true,
        description: 'Text to copy',
      },
    },
  },
  camera_stream: {
    name: 'camera_stream',
    description: 'Start camera WebRTC stream',
    capabilities: ['camera_stream'],
    requiresConfirmation: false,
    args: {
      action: {
        type: 'string',
        required: true,
        description: 'start or stop',
        enum: ['start', 'stop'],
      },
    },
  },
  accessibility_tap: {
    name: 'accessibility_tap',
    description: 'Tap UI element by text',
    capabilities: ['accessibility_actions'],
    requiresConfirmation: false,
    args: {
      text: {
        type: 'string',
        required: true,
        description: 'Text of element to tap',
      },
    },
  },
  get_battery: {
    name: 'get_battery',
    description: 'Get battery status',
    capabilities: [],
    requiresConfirmation: false,
    args: {},
  },
  remote_shell: {
    name: 'remote_shell',
    description: 'Execute shell command',
    capabilities: ['remote_shell'],
    requiresConfirmation: true,
    args: {
      command: {
        type: 'string',
        required: true,
        description: 'Shell command to execute',
      },
    },
  },
  file_upload: {
    name: 'file_upload',
    description: 'Upload file from device',
    capabilities: ['file_upload'],
    requiresConfirmation: true,
    args: {
      path: {
        type: 'string',
        required: true,
        description: 'File path on device',
      },
    },
  },
};

export class CommandRouter {
  private registry: DeviceRegistry;
  private audit: AuditLogger;
  private pendingCommands: Map<string, Command> = new Map();
  private pendingConfirmations: Map<string, PendingConfirmation> = new Map();
  private commandCallbacks: Map<string, (response: CommandResponse) => void> = new Map();

  constructor(registry: DeviceRegistry, audit: AuditLogger) {
    this.registry = registry;
    this.audit = audit;

    // Cleanup expired confirmations every minute
    setInterval(() => this.cleanupExpiredConfirmations(), 60000);
  }

  /**
   * Route command to device
   */
  async routeCommand(
    deviceId: string,
    commandName: string,
    args: Record<string, any>,
    userId?: string
  ): Promise<{ commandId: string; requiresConfirmation: boolean }> {
    // Validate command exists
    const definition = COMMAND_DEFINITIONS[commandName];
    if (!definition) {
      throw new Error(`Unknown command: ${commandName}`);
    }

    // Validate device exists and get capabilities
    const device = this.registry.getDevice(deviceId);
    if (!device) {
      throw new Error('Device not found');
    }

    // Check capability enforcement
    const hasCapability = this.checkCapabilities(device.id, definition.capabilities);
    if (!hasCapability) {
      this.audit.log(deviceId, 'command_rejected', {
        userId,
        command: commandName,
        args,
        error: 'Missing required capabilities',
        result: 'failure',
      });
      throw new Error('Device does not have required capabilities');
    }

    // Validate arguments
    this.validateArguments(definition, args);

    // Create command
    const commandId = generateUUID();
    const command: Command = {
      id: commandId,
      deviceId,
      command: commandName,
      args,
      userId,
      requiresConfirmation: definition.requiresConfirmation,
      timestamp: new Date().toISOString(),
    };

    // Store pending command
    this.pendingCommands.set(commandId, command);

    // Check if confirmation required
    if (definition.requiresConfirmation) {
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString(); // 5 minutes
      this.pendingConfirmations.set(commandId, {
        commandId,
        deviceId,
        command: commandName,
        args,
        requestedAt: new Date().toISOString(),
        expiresAt,
      });

      this.audit.log(deviceId, 'confirmation_required', {
        userId,
        command: commandName,
        args,
        result: 'pending',
      });

      return { commandId, requiresConfirmation: true };
    }

    // Log and return
    this.audit.log(deviceId, 'command_queued', {
      userId,
      command: commandName,
      args,
      result: 'pending',
    });

    return { commandId, requiresConfirmation: false };
  }

  /**
   * Get pending command (for WebSocket handler to send)
   */
  getPendingCommand(commandId: string): Command | undefined {
    return this.pendingCommands.get(commandId);
  }

  /**
   * Handle command response from device
   */
  handleCommandResponse(deviceId: string, response: CommandResponse): void {
    const command = this.pendingCommands.get(response.commandId);
    if (command) {
      this.pendingCommands.delete(response.commandId);
      
      // Call callback if registered
      const callback = this.commandCallbacks.get(response.commandId);
      if (callback) {
        callback(response);
        this.commandCallbacks.delete(response.commandId);
      }
    }
  }

  /**
   * Handle confirmation response
   */
  handleConfirmationResponse(deviceId: string, response: { commandId: string; approved: boolean }): void {
    const confirmation = this.pendingConfirmations.get(response.commandId);
    if (!confirmation) {
      console.warn(`No pending confirmation for command: ${response.commandId}`);
      return;
    }

    this.pendingConfirmations.delete(response.commandId);

    if (response.approved) {
      this.audit.log(deviceId, 'command_approved', {
        command: confirmation.command,
        args: confirmation.args,
        result: 'success',
      });

      // Command is now ready to be sent (will be handled by WebSocket handler)
    } else {
      this.audit.log(deviceId, 'command_denied', {
        command: confirmation.command,
        args: confirmation.args,
        result: 'failure',
      });

      // Remove from pending commands
      this.pendingCommands.delete(response.commandId);
    }
  }

  /**
   * Check if device has required capabilities
   */
  private checkCapabilities(deviceId: string, requiredCapabilities: string[]): boolean {
    const manifest = this.registry.getDeviceCapabilities(deviceId);
    if (!manifest) return false;

    const allCapabilities = [...manifest.capabilities, ...manifest.sensitive];
    
    for (const required of requiredCapabilities) {
      if (!allCapabilities.includes(required)) {
        return false;
      }
    }

    return true;
  }

  /**
   * Validate command arguments
   */
  private validateArguments(definition: CommandDefinition, args: Record<string, any>): void {
    for (const [argName, argDef] of Object.entries(definition.args)) {
      const value = args[argName];

      // Check required
      if (argDef.required && value === undefined) {
        throw new Error(`Missing required argument: ${argName}`);
      }

      if (value !== undefined) {
        // Check type
        const actualType = Array.isArray(value) ? 'array' : typeof value;
        if (actualType !== argDef.type) {
          throw new Error(`Invalid type for ${argName}: expected ${argDef.type}, got ${actualType}`);
        }

        // Check pattern
        if (argDef.pattern && typeof value === 'string') {
          const regex = new RegExp(argDef.pattern);
          if (!regex.test(value)) {
            throw new Error(`Invalid format for ${argName}: must match ${argDef.pattern}`);
          }
        }

        // Check enum
        if (argDef.enum && !argDef.enum.includes(value)) {
          throw new Error(`Invalid value for ${argName}: must be one of ${argDef.enum.join(', ')}`);
        }

        // Check range
        if (typeof value === 'number') {
          if (argDef.min !== undefined && value < argDef.min) {
            throw new Error(`Value for ${argName} must be >= ${argDef.min}`);
          }
          if (argDef.max !== undefined && value > argDef.max) {
            throw new Error(`Value for ${argName} must be <= ${argDef.max}`);
          }
        }
      }
    }
  }

  /**
   * Cleanup expired confirmations
   */
  private cleanupExpiredConfirmations(): void {
    const now = new Date().toISOString();
    
    for (const [commandId, confirmation] of this.pendingConfirmations.entries()) {
      if (confirmation.expiresAt < now) {
        this.pendingConfirmations.delete(commandId);
        this.pendingCommands.delete(commandId);
        
        this.audit.log(confirmation.deviceId, 'confirmation_expired', {
          command: confirmation.command,
          args: confirmation.args,
          result: 'failure',
        });
      }
    }
  }

  /**
   * Get command definitions
   */
  getCommandDefinitions(): Record<string, CommandDefinition> {
    return COMMAND_DEFINITIONS;
  }

  /**
   * Get pending confirmations
   */
  getPendingConfirmations(): PendingConfirmation[] {
    return Array.from(this.pendingConfirmations.values());
  }
}
