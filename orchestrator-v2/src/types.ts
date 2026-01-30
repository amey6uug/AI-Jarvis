/**
 * Type definitions for Jarvis Next Gen Orchestrator
 */

export interface ServerConfig {
  host: string;
  port: number;
  tls: {
    keyPath: string;
    certPath: string;
    caPath: string;
    requestCert: boolean;
    rejectUnauthorized: boolean;
  };
  database: {
    path: string;
    encryptionKey: string;
  };
  audit: {
    logPath: string;
    hmacSecret: string;
    rotationSizeMB: number;
  };
  pairing: {
    tokenExpirySeconds: number;
    qrPrefix: string;
  };
  heartbeat: {
    intervalMs: number;
    timeoutMs: number;
  };
  ai?: {
    stt?: {
      engine: 'whisper.cpp' | 'none';
      modelPath?: string;
    };
    llm?: {
      engine: 'llama.cpp' | 'none';
      modelPath?: string;
    };
    tts?: {
      engine: 'coqui' | 'none';
      modelPath?: string;
    };
  };
}

export interface Device {
  id: string;
  name: string;
  publicKey: string;
  certificateFingerprint: string;
  capabilities: string[];
  sensitiveCapabilities: string[];
  pairedAt: string;
  lastSeen: string;
  isOnline: boolean;
}

export interface PairingRequest {
  deviceName: string;
  publicKey: string;
  capabilities: string[];
}

export interface PairingResponse {
  deviceId: string;
  serverCertFingerprint: string;
  clientCert: string;
  clientKey: string;
  wsUrl: string;
}

export interface PairingToken {
  token: string;
  host: string;
  port: number;
  serverFingerprint: string;
  expiresAt: string;
}

export interface WSMessage {
  type: 'auth' | 'heartbeat' | 'command' | 'command_response' | 'status' | 'error' | 'confirmation_request' | 'confirmation_response';
  id?: string;
  timestamp: string;
  payload?: any;
}

export interface Command {
  id: string;
  deviceId: string;
  command: string;
  args: Record<string, any>;
  userId?: string;
  requiresConfirmation: boolean;
  timestamp: string;
}

export interface CommandResponse {
  commandId: string;
  success: boolean;
  output?: any;
  error?: string;
  timestamp: string;
}

export interface AuditEntry {
  timestamp: string;
  deviceId: string;
  userId?: string;
  action: string;
  command?: string;
  args?: Record<string, any>;
  result?: 'success' | 'failure' | 'pending';
  error?: string;
  prevHash: string;
  hmac: string;
}

export interface CapabilityManifest {
  deviceId: string;
  capabilities: string[];
  sensitive: string[];
  issuedAt: string;
  issuer: string;
  signature?: string;
}

export interface CommandDefinition {
  name: string;
  description: string;
  capabilities: string[];
  requiresConfirmation: boolean;
  args: {
    [key: string]: {
      type: 'string' | 'number' | 'boolean' | 'array' | 'object';
      required: boolean;
      description: string;
      pattern?: string;
      min?: number;
      max?: number;
      enum?: any[];
    };
  };
}

export interface PendingConfirmation {
  commandId: string;
  deviceId: string;
  command: string;
  args: Record<string, any>;
  requestedAt: string;
  expiresAt: string;
}
