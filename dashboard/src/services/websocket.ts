import type { Device, AuditEntry, WSMessage, ConfirmationRequest } from '@/types';

type MessageHandler = (message: WSMessage) => void;

export class WebSocketService {
  private ws: WebSocket | null = null;
  private url: string;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private reconnectDelay = 1000; // Start with 1s
  private messageHandlers: Set<MessageHandler> = new Set();
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private autoReconnect = true;

  constructor(url: string) {
    this.url = url;
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        console.log(`[WS] Connecting to ${this.url}...`);
        this.ws = new WebSocket(this.url);

        this.ws.onopen = () => {
          console.log('[WS] Connected successfully');
          this.reconnectAttempts = 0;
          this.reconnectDelay = 1000;
          this.startHeartbeat();
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const message: WSMessage = JSON.parse(event.data);
            console.log('[WS] Received:', message.type);
            this.notifyHandlers(message);
          } catch (error) {
            console.error('[WS] Failed to parse message:', error);
          }
        };

        this.ws.onerror = (error) => {
          console.error('[WS] Error:', error);
          reject(error);
        };

        this.ws.onclose = () => {
          console.log('[WS] Disconnected');
          this.stopHeartbeat();
          
          if (this.autoReconnect && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.scheduleReconnect();
          }
        };
      } catch (error) {
        reject(error);
      }
    });
  }

  private scheduleReconnect(): void {
    this.reconnectAttempts++;
    const delay = Math.min(this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1), 30000);
    
    console.log(`[WS] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
    
    setTimeout(() => {
      this.connect().catch((error) => {
        console.error('[WS] Reconnect failed:', error);
      });
    }, delay);
  }

  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.send({ type: 'dashboard_heartbeat', payload: {} });
      }
    }, 30000); // Every 30 seconds
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  send(message: WSMessage): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
      console.log('[WS] Sent:', message.type);
    } else {
      console.warn('[WS] Cannot send message, not connected');
    }
  }

  subscribe(handler: MessageHandler): () => void {
    this.messageHandlers.add(handler);
    return () => this.messageHandlers.delete(handler);
  }

  private notifyHandlers(message: WSMessage): void {
    this.messageHandlers.forEach((handler) => handler(message));
  }

  disconnect(): void {
    this.autoReconnect = false;
    this.stopHeartbeat();
    
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  // Command methods
  sendCommand(deviceId: string, command: string, args: Record<string, any>): string {
    const commandId = `cmd_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    this.send({
      type: 'command',
      payload: {
        commandId,
        deviceId,
        command,
        args,
      },
    });
    
    return commandId;
  }

  // Confirmation response
  sendConfirmationResponse(commandId: string, approved: boolean, nonce: string): void {
    this.send({
      type: 'confirmation_response',
      payload: {
        commandId,
        approved,
        nonce,
      },
    });
  }

  // Subscribe to events
  subscribeToEvents(): void {
    this.send({
      type: 'subscribe',
      payload: {
        events: ['device_status', 'command_response', 'audit_entry', 'pairing_success', 'confirmation_request'],
      },
    });
  }

  // WebRTC signaling
  sendWebRTCSignal(deviceId: string, signalType: 'offer' | 'answer' | 'ice_candidate', data: any): void {
    this.send({
      type: 'webrtc_signal',
      payload: {
        deviceId,
        signalType,
        data,
      },
    });
  }
}

// Singleton instance
let wsInstance: WebSocketService | null = null;

export function getWebSocketService(url?: string): WebSocketService {
  if (!wsInstance && url) {
    wsInstance = new WebSocketService(url);
  }
  
  if (!wsInstance) {
    throw new Error('WebSocket service not initialized');
  }
  
  return wsInstance;
}

export function resetWebSocketService(): void {
  if (wsInstance) {
    wsInstance.disconnect();
    wsInstance = null;
  }
}
