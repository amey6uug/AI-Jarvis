/**
 * Encrypted SQLite database for device registry
 */

import Database from 'better-sqlite3';
import { Device, CapabilityManifest } from '../types.js';
import { encrypt, decrypt, generateUUID } from '../utils/crypto.js';
import { mkdirSync, existsSync } from 'fs';
import path from 'path';

export class DeviceRegistry {
  private db: Database.Database;
  private encryptionKey: string;

  constructor(dbPath: string, encryptionKey: string) {
    // Ensure directory exists
    const dir = path.dirname(dbPath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }

    this.db = new Database(dbPath);
    this.encryptionKey = encryptionKey;
    this.init();
  }

  private init(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS devices (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        public_key TEXT NOT NULL,
        cert_fingerprint TEXT NOT NULL,
        capabilities TEXT NOT NULL,
        sensitive_capabilities TEXT NOT NULL,
        paired_at TEXT NOT NULL,
        last_seen TEXT NOT NULL,
        is_online INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS pairing_tokens (
        token TEXT PRIMARY KEY,
        expires_at TEXT NOT NULL,
        used INTEGER NOT NULL DEFAULT 0
      );

      CREATE INDEX IF NOT EXISTS idx_devices_online ON devices(is_online);
      CREATE INDEX IF NOT EXISTS idx_pairing_tokens_expires ON pairing_tokens(expires_at);
    `);
  }

  /**
   * Register a new device
   */
  registerDevice(device: Omit<Device, 'id' | 'isOnline' | 'lastSeen'>): Device {
    const id = generateUUID();
    const now = new Date().toISOString();

    // Encrypt sensitive data
    const encryptedPublicKey = encrypt(device.publicKey, this.encryptionKey);

    const stmt = this.db.prepare(`
      INSERT INTO devices (id, name, public_key, cert_fingerprint, capabilities, sensitive_capabilities, paired_at, last_seen, is_online)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)
    `);

    stmt.run(
      id,
      device.name,
      encryptedPublicKey,
      device.certificateFingerprint,
      JSON.stringify(device.capabilities),
      JSON.stringify(device.sensitiveCapabilities),
      device.pairedAt,
      now
    );

    return {
      id,
      ...device,
      lastSeen: now,
      isOnline: false,
    };
  }

  /**
   * Get device by ID
   */
  getDevice(deviceId: string): Device | null {
    const stmt = this.db.prepare('SELECT * FROM devices WHERE id = ?');
    const row = stmt.get(deviceId) as any;

    if (!row) return null;

    return this.rowToDevice(row);
  }

  /**
   * Get device by certificate fingerprint
   */
  getDeviceByFingerprint(fingerprint: string): Device | null {
    const stmt = this.db.prepare('SELECT * FROM devices WHERE cert_fingerprint = ?');
    const row = stmt.get(fingerprint) as any;

    if (!row) return null;

    return this.rowToDevice(row);
  }

  /**
   * Get all devices
   */
  getAllDevices(): Device[] {
    const stmt = this.db.prepare('SELECT * FROM devices ORDER BY last_seen DESC');
    const rows = stmt.all() as any[];

    return rows.map(row => this.rowToDevice(row));
  }

  /**
   * Get online devices
   */
  getOnlineDevices(): Device[] {
    const stmt = this.db.prepare('SELECT * FROM devices WHERE is_online = 1 ORDER BY last_seen DESC');
    const rows = stmt.all() as any[];

    return rows.map(row => this.rowToDevice(row));
  }

  /**
   * Update device online status
   */
  updateDeviceStatus(deviceId: string, isOnline: boolean): void {
    const stmt = this.db.prepare(`
      UPDATE devices 
      SET is_online = ?, last_seen = ?
      WHERE id = ?
    `);

    stmt.run(isOnline ? 1 : 0, new Date().toISOString(), deviceId);
  }

  /**
   * Update device last seen
   */
  updateLastSeen(deviceId: string): void {
    const stmt = this.db.prepare('UPDATE devices SET last_seen = ? WHERE id = ?');
    stmt.run(new Date().toISOString(), deviceId);
  }

  /**
   * Get device capabilities
   */
  getDeviceCapabilities(deviceId: string): CapabilityManifest | null {
    const device = this.getDevice(deviceId);
    if (!device) return null;

    return {
      deviceId: device.id,
      capabilities: device.capabilities,
      sensitive: device.sensitiveCapabilities,
      issuedAt: device.pairedAt,
      issuer: 'jarvis-orchestrator',
    };
  }

  /**
   * Create pairing token
   */
  createPairingToken(token: string, expirySeconds: number): void {
    const expiresAt = new Date(Date.now() + expirySeconds * 1000).toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO pairing_tokens (token, expires_at)
      VALUES (?, ?)
    `);
    stmt.run(token, expiresAt);
  }

  /**
   * Validate and consume pairing token
   */
  consumePairingToken(token: string): boolean {
    // Check if token exists and not expired
    const stmt = this.db.prepare(`
      SELECT * FROM pairing_tokens 
      WHERE token = ? AND used = 0 AND expires_at > ?
    `);
    const row = stmt.get(token, new Date().toISOString());

    if (!row) return false;

    // Mark as used
    const updateStmt = this.db.prepare('UPDATE pairing_tokens SET used = 1 WHERE token = ?');
    updateStmt.run(token);

    return true;
  }

  /**
   * Cleanup expired tokens
   */
  cleanupExpiredTokens(): void {
    const stmt = this.db.prepare('DELETE FROM pairing_tokens WHERE expires_at < ?');
    stmt.run(new Date().toISOString());
  }

  /**
   * Remove device
   */
  removeDevice(deviceId: string): void {
    const stmt = this.db.prepare('DELETE FROM devices WHERE id = ?');
    stmt.run(deviceId);
  }

  private rowToDevice(row: any): Device {
    return {
      id: row.id,
      name: row.name,
      publicKey: decrypt(row.public_key, this.encryptionKey),
      certificateFingerprint: row.cert_fingerprint,
      capabilities: JSON.parse(row.capabilities),
      sensitiveCapabilities: JSON.parse(row.sensitive_capabilities),
      pairedAt: row.paired_at,
      lastSeen: row.last_seen,
      isOnline: row.is_online === 1,
    };
  }

  close(): void {
    this.db.close();
  }
}
