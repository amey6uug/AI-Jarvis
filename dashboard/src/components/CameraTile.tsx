import { useState, useEffect, useRef } from 'react';
import { useStore } from '@/store';
import { Video, VideoOff, Maximize, Volume2, VolumeX } from 'lucide-react';
import { getWebRTCService } from '@/services/webrtc';
import { getWebSocketService } from '@/services/websocket';

export default function CameraTile() {
  const { selectedDeviceId, devices } = useStore();
  const [streaming, setStreaming] = useState(false);
  const [muted, setMuted] = useState(false);
  const [connectionQuality, setConnectionQuality] = useState<'good' | 'fair' | 'poor'>('good');
  const videoRef = useRef<HTMLVideoElement>(null);

  const selectedDevice = devices.find((d) => d.id === selectedDeviceId);

  useEffect(() => {
    return () => {
      // Cleanup on unmount
      if (selectedDeviceId && streaming) {
        stopStream();
      }
    };
  }, []);

  const startStream = async () => {
    if (!selectedDevice) return;

    try {
      const webrtc = getWebRTCService();
      const ws = getWebSocketService();

      // Create WebRTC connection
      const connection = await webrtc.createConnection(
        selectedDevice.id,
        (signal) => {
          // Send signaling data through WebSocket
          ws.sendWebRTCSignal(selectedDevice.id, signal);
        }
      );

      // Create offer
      const offer = await webrtc.createOffer(selectedDevice.id);

      // Send offer through orchestrator
      ws.send({
        type: 'webrtc_offer',
        deviceId: selectedDevice.id,
        offer,
      });

      setStreaming(true);

      // Poll for stream
      const checkStream = setInterval(() => {
        const stream = webrtc.getStream(selectedDevice.id);
        if (stream && videoRef.current) {
          videoRef.current.srcObject = stream;
          clearInterval(checkStream);
        }
      }, 500);

      // Monitor connection quality
      const qualityInterval = setInterval(() => {
        const conn = webrtc.getConnection(selectedDevice.id);
        if (conn) {
          const latency = conn.latency || 0;
          if (latency < 100) setConnectionQuality('good');
          else if (latency < 300) setConnectionQuality('fair');
          else setConnectionQuality('poor');
        }
      }, 2000);

      return () => {
        clearInterval(checkStream);
        clearInterval(qualityInterval);
      };
    } catch (error) {
      console.error('Failed to start stream:', error);
      setStreaming(false);
    }
  };

  const stopStream = () => {
    if (!selectedDevice) return;

    const webrtc = getWebRTCService();
    webrtc.closeConnection(selectedDevice.id);

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setStreaming(false);
  };

  const toggleFullscreen = () => {
    if (videoRef.current) {
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else {
        videoRef.current.requestFullscreen();
      }
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !muted;
      setMuted(!muted);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold mb-2">Camera Stream</h2>
        <p className="text-muted-foreground">
          View live camera feed from selected device
        </p>
      </div>

      {/* Video Player */}
      <div className="glass rounded-lg overflow-hidden">
        <div className="relative bg-black aspect-video">
          {!selectedDevice ? (
            <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
              Select a device to view camera stream
            </div>
          ) : !selectedDevice.online ? (
            <div className="absolute inset-0 flex items-center justify-center text-yellow-500">
              Device is offline
            </div>
          ) : !streaming ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <button
                onClick={startStream}
                className="flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                <Video className="w-5 h-5" />
                Start Stream
              </button>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full h-full object-contain"
              />

              {/* Connection Quality Indicator */}
              <div className="absolute top-4 right-4">
                <div
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    connectionQuality === 'good'
                      ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                      : connectionQuality === 'fair'
                      ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                      : 'bg-red-500/20 text-red-400 border border-red-500/30'
                  }`}
                >
                  {connectionQuality.toUpperCase()}
                </div>
              </div>

              {/* Controls Overlay */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
                <div className="flex items-center justify-center gap-4">
                  <button
                    onClick={stopStream}
                    className="p-3 rounded-full bg-red-500/20 text-red-500 hover:bg-red-500/30 transition-colors"
                    title="Stop Stream"
                  >
                    <VideoOff className="w-5 h-5" />
                  </button>

                  <button
                    onClick={toggleMute}
                    className="p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                    title={muted ? 'Unmute' : 'Mute'}
                  >
                    {muted ? (
                      <VolumeX className="w-5 h-5" />
                    ) : (
                      <Volume2 className="w-5 h-5" />
                    )}
                  </button>

                  <button
                    onClick={toggleFullscreen}
                    className="p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                    title="Fullscreen"
                  >
                    <Maximize className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Stream Info */}
      {streaming && selectedDevice && (
        <div className="glass rounded-lg p-4">
          <h3 className="font-semibold mb-3">Stream Information</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Device:</span>
              <div className="font-medium">{selectedDevice.name}</div>
            </div>
            <div>
              <span className="text-muted-foreground">Status:</span>
              <div className="font-medium text-green-500">Live</div>
            </div>
            <div>
              <span className="text-muted-foreground">Connection:</span>
              <div className="font-medium capitalize">{connectionQuality}</div>
            </div>
            <div>
              <span className="text-muted-foreground">Protocol:</span>
              <div className="font-medium">WebRTC</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
