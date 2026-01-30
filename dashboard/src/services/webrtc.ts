import type { WebRTCConnection } from '@/types';

export class WebRTCService {
  private connections: Map<string, WebRTCConnection> = new Map();
  private configuration: RTCConfiguration = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ],
  };

  async createConnection(deviceId: string, onSignal: (signalType: string, data: any) => void): Promise<RTCPeerConnection> {
    const pc = new RTCPeerConnection(this.configuration);

    const connection: WebRTCConnection = {
      deviceId,
      peerConnection: pc,
      stream: null,
      status: 'connecting',
      latency: 0,
    };

    this.connections.set(deviceId, connection);

    // ICE candidate handler
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        onSignal('ice_candidate', event.candidate);
      }
    };

    // Connection state change
    pc.onconnectionstatechange = () => {
      console.log(`[WebRTC] Connection state: ${pc.connectionState}`);
      
      switch (pc.connectionState) {
        case 'connected':
          connection.status = 'connected';
          break;
        case 'disconnected':
        case 'failed':
          connection.status = 'failed';
          break;
      }
    };

    // Track handler (receive video stream)
    pc.ontrack = (event) => {
      console.log('[WebRTC] Received track:', event.track.kind);
      connection.stream = event.streams[0];
    };

    return pc;
  }

  async createOffer(deviceId: string): Promise<RTCSessionDescriptionInit> {
    const connection = this.connections.get(deviceId);
    if (!connection) {
      throw new Error(`No connection found for device ${deviceId}`);
    }

    const offer = await connection.peerConnection.createOffer({
      offerToReceiveAudio: true,
      offerToReceiveVideo: true,
    });

    await connection.peerConnection.setLocalDescription(offer);
    return offer;
  }

  async handleAnswer(deviceId: string, answer: RTCSessionDescriptionInit): Promise<void> {
    const connection = this.connections.get(deviceId);
    if (!connection) {
      throw new Error(`No connection found for device ${deviceId}`);
    }

    await connection.peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
  }

  async handleIceCandidate(deviceId: string, candidate: RTCIceCandidateInit): Promise<void> {
    const connection = this.connections.get(deviceId);
    if (!connection) {
      throw new Error(`No connection found for device ${deviceId}`);
    }

    await connection.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
  }

  getConnection(deviceId: string): WebRTCConnection | undefined {
    return this.connections.get(deviceId);
  }

  getStream(deviceId: string): MediaStream | null {
    return this.connections.get(deviceId)?.stream || null;
  }

  closeConnection(deviceId: string): void {
    const connection = this.connections.get(deviceId);
    if (connection) {
      connection.peerConnection.close();
      this.connections.delete(deviceId);
    }
  }

  closeAllConnections(): void {
    this.connections.forEach((connection) => {
      connection.peerConnection.close();
    });
    this.connections.clear();
  }
}

// Singleton instance
let webrtcInstance: WebRTCService | null = null;

export function getWebRTCService(): WebRTCService {
  if (!webrtcInstance) {
    webrtcInstance = new WebRTCService();
  }
  return webrtcInstance;
}
