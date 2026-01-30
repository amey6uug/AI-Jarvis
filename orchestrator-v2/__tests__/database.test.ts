/**
 * Database (Device Registry) Tests
 */

import { DeviceRegistry } from '../src/storage/database';
import { Device } from '../src/types';
import { unlinkSync, existsSync } from 'fs';

const TEST_DB_PATH = './test-registry.db';
const TEST_ENCRYPTION_KEY = 'test-key-for-unit-tests';

describe('DeviceRegistry', () => {
  let registry: DeviceRegistry;

  beforeEach(() => {
    // Clean up test database
    if (existsSync(TEST_DB_PATH)) {
      unlinkSync(TEST_DB_PATH);
    }
    registry = new DeviceRegistry(TEST_DB_PATH, TEST_ENCRYPTION_KEY);
  });

  afterEach(() => {
    registry.close();
    if (existsSync(TEST_DB_PATH)) {
      unlinkSync(TEST_DB_PATH);
    }
  });

  describe('Device Registration', () => {
    it('should register a new device', () => {
      const device = registry.registerDevice({
        name: 'test-android',
        publicKey: 'test-public-key-123',
        certificateFingerprint: 'sha256:AA:BB:CC',
        capabilities: ['open_url', 'notification'],
        sensitiveCapabilities: ['remote_shell'],
        pairedAt: new Date().toISOString(),
      });

      expect(device.id).toBeDefined();
      expect(device.name).toBe('test-android');
      expect(device.capabilities).toEqual(['open_url', 'notification']);
      expect(device.isOnline).toBe(false);
    });

    it('should retrieve device by ID', () => {
      const registered = registry.registerDevice({
        name: 'test-device',
        publicKey: 'key-123',
        certificateFingerprint: 'sha256:XX:YY:ZZ',
        capabilities: ['open_url'],
        sensitiveCapabilities: [],
        pairedAt: new Date().toISOString(),
      });

      const retrieved = registry.getDevice(registered.id);
      expect(retrieved).toBeDefined();
      expect(retrieved?.name).toBe('test-device');
    });

    it('should retrieve device by fingerprint', () => {
      const fingerprint = 'sha256:AA:BB:CC:DD';
      registry.registerDevice({
        name: 'test-device',
        publicKey: 'key-123',
        certificateFingerprint: fingerprint,
        capabilities: [],
        sensitiveCapabilities: [],
        pairedAt: new Date().toISOString(),
      });

      const retrieved = registry.getDeviceByFingerprint(fingerprint);
      expect(retrieved).toBeDefined();
      expect(retrieved?.certificateFingerprint).toBe(fingerprint);
    });
  });

  describe('Device Status', () => {
    it('should update device online status', () => {
      const device = registry.registerDevice({
        name: 'test-device',
        publicKey: 'key',
        certificateFingerprint: 'fp',
        capabilities: [],
        sensitiveCapabilities: [],
        pairedAt: new Date().toISOString(),
      });

      registry.updateDeviceStatus(device.id, true);
      const updated = registry.getDevice(device.id);
      expect(updated?.isOnline).toBe(true);

      registry.updateDeviceStatus(device.id, false);
      const offline = registry.getDevice(device.id);
      expect(offline?.isOnline).toBe(false);
    });

    it('should get only online devices', () => {
      const device1 = registry.registerDevice({
        name: 'device1',
        publicKey: 'key1',
        certificateFingerprint: 'fp1',
        capabilities: [],
        sensitiveCapabilities: [],
        pairedAt: new Date().toISOString(),
      });

      const device2 = registry.registerDevice({
        name: 'device2',
        publicKey: 'key2',
        certificateFingerprint: 'fp2',
        capabilities: [],
        sensitiveCapabilities: [],
        pairedAt: new Date().toISOString(),
      });

      registry.updateDeviceStatus(device1.id, true);
      registry.updateDeviceStatus(device2.id, false);

      const online = registry.getOnlineDevices();
      expect(online.length).toBe(1);
      expect(online[0].id).toBe(device1.id);
    });
  });

  describe('Pairing Tokens', () => {
    it('should create and consume pairing token', () => {
      const token = 'test-token-123';
      registry.createPairingToken(token, 300);

      const valid = registry.consumePairingToken(token);
      expect(valid).toBe(true);

      // Should not be reusable
      const invalid = registry.consumePairingToken(token);
      expect(invalid).toBe(false);
    });

    it('should reject expired tokens', () => {
      const token = 'expired-token';
      registry.createPairingToken(token, -1); // Already expired

      const valid = registry.consumePairingToken(token);
      expect(valid).toBe(false);
    });

    it('should cleanup expired tokens', () => {
      const token1 = 'token1';
      const token2 = 'token2';
      
      registry.createPairingToken(token1, -1); // Expired
      registry.createPairingToken(token2, 300); // Valid

      registry.cleanupExpiredTokens();

      expect(registry.consumePairingToken(token1)).toBe(false);
      expect(registry.consumePairingToken(token2)).toBe(true);
    });
  });

  describe('Capability Manifests', () => {
    it('should get device capabilities', () => {
      const device = registry.registerDevice({
        name: 'test-device',
        publicKey: 'key',
        certificateFingerprint: 'fp',
        capabilities: ['open_url', 'notification'],
        sensitiveCapabilities: ['remote_shell'],
        pairedAt: new Date().toISOString(),
      });

      const manifest = registry.getDeviceCapabilities(device.id);
      expect(manifest).toBeDefined();
      expect(manifest?.capabilities).toEqual(['open_url', 'notification']);
      expect(manifest?.sensitive).toEqual(['remote_shell']);
    });
  });
});
