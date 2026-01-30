import { useEffect, useState } from 'react';
import { useStore } from '@/store';

export default function NovaCore() {
  const { devices, wsConnected } = useStore();
  const [pulseKey, setPulseKey] = useState(0);

  const onlineDevices = devices.filter((d) => d.online).length;
  const totalDevices = devices.length;

  // Connection status color
  const getStatusColor = () => {
    if (!wsConnected) return '#ef4444'; // red-500
    if (onlineDevices === 0) return '#eab308'; // yellow-500
    return '#10b981'; // green-500
  };

  // Trigger pulse animation on events
  useEffect(() => {
    const { auditEntries } = useStore.getState();
    setPulseKey((prev) => prev + 1);
  }, [devices.length, onlineDevices]);

  return (
    <div className="relative w-96 h-96 flex items-center justify-center">
      {/* Nova Core SVG Rings */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 400 400"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Glow filter */}
          <filter id="glow">
            <feGaussianBlur stdDeviation="4" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Gradient for rings */}
          <radialGradient id="ringGradient">
            <stop offset="0%" stopColor={getStatusColor()} stopOpacity="0.8" />
            <stop offset="100%" stopColor={getStatusColor()} stopOpacity="0.2" />
          </radialGradient>
        </defs>

        {/* Outer Ring */}
        <circle
          cx="200"
          cy="200"
          r="160"
          fill="none"
          stroke="url(#ringGradient)"
          strokeWidth="2"
          filter="url(#glow)"
          className="animate-ring-pulse"
          style={{ animationDelay: '0s' }}
        />

        {/* Middle Ring */}
        <circle
          cx="200"
          cy="200"
          r="120"
          fill="none"
          stroke="url(#ringGradient)"
          strokeWidth="2"
          filter="url(#glow)"
          className="animate-ring-pulse"
          style={{ animationDelay: '0.33s' }}
        />

        {/* Inner Ring */}
        <circle
          cx="200"
          cy="200"
          r="80"
          fill="none"
          stroke="url(#ringGradient)"
          strokeWidth="2"
          filter="url(#glow)"
          className="animate-ring-pulse"
          style={{ animationDelay: '0.66s' }}
        />

        {/* Center Core */}
        <circle
          cx="200"
          cy="200"
          r="40"
          fill={getStatusColor()}
          opacity="0.3"
          filter="url(#glow)"
        />

        {/* Rotating ring segments */}
        <g className="animate-ring-rotate origin-center" style={{ transformOrigin: '200px 200px' }}>
          {[0, 120, 240].map((angle, i) => (
            <line
              key={i}
              x1="200"
              y1="200"
              x2="200"
              y2="60"
              stroke={getStatusColor()}
              strokeWidth="1"
              opacity="0.6"
              transform={`rotate(${angle} 200 200)`}
            />
          ))}
        </g>

        {/* Event pulse effect */}
        {pulseKey > 0 && (
          <circle
            key={pulseKey}
            cx="200"
            cy="200"
            r="40"
            fill="none"
            stroke={getStatusColor()}
            strokeWidth="2"
            opacity="0"
            className="animate-pulse-out"
          />
        )}
      </svg>

      {/* Center Text Overlay */}
      <div className="relative z-10 text-center">
        <div className="text-4xl font-bold mb-2" style={{ color: getStatusColor() }}>
          {onlineDevices}
        </div>
        <div className="text-sm text-muted-foreground">
          {onlineDevices === 1 ? 'Device' : 'Devices'} Online
        </div>
        {totalDevices > onlineDevices && (
          <div className="text-xs text-muted-foreground/60 mt-1">
            {totalDevices - onlineDevices} offline
          </div>
        )}
      </div>

      {/* Status Label */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 text-xs font-medium">
        <span style={{ color: getStatusColor() }}>
          {!wsConnected ? 'DISCONNECTED' : onlineDevices === 0 ? 'STANDBY' : 'ACTIVE'}
        </span>
      </div>
    </div>
  );
}
