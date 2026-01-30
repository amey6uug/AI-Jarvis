/**
 * Device pairing handler with QR generation
 */

import QRCode from 'qrcode';
import { PairingRequest, PairingResponse, PairingToken } from '../types.js';
import { DeviceRegistry } from '../storage/database.js';
import { AuditLogger } from '../storage/audit.js';
import { generateToken, getCertificateFingerprint } from '../utils/crypto.js';
import { config } from '../config/loader.js';
import { execSync } from 'child_process';
import { writeFileSync } from 'fs';
import path from 'path';

export class PairingManager {
  private registry: DeviceRegistry;
  private audit: AuditLogger;

  constructor(registry: DeviceRegistry, audit: AuditLogger) {
    this.registry = registry;
    this.audit = audit;
  }

  /**
   * Generate pairing QR code
   */
  async generatePairingQR(): Promise<{ token: string; qrCode: string; qrData: PairingToken }> {
    // Generate one-time pairing token
    const token = generateToken(32);
    
    // Store token in registry
    this.registry.createPairingToken(token, config.pairing.tokenExpirySeconds);

    // Get server certificate fingerprint
    const serverFingerprint = getCertificateFingerprint(config.tls.certPath);

    // Create pairing data
    const qrData: PairingToken = {
      token,
      host: this.getLocalIP(),
      port: config.port,
      serverFingerprint,
      expiresAt: new Date(Date.now() + config.pairing.tokenExpirySeconds * 1000).toISOString(),
    };

    // Generate QR code as data URL
    const qrCode = await QRCode.toDataURL(config.pairing.qrPrefix + JSON.stringify(qrData));

    this.audit.log('system', 'pairing_qr_generated', {
      result: 'success',
    });

    return { token, qrCode, qrData };
  }

  /**
   * Handle pairing request from device
   */
  async pairDevice(token: string, request: PairingRequest): Promise<PairingResponse> {
    // Validate token
    const isValid = this.registry.consumePairingToken(token);
    if (!isValid) {
      this.audit.log('unknown', 'pairing_failed', {
        error: 'Invalid or expired token',
        result: 'failure',
      });
      throw new Error('Invalid or expired pairing token');
    }

    // Generate client certificate
    const { cert, key, fingerprint } = this.generateClientCertificate(request.deviceName);

    // Register device
    const device = this.registry.registerDevice({
      name: request.deviceName,
      publicKey: request.publicKey,
      certificateFingerprint: fingerprint,
      capabilities: request.capabilities.filter(c => !this.isSensitiveCapability(c)),
      sensitiveCapabilities: request.capabilities.filter(c => this.isSensitiveCapability(c)),
      pairedAt: new Date().toISOString(),
    });

    // Log pairing
    this.audit.log(device.id, 'device_paired', {
      command: 'pair_device',
      args: { deviceName: request.deviceName },
      result: 'success',
    });

    // Return pairing response
    const serverFingerprint = getCertificateFingerprint(config.tls.certPath);
    
    return {
      deviceId: device.id,
      serverCertFingerprint: serverFingerprint,
      clientCert: cert,
      clientKey: key,
      wsUrl: `wss://${this.getLocalIP()}:${config.port}/ws`,
    };
  }

  /**
   * Generate client certificate signed by CA
   */
  private generateClientCertificate(deviceName: string): { cert: string; key: string; fingerprint: string } {
    const keysDir = path.dirname(config.tls.keyPath);
    const clientKeyPath = path.join(keysDir, `client-${deviceName}.key`);
    const clientCsrPath = path.join(keysDir, `client-${deviceName}.csr`);
    const clientCertPath = path.join(keysDir, `client-${deviceName}.crt`);

    try {
      // Generate client private key
      execSync(`openssl genrsa -out "${clientKeyPath}" 2048`, { stdio: 'ignore' });

      // Generate CSR
      execSync(
        `openssl req -new -key "${clientKeyPath}" -out "${clientCsrPath}" -subj "/CN=${deviceName}"`,
        { stdio: 'ignore' }
      );

      // Sign with CA
      execSync(
        `openssl x509 -req -in "${clientCsrPath}" -CA "${config.tls.caPath}" -CAkey "${path.join(keysDir, 'ca.key')}" -CAcreateserial -out "${clientCertPath}" -days 365`,
        { stdio: 'ignore' }
      );

      // Read generated files
      const { readFileSync } = require('fs');
      const cert = readFileSync(clientCertPath, 'utf-8');
      const key = readFileSync(clientKeyPath, 'utf-8');
      const fingerprint = getCertificateFingerprint(clientCertPath);

      return { cert, key, fingerprint };
    } catch (error) {
      throw new Error(`Failed to generate client certificate: ${error}`);
    }
  }

  /**
   * Get local IP address (for QR code)
   */
  private getLocalIP(): string {
    // Try to get from environment or config
    if (process.env.JARVIS_HOST) {
      return process.env.JARVIS_HOST;
    }

    // Try to detect local IP
    try {
      const { networkInterfaces } = require('os');
      const nets = networkInterfaces();
      
      for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
          // Skip internal and non-IPv4
          if (net.family === 'IPv4' && !net.internal) {
            return net.address;
          }
        }
      }
    } catch (error) {
      console.warn('Could not detect local IP:', error);
    }

    // Fallback
    return 'localhost';
  }

  /**
   * Check if capability is sensitive (requires confirmation)
   */
  private isSensitiveCapability(capability: string): boolean {
    const sensitiveCapabilities = [
      'remote_shell',
      'file_upload',
      'file_delete',
      'system_shutdown',
      'install_app',
    ];
    return sensitiveCapabilities.includes(capability);
  }

  /**
   * Cleanup expired pairing tokens
   */
  cleanupExpiredTokens(): void {
    this.registry.cleanupExpiredTokens();
  }
}
