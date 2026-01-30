import { useState } from 'react';
import { useStore } from '@/store';
import { Smartphone, Circle, QrCode, X, Plus } from 'lucide-react';
import QRCode from 'qrcode.react';
import { formatDistanceToNow } from 'date-fns';

export default function DevicePanel() {
  const { devices, selectedDeviceId, setSelectedDeviceId } = useStore();
  const [showPairModal, setShowPairModal] = useState(false);
  const [pairingCode, setPairingCode] = useState('');

  const generatePairingCode = () => {
    // Generate a random pairing code
    const code = Array.from({ length: 6 }, () =>
      'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]
    ).join('');
    setPairingCode(code);
  };

  const handlePairDevice = () => {
    generatePairingCode();
    setShowPairModal(true);
  };

  const selectedDevice = devices.find((d) => d.id === selectedDeviceId);

  return (
    <div className="space-y-4 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Devices</h2>
        <button
          onClick={handlePairDevice}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/20 text-primary hover:bg-primary/30 transition-colors text-sm"
        >
          <Plus className="w-4 h-4" />
          Pair New
        </button>
      </div>

      {/* Device List */}
      <div className="flex-1 space-y-2 overflow-auto">
        {devices.length === 0 ? (
          <div className="glass rounded-lg p-4 text-center text-sm text-muted-foreground">
            No devices connected. Click "Pair New" to add a device.
          </div>
        ) : (
          devices.map((device) => (
            <button
              key={device.id}
              onClick={() => setSelectedDeviceId(device.id)}
              className={`w-full glass rounded-lg p-4 text-left transition-all hover:scale-[1.02] ${
                device.id === selectedDeviceId ? 'ring-2 ring-primary' : ''
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <Smartphone className="w-5 h-5 mt-0.5 text-primary" />
                  <div>
                    <div className="font-medium">{device.name}</div>
                    <div className="text-xs text-muted-foreground">{device.id}</div>
                  </div>
                </div>
                <Circle
                  className={`w-3 h-3 fill-current ${
                    device.online ? 'text-green-500' : 'text-gray-500'
                  }`}
                />
              </div>

              {device.lastSeen && (
                <div className="text-xs text-muted-foreground mt-2">
                  Last seen {formatDistanceToNow(new Date(device.lastSeen), { addSuffix: true })}
                </div>
              )}

              {/* Capabilities */}
              {device.capabilities && device.capabilities.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-3">
                  {device.capabilities.slice(0, 3).map((cap) => (
                    <span
                      key={cap}
                      className="px-2 py-0.5 rounded text-xs bg-secondary/40 text-secondary-foreground"
                    >
                      {cap}
                    </span>
                  ))}
                  {device.capabilities.length > 3 && (
                    <span className="px-2 py-0.5 rounded text-xs bg-secondary/40 text-secondary-foreground">
                      +{device.capabilities.length - 3} more
                    </span>
                  )}
                </div>
              )}
            </button>
          ))
        )}
      </div>

      {/* Selected Device Details */}
      {selectedDevice && (
        <div className="glass rounded-lg p-4">
          <h3 className="font-semibold mb-2">Device Details</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status</span>
              <span className={selectedDevice.online ? 'text-green-500' : 'text-gray-500'}>
                {selectedDevice.online ? 'Online' : 'Offline'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Type</span>
              <span>{selectedDevice.deviceType || 'Unknown'}</span>
            </div>
            {selectedDevice.batteryLevel !== undefined && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Battery</span>
                <span>{selectedDevice.batteryLevel}%</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Capabilities</span>
              <span>{selectedDevice.capabilities?.length || 0}</span>
            </div>
          </div>
        </div>
      )}

      {/* Pairing Modal */}
      {showPairModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="glass-light rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Pair New Device</h3>
              <button
                onClick={() => setShowPairModal(false)}
                className="p-1 rounded hover:bg-secondary/20"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Scan this QR code with your device's Jarvis agent to pair:
              </p>

              {/* QR Code */}
              <div className="flex justify-center p-6 bg-white rounded-lg">
                <QRCode
                  value={JSON.stringify({
                    type: 'jarvis-pairing',
                    code: pairingCode,
                    orchestrator: useStore.getState().config.wsUrl,
                  })}
                  size={200}
                  level="H"
                />
              </div>

              {/* Pairing Code */}
              <div className="text-center">
                <p className="text-xs text-muted-foreground mb-1">Manual pairing code:</p>
                <p className="text-2xl font-mono font-bold tracking-wider">{pairingCode}</p>
              </div>

              <div className="text-xs text-muted-foreground text-center">
                This code expires in 5 minutes
              </div>

              <button
                onClick={() => {
                  generatePairingCode();
                }}
                className="w-full px-4 py-2 rounded-lg bg-secondary/20 hover:bg-secondary/30 transition-colors text-sm"
              >
                Generate New Code
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
