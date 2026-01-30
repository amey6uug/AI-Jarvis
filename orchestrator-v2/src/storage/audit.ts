/**
 * HMAC-chained audit logger
 * Append-only, immutable audit trail
 */

import { appendFileSync, readFileSync, existsSync, mkdirSync, statSync, renameSync } from 'fs';
import { AuditEntry } from '../types.js';
import { hmacSha256, sha256 } from '../utils/crypto.js';
import path from 'path';

export class AuditLogger {
  private logPath: string;
  private hmacSecret: string;
  private rotationSizeMB: number;
  private lastHash: string = '';

  constructor(logPath: string, hmacSecret: string, rotationSizeMB: number = 100) {
    this.logPath = logPath;
    this.hmacSecret = hmacSecret;
    this.rotationSizeMB = rotationSizeMB;

    // Ensure directory exists
    const dir = path.dirname(logPath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }

    // Initialize last hash
    this.loadLastHash();
  }

  /**
   * Load the last hash from the log file
   */
  private loadLastHash(): void {
    if (!existsSync(this.logPath)) {
      this.lastHash = 'GENESIS';
      return;
    }

    try {
      const content = readFileSync(this.logPath, 'utf-8');
      const lines = content.trim().split('\n').filter(l => l.length > 0);
      
      if (lines.length === 0) {
        this.lastHash = 'GENESIS';
        return;
      }

      const lastLine = lines[lines.length - 1];
      const entry = JSON.parse(lastLine);
      this.lastHash = entry.hmac;
    } catch (error) {
      console.error('Failed to load last hash, starting fresh:', error);
      this.lastHash = 'GENESIS';
    }
  }

  /**
   * Log an audit entry
   */
  log(
    deviceId: string,
    action: string,
    details: {
      userId?: string;
      command?: string;
      args?: Record<string, any>;
      result?: 'success' | 'failure' | 'pending';
      error?: string;
    } = {}
  ): void {
    const timestamp = new Date().toISOString();
    
    const entry: Omit<AuditEntry, 'hmac'> = {
      timestamp,
      deviceId,
      userId: details.userId,
      action,
      command: details.command,
      args: details.args,
      result: details.result,
      error: details.error,
      prevHash: this.lastHash,
    };

    // Create payload for HMAC
    const payload = JSON.stringify(entry);
    const hmac = hmacSha256(this.hmacSecret, payload);

    const fullEntry: AuditEntry = {
      ...entry,
      hmac,
    };

    // Append to log
    appendFileSync(this.logPath, JSON.stringify(fullEntry) + '\n', 'utf-8');

    // Update last hash
    this.lastHash = hmac;

    // Check rotation
    this.checkRotation();
  }

  /**
   * Get audit entries with optional filters
   */
  getEntries(filters: {
    deviceId?: string;
    userId?: string;
    action?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
  } = {}): AuditEntry[] {
    if (!existsSync(this.logPath)) {
      return [];
    }

    try {
      const content = readFileSync(this.logPath, 'utf-8');
      const lines = content.trim().split('\n').filter(l => l.length > 0);
      
      let entries: AuditEntry[] = lines.map(line => JSON.parse(line));

      // Apply filters
      if (filters.deviceId) {
        entries = entries.filter(e => e.deviceId === filters.deviceId);
      }
      if (filters.userId) {
        entries = entries.filter(e => e.userId === filters.userId);
      }
      if (filters.action) {
        entries = entries.filter(e => e.action === filters.action);
      }
      if (filters.startDate) {
        entries = entries.filter(e => new Date(e.timestamp) >= filters.startDate!);
      }
      if (filters.endDate) {
        entries = entries.filter(e => new Date(e.timestamp) <= filters.endDate!);
      }

      // Apply limit
      if (filters.limit) {
        entries = entries.slice(-filters.limit);
      }

      return entries;
    } catch (error) {
      console.error('Failed to read audit log:', error);
      return [];
    }
  }

  /**
   * Verify HMAC chain integrity
   */
  verifyChain(): { valid: boolean; totalEntries: number; errorIndex?: number } {
    if (!existsSync(this.logPath)) {
      return { valid: true, totalEntries: 0 };
    }

    try {
      const content = readFileSync(this.logPath, 'utf-8');
      const lines = content.trim().split('\n').filter(l => l.length > 0);
      
      let prevHash = 'GENESIS';

      for (let i = 0; i < lines.length; i++) {
        const entry: AuditEntry = JSON.parse(lines[i]);

        // Verify prevHash chain
        if (entry.prevHash !== prevHash) {
          return { valid: false, totalEntries: lines.length, errorIndex: i };
        }

        // Verify HMAC
        const entryWithoutHmac: Omit<AuditEntry, 'hmac'> = {
          timestamp: entry.timestamp,
          deviceId: entry.deviceId,
          userId: entry.userId,
          action: entry.action,
          command: entry.command,
          args: entry.args,
          result: entry.result,
          error: entry.error,
          prevHash: entry.prevHash,
        };

        const payload = JSON.stringify(entryWithoutHmac);
        const expectedHmac = hmacSha256(this.hmacSecret, payload);

        if (expectedHmac !== entry.hmac) {
          return { valid: false, totalEntries: lines.length, errorIndex: i };
        }

        prevHash = entry.hmac;
      }

      return { valid: true, totalEntries: lines.length };
    } catch (error) {
      console.error('Failed to verify audit chain:', error);
      return { valid: false, totalEntries: 0, errorIndex: 0 };
    }
  }

  /**
   * Rotate log file if it exceeds size limit
   */
  private checkRotation(): void {
    try {
      const stats = statSync(this.logPath);
      const sizeMB = stats.size / (1024 * 1024);

      if (sizeMB > this.rotationSizeMB) {
        const timestamp = new Date().toISOString().replace(/:/g, '-');
        const rotatedPath = this.logPath.replace('.log', `.${timestamp}.log`);
        renameSync(this.logPath, rotatedPath);
        
        // Reset last hash for new file
        this.lastHash = 'GENESIS';
        
        console.log(`Audit log rotated: ${rotatedPath}`);
      }
    } catch (error) {
      console.error('Failed to check log rotation:', error);
    }
  }
}
