/**
 * Audit Logger Tests
 */

import { AuditLogger } from '../src/storage/audit';
import { unlinkSync, existsSync } from 'fs';

const TEST_LOG_PATH = './test-audit.log';
const TEST_HMAC_SECRET = 'test-secret-for-audit';

describe('AuditLogger', () => {
  let logger: AuditLogger;

  beforeEach(() => {
    if (existsSync(TEST_LOG_PATH)) {
      unlinkSync(TEST_LOG_PATH);
    }
    logger = new AuditLogger(TEST_LOG_PATH, TEST_HMAC_SECRET, 100);
  });

  afterEach(() => {
    if (existsSync(TEST_LOG_PATH)) {
      unlinkSync(TEST_LOG_PATH);
    }
  });

  describe('Logging', () => {
    it('should log an audit entry', () => {
      logger.log('device-1', 'test_action', {
        result: 'success',
      });

      const entries = logger.getEntries();
      expect(entries.length).toBe(1);
      expect(entries[0].deviceId).toBe('device-1');
      expect(entries[0].action).toBe('test_action');
      expect(entries[0].result).toBe('success');
    });

    it('should create HMAC chain', () => {
      logger.log('device-1', 'action1');
      logger.log('device-2', 'action2');
      logger.log('device-3', 'action3');

      const entries = logger.getEntries();
      expect(entries.length).toBe(3);

      // First entry should have GENESIS prev hash
      expect(entries[0].prevHash).toBe('GENESIS');

      // Each subsequent entry should chain
      expect(entries[1].prevHash).toBe(entries[0].hmac);
      expect(entries[2].prevHash).toBe(entries[1].hmac);
    });

    it('should include command details in log', () => {
      logger.log('device-1', 'command_sent', {
        command: 'open_url',
        args: { url: 'https://example.com' },
        result: 'success',
      });

      const entries = logger.getEntries();
      expect(entries[0].command).toBe('open_url');
      expect(entries[0].args).toEqual({ url: 'https://example.com' });
    });
  });

  describe('Chain Verification', () => {
    it('should verify valid HMAC chain', () => {
      logger.log('device-1', 'action1');
      logger.log('device-2', 'action2');
      logger.log('device-3', 'action3');

      const result = logger.verifyChain();
      expect(result.valid).toBe(true);
      expect(result.totalEntries).toBe(3);
    });

    it('should detect broken chain', () => {
      logger.log('device-1', 'action1');
      logger.log('device-2', 'action2');

      // Manually corrupt the log file
      const { readFileSync, writeFileSync } = require('fs');
      const content = readFileSync(TEST_LOG_PATH, 'utf-8');
      const corrupted = content.replace(/"hmac":"[^"]+"/g, '"hmac":"CORRUPTED"');
      writeFileSync(TEST_LOG_PATH, corrupted);

      // Create new logger to re-read
      const newLogger = new AuditLogger(TEST_LOG_PATH, TEST_HMAC_SECRET, 100);
      const result = newLogger.verifyChain();
      expect(result.valid).toBe(false);
    });

    it('should validate empty log', () => {
      const result = logger.verifyChain();
      expect(result.valid).toBe(true);
      expect(result.totalEntries).toBe(0);
    });
  });

  describe('Filtering', () => {
    beforeEach(() => {
      logger.log('device-1', 'action1', { result: 'success' });
      logger.log('device-2', 'action2', { result: 'failure' });
      logger.log('device-1', 'action3', { result: 'success' });
      logger.log('device-3', 'action1', { result: 'success' });
    });

    it('should filter by device ID', () => {
      const entries = logger.getEntries({ deviceId: 'device-1' });
      expect(entries.length).toBe(2);
      expect(entries.every(e => e.deviceId === 'device-1')).toBe(true);
    });

    it('should filter by action', () => {
      const entries = logger.getEntries({ action: 'action1' });
      expect(entries.length).toBe(2);
      expect(entries.every(e => e.action === 'action1')).toBe(true);
    });

    it('should limit results', () => {
      const entries = logger.getEntries({ limit: 2 });
      expect(entries.length).toBe(2);
    });
  });

  describe('User Tracking', () => {
    it('should track user ID in audit log', () => {
      logger.log('device-1', 'command_sent', {
        userId: 'user-123',
        command: 'open_url',
        result: 'success',
      });

      const entries = logger.getEntries();
      expect(entries[0].userId).toBe('user-123');
    });

    it('should filter by user ID', () => {
      logger.log('device-1', 'action1', { userId: 'user-1' });
      logger.log('device-2', 'action2', { userId: 'user-2' });
      logger.log('device-3', 'action3', { userId: 'user-1' });

      const entries = logger.getEntries({ userId: 'user-1' });
      expect(entries.length).toBe(2);
      expect(entries.every(e => e.userId === 'user-1')).toBe(true);
    });
  });
});
