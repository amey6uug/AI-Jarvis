import { create } from 'zustand';
import type { Device, AuditEntry, SystemMetrics, AppConfig, Macro, ConfirmationRequest } from '@/types';

interface AppState {
  // Connection state
  wsConnected: boolean;
  orchestratorUrl: string;
  lastHeartbeat: Date | null;
  
  // Devices
  devices: Device[];
  selectedDeviceId: string | null;
  
  // System metrics
  systemMetrics: SystemMetrics | null;
  
  // Audit log
  auditEntries: AuditEntry[];
  auditFilter: {
    deviceId?: string;
    action?: string;
    startDate?: Date;
    endDate?: Date;
  };
  
  // Commands
  commandHistory: Array<{
    id: string;
    deviceId: string;
    command: string;
    timestamp: Date;
    status: 'pending' | 'success' | 'error';
    response?: string;
  }>;
  
  // Macros
  macros: Macro[];
  recordingMacro: boolean;
  currentMacro: Macro | null;
  
  // Confirmation
  pendingConfirmation: ConfirmationRequest | null;
  
  // Config
  config: AppConfig;
  
  // UI state
  theme: 'light' | 'dark';
  sidebarOpen: boolean;
  currentView: 'dashboard' | 'devices' | 'commands' | 'audit' | 'camera' | 'settings';
  
  // Actions
  setWsConnected: (connected: boolean) => void;
  setDevices: (devices: Device[]) => void;
  updateDevice: (device: Device) => void;
  setSelectedDeviceId: (id: string | null) => void;
  setSystemMetrics: (metrics: SystemMetrics | null) => void;
  addAuditEntry: (entry: AuditEntry) => void;
  setAuditFilter: (filter: any) => void;
  addCommandToHistory: (command: any) => void;
  updateCommandStatus: (id: string, status: string, response?: string) => void;
  setMacros: (macros: Macro[]) => void;
  addMacro: (macro: Macro) => void;
  deleteMacro: (id: string) => void;
  setRecordingMacro: (recording: boolean) => void;
  setCurrentMacro: (macro: Macro | null) => void;
  setPendingConfirmation: (confirmation: ConfirmationRequest | null) => void;
  setConfig: (config: Partial<AppConfig>) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  setCurrentView: (view: any) => void;
  setSidebarOpen: (open: boolean) => void;
}

export const useStore = create<AppState>((set) => ({
  // Initial state
  wsConnected: false,
  orchestratorUrl: 'https://localhost:8443',
  lastHeartbeat: null,
  devices: [],
  selectedDeviceId: null,
  systemMetrics: null,
  auditEntries: [],
  auditFilter: {},
  commandHistory: [],
  macros: [],
  recordingMacro: false,
  currentMacro: null,
  pendingConfirmation: null,
  config: {
    orchestratorUrl: 'https://localhost:8443',
    wsUrl: 'wss://localhost:8443/ws',
    autoReconnect: true,
    heartbeatInterval: 30000,
    theme: 'dark',
  },
  theme: 'dark',
  sidebarOpen: true,
  currentView: 'dashboard',

  // Actions
  setWsConnected: (connected) => set({ wsConnected: connected, lastHeartbeat: connected ? new Date() : null }),
  
  setDevices: (devices) => set({ devices }),
  
  updateDevice: (device) => set((state) => ({
    devices: state.devices.map((d) => (d.id === device.id ? device : d)),
  })),
  
  setSelectedDeviceId: (id) => set({ selectedDeviceId: id }),
  
  setSystemMetrics: (metrics) => set({ systemMetrics: metrics }),
  
  addAuditEntry: (entry) => set((state) => ({
    auditEntries: [entry, ...state.auditEntries].slice(0, 1000), // Keep last 1000
  })),
  
  setAuditFilter: (filter) => set({ auditFilter: filter }),
  
  addCommandToHistory: (command) => set((state) => ({
    commandHistory: [command, ...state.commandHistory].slice(0, 50), // Keep last 50
  })),
  
  updateCommandStatus: (id, status, response) => set((state) => ({
    commandHistory: state.commandHistory.map((cmd) =>
      cmd.id === id ? { ...cmd, status: status as any, response } : cmd
    ),
  })),
  
  setMacros: (macros) => set({ macros }),
  
  addMacro: (macro) => set((state) => ({
    macros: [...state.macros, macro],
  })),
  
  deleteMacro: (id) => set((state) => ({
    macros: state.macros.filter((m) => m.id !== id),
  })),
  
  setRecordingMacro: (recording) => set({ recordingMacro: recording }),
  
  setCurrentMacro: (macro) => set({ currentMacro: macro }),
  
  setPendingConfirmation: (confirmation) => set({ pendingConfirmation: confirmation }),
  
  setConfig: (config) => set((state) => ({
    config: { ...state.config, ...config },
  })),
  
  setTheme: (theme) => set({ theme }),
  
  setCurrentView: (view) => set({ currentView: view }),
  
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
}));
