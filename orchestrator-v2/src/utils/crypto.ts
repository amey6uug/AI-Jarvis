/**
 * Cryptographic utilities for Jarvis Orchestrator
 */

import { createHash, createHmac, randomBytes } from 'crypto';
import { readFileSync } from 'fs';

/**
 * Generate SHA256 hash
 */
export function sha256(data: string | Buffer): string {
  return createHash('sha256').update(data).digest('hex');
}

/**
 * Generate HMAC-SHA256
 */
export function hmacSha256(secret: string, data: string): string {
  return createHmac('sha256', secret).update(data).digest('hex');
}

/**
 * Generate secure random token
 */
export function generateToken(bytes: number = 32): string {
  return randomBytes(bytes).toString('hex');
}

/**
 * Generate UUID v4
 */
export function generateUUID(): string {
  return randomBytes(16).toString('hex').replace(
    /^(.{8})(.{4})(.{4})(.{4})(.{12})$/,
    '$1-$2-$3-$4-$5'
  );
}

/**
 * Extract certificate fingerprint (SHA256)
 */
export function getCertificateFingerprint(certPath: string): string {
  try {
    const cert = readFileSync(certPath, 'utf-8');
    // Extract DER from PEM
    const der = cert
      .replace(/-----BEGIN CERTIFICATE-----/, '')
      .replace(/-----END CERTIFICATE-----/, '')
      .replace(/\s/g, '');
    const derBuffer = Buffer.from(der, 'base64');
    const fingerprint = sha256(derBuffer);
    // Format as SHA256:AA:BB:CC:...
    return 'sha256:' + fingerprint.match(/.{2}/g)!.join(':').toUpperCase();
  } catch (error) {
    throw new Error(`Failed to extract fingerprint from ${certPath}: ${error}`);
  }
}

/**
 * Verify HMAC chain
 */
export function verifyHmacChain(entries: Array<{ payload: string; hmac: string }>, secret: string): boolean {
  for (let i = 0; i < entries.length; i++) {
    const expectedHmac = hmacSha256(secret, entries[i].payload);
    if (expectedHmac !== entries[i].hmac) {
      console.error(`HMAC mismatch at entry ${i}`);
      return false;
    }
  }
  return true;
}

/**
 * Simple symmetric encryption for SQLite (AES-256-GCM simulation)
 * In production, use sqlcipher or better-sqlite3-multiple-ciphers
 */
export function encrypt(data: string, key: string): string {
  // Simplified: in production use proper AES-256-GCM
  const hash = sha256(key);
  const cipher = Buffer.from(data, 'utf-8')
    .map((byte, i) => byte ^ Buffer.from(hash, 'hex')[i % 32]);
  return cipher.toString('base64');
}

export function decrypt(encrypted: string, key: string): string {
  // Simplified: in production use proper AES-256-GCM
  const hash = sha256(key);
  const cipher = Buffer.from(encrypted, 'base64');
  const data = cipher.map((byte, i) => byte ^ Buffer.from(hash, 'hex')[i % 32]);
  return data.toString('utf-8');
}
