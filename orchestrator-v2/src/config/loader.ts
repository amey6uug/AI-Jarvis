/**
 * Configuration loader for Jarvis Orchestrator
 */

import { readFileSync, existsSync } from 'fs';
import { ServerConfig } from '../types.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_CONFIG: ServerConfig = {
  host: '0.0.0.0',
  port: 8443,
  tls: {
    keyPath: path.join(__dirname, '../../config/keys/server.key'),
    certPath: path.join(__dirname, '../../config/keys/server.crt'),
    caPath: path.join(__dirname, '../../config/keys/ca.crt'),
    requestCert: true,
    rejectUnauthorized: false, // We validate manually
  },
  database: {
    path: path.join(__dirname, '../../data/registry.db'),
    encryptionKey: process.env.DB_ENCRYPTION_KEY || 'change-me-in-production',
  },
  audit: {
    logPath: path.join(__dirname, '../../logs/audit.log'),
    hmacSecret: process.env.AUDIT_HMAC_SECRET || 'change-me-in-production',
    rotationSizeMB: 100,
  },
  pairing: {
    tokenExpirySeconds: 300, // 5 minutes
    qrPrefix: 'jarvis://',
  },
  heartbeat: {
    intervalMs: 30000, // 30 seconds
    timeoutMs: 90000, // 90 seconds
  },
  ai: {
    stt: {
      engine: 'none',
    },
    llm: {
      engine: 'none',
    },
    tts: {
      engine: 'none',
    },
  },
};

export function loadConfig(): ServerConfig {
  const configPath = path.join(__dirname, '../../config/server.config.json');
  
  if (existsSync(configPath)) {
    try {
      const fileConfig = JSON.parse(readFileSync(configPath, 'utf-8'));
      return mergeConfig(DEFAULT_CONFIG, fileConfig);
    } catch (error) {
      console.error('Failed to parse config file, using defaults:', error);
      return DEFAULT_CONFIG;
    }
  }
  
  console.warn('Config file not found, using defaults. Create config/server.config.json to customize.');
  return DEFAULT_CONFIG;
}

function mergeConfig(defaults: ServerConfig, overrides: Partial<ServerConfig>): ServerConfig {
  return {
    ...defaults,
    ...overrides,
    tls: { ...defaults.tls, ...overrides.tls },
    database: { ...defaults.database, ...overrides.database },
    audit: { ...defaults.audit, ...overrides.audit },
    pairing: { ...defaults.pairing, ...overrides.pairing },
    heartbeat: { ...defaults.heartbeat, ...overrides.heartbeat },
    ai: {
      stt: { ...defaults.ai?.stt, ...overrides.ai?.stt },
      llm: { ...defaults.ai?.llm, ...overrides.ai?.llm },
      tts: { ...defaults.ai?.tts, ...overrides.ai?.tts },
    },
  };
}

export const config = loadConfig();
