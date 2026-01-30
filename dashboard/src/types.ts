// Type definitions for Electron API
export interface ElectronAPI {
  getSystemMetrics: () => Promise<SystemMetrics | null>;
  getConfig: () => Promise<AppConfig>;
  setConfig: (config: Partial<AppConfig>) => Promise<{ success: boolean }>;
  readCert: (filePath: string) => Promise<string | null>;
  listMacros: () => Promise<Macro[]>;
  saveMacro: (macro: Macro) => Promise<{ success: boolean }>;
  deleteMacro: (macroId: string) => Promise<{ success: boolean }>;
  platform: string;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export interface SystemMetrics {
  cpu: {
    usage: number;
    cores: number[];
  };
  memory: {
    total: number;
    used: number;
    free: number;
    usagePercent: number;
  };
  disk: {
    readPerSec: number;
    writePerSec: number;
  };
  network: {
    rx: number;
    tx: number;
  };
  temperature: {
    main: number;
    max: number;
  };
}

export interface AppConfig {
  orchestratorUrl: string;
  wsUrl: string;
  autoReconnect: boolean;
  heartbeatInterval: number;
  theme: 'light' | 'dark';
}

export interface Device {
  id: string;
  name: string;
  isOnline: boolean;
  lastSeen: string;
  capabilities: string[];
  certFingerprint: string;
  osVersion?: string;
  pairedAt?: string;
}

export interface Command {
  id: string;
  command: string;
  args: Record<string, any>;
  needsConfirmation: boolean;
  description: string;
  argSchema: CommandArgument[];
}

export interface CommandArgument {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'url' | 'enum';
  required: boolean;
  description: string;
  pattern?: string;
  min?: number;
  max?: number;
  enum?: string[];
}

export interface AuditEntry {
  timestamp: string;
  deviceId: string;
  action: string;
  command?: string;
  args?: string;
  userId: string;
  prevHash: string;
  hmac: string;
  success?: boolean;
  error?: string;
}

export interface Macro {
  id: string;
  name: string;
  description: string;
  commands: MacroCommand[];
  createdAt: string;
  updatedAt: string;
}

export interface MacroCommand {
  deviceId: string;
  command: string;
  args: Record<string, any>;
  delay: number; // milliseconds
}

export interface WebRTCConnection {
  deviceId: string;
  peerConnection: RTCPeerConnection;
  stream: MediaStream | null;
  status: 'connecting' | 'connected' | 'disconnected' | 'failed';
  latency: number;
}

export interface WSMessage {
  type: string;
  payload: any;
}

export interface ConfirmationRequest {
  commandId: string;
  deviceId: string;
  deviceName: string;
  command: string;
  args: Record<string, any>;
  reason: string;
  timeout: number;
  nonce: string;
}
