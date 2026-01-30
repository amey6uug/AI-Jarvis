/**
 * Command Router Tests
 */

import { CommandRouter } from '../src/services/command-router';
import { DeviceRegistry } from '../src/storage/database';
import { AuditLogger } from '../src/storage/audit';
import { unlinkSync, existsSync } from 'fs';

const TEST_DB_PATH = './test-router-db.db';
const TEST_LOG_PATH = './test-router-audit.log';
const TEST_KEY = 'test-key';
const TEST_SECRET = 'test-secret';

describe('CommandRouter', () => {
  let registry: DeviceRegistry;
  let audit: AuditLogger;
  let router: CommandRouter;
  let testDeviceId: string;

  beforeEach(() => {
    // Clean up
    if (existsSync(TEST_DB_PATH)) unlinkSync(TEST_DB_PATH);
    if (existsSync(TEST_LOG_PATH)) unlinkSync(TEST_LOG_PATH);

    // Initialize
    registry = new DeviceRegistry(TEST_DB_PATH, TEST_KEY);
    audit = new AuditLogger(TEST_LOG_PATH, TEST_SECRET);
    router = new CommandRouter(registry, audit);

    // Register test device
    const device = registry.registerDevice({
      name: 'test-device',
      publicKey: 'key',
      certificateFingerprint: 'fp',
      capabilities: ['open_url', 'notification', 'screenshot'],
      sensitiveCapabilities: ['remote_shell'],
      pairedAt: new Date().toISOString(),
    });
    testDeviceId = device.id;
  });

  afterEach(() => {
    registry.close();
    if (existsSync(TEST_DB_PATH)) unlinkSync(TEST_DB_PATH);
    if (existsSync(TEST_LOG_PATH)) unlinkSync(TEST_LOG_PATH);
  });

  describe('Command Routing', () => {
    it('should route valid command', async () => {
      const result = await router.routeCommand(
        testDeviceId,
        'open_url',
        { url: 'https://example.com' }
      );

      expect(result.commandId).toBeDefined();
      expect(result.requiresConfirmation).toBe(false);
    });

    it('should reject unknown command', async () => {
      await expect(
        router.routeCommand(testDeviceId, 'unknown_command', {})
      ).rejects.toThrow('Unknown command');
    });

    it('should reject command for unknown device', async () => {
      await expect(
        router.routeCommand('unknown-device-id', 'open_url', { url: 'https://example.com' })
      ).rejects.toThrow('Device not found');
    });
  });

  describe('Capability Enforcement', () => {
    it('should allow command with required capability', async () => {
      const result = await router.routeCommand(
        testDeviceId,
        'open_url',
        { url: 'https://example.com' }
      );

      expect(result.commandId).toBeDefined();
    });

    it('should reject command without required capability', async () => {
      await expect(
        router.routeCommand(testDeviceId, 'camera_stream', { action: 'start' })
      ).rejects.toThrow('does not have required capabilities');
    });

    it('should allow sensitive command with capability', async () => {
      const result = await router.routeCommand(
        testDeviceId,
        'remote_shell',
        { command: 'ls' }
      );

      expect(result.requiresConfirmation).toBe(true);
    });
  });

  describe('Argument Validation', () => {
    it('should validate required arguments', async () => {
      await expect(
        router.routeCommand(testDeviceId, 'open_url', {})
      ).rejects.toThrow('Missing required argument: url');
    });

    it('should validate argument types', async () => {
      await expect(
        router.routeCommand(testDeviceId, 'open_url', { url: 123 })
      ).rejects.toThrow('Invalid type');
    });

    it('should validate argument patterns', async () => {
      await expect(
        router.routeCommand(testDeviceId, 'open_url', { url: 'not-a-url' })
      ).rejects.toThrow('Invalid format');
    });

    it('should validate enum values', async () => {
      await expect(
        router.routeCommand(testDeviceId, 'camera_stream', { action: 'invalid' })
      ).rejects.toThrow('Invalid value');
    });
  });

  describe('Confirmation Flow', () => {
    it('should require confirmation for sensitive commands', async () => {
      const result = await router.routeCommand(
        testDeviceId,
        'remote_shell',
        { command: 'ls' }
      );

      expect(result.requiresConfirmation).toBe(true);

      const confirmations = router.getPendingConfirmations();
      expect(confirmations.length).toBe(1);
      expect(confirmations[0].commandId).toBe(result.commandId);
    });

    it('should handle command approval', async () => {
      const result = await router.routeCommand(
        testDeviceId,
        'remote_shell',
        { command: 'ls' }
      );

      router.handleConfirmationResponse(testDeviceId, {
        commandId: result.commandId,
        approved: true,
      });

      const confirmations = router.getPendingConfirmations();
      expect(confirmations.length).toBe(0);
    });

    it('should handle command denial', async () => {
      const result = await router.routeCommand(
        testDeviceId,
        'remote_shell',
        { command: 'rm -rf /' }
      );

      router.handleConfirmationResponse(testDeviceId, {
        commandId: result.commandId,
        approved: false,
      });

      const confirmations = router.getPendingConfirmations();
      expect(confirmations.length).toBe(0);

      // Command should be removed from pending
      const cmd = router.getPendingCommand(result.commandId);
      expect(cmd).toBeUndefined();
    });
  });

  describe('Command Response Handling', () => {
    it('should handle successful command response', async () => {
      const result = await router.routeCommand(
        testDeviceId,
        'open_url',
        { url: 'https://example.com' }
      );

      router.handleCommandResponse(testDeviceId, {
        commandId: result.commandId,
        success: true,
        output: 'URL opened',
        timestamp: new Date().toISOString(),
      });

      // Command should be removed from pending
      const cmd = router.getPendingCommand(result.commandId);
      expect(cmd).toBeUndefined();
    });

    it('should handle failed command response', async () => {
      const result = await router.routeCommand(
        testDeviceId,
        'open_url',
        { url: 'https://example.com' }
      );

      router.handleCommandResponse(testDeviceId, {
        commandId: result.commandId,
        success: false,
        error: 'Browser not found',
        timestamp: new Date().toISOString(),
      });

      const cmd = router.getPendingCommand(result.commandId);
      expect(cmd).toBeUndefined();
    });
  });

  describe('Audit Logging', () => {
    it('should log command queued', async () => {
      await router.routeCommand(
        testDeviceId,
        'open_url',
        { url: 'https://example.com' }
      );

      const entries = audit.getEntries({ action: 'command_queued' });
      expect(entries.length).toBe(1);
      expect(entries[0].command).toBe('open_url');
    });

    it('should log command rejected', async () => {
      try {
        await router.routeCommand(testDeviceId, 'camera_stream', { action: 'start' });
      } catch (error) {
        // Expected to fail
      }

      const entries = audit.getEntries({ action: 'command_rejected' });
      expect(entries.length).toBe(1);
    });

    it('should log confirmation required', async () => {
      await router.routeCommand(
        testDeviceId,
        'remote_shell',
        { command: 'ls' }
      );

      const entries = audit.getEntries({ action: 'confirmation_required' });
      expect(entries.length).toBe(1);
    });
  });
});
