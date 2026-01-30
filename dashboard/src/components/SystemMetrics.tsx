import { useStore } from '@/store';
import { LineChart, Line, ResponsiveContainer, Tooltip, AreaChart, Area } from 'recharts';
import { Cpu, MemoryStick, Thermometer, HardDrive, Network } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function SystemMetrics() {
  const { systemMetrics } = useStore();
  const [cpuHistory, setCpuHistory] = useState<number[]>([]);
  const [networkHistory, setNetworkHistory] = useState<{ rx: number; tx: number }[]>([]);

  // Update history for charts
  useEffect(() => {
    if (systemMetrics) {
      setCpuHistory((prev) => [...prev.slice(-29), systemMetrics.cpuUsage]);
      setNetworkHistory((prev) => [
        ...prev.slice(-29),
        { rx: systemMetrics.networkRx, tx: systemMetrics.networkTx },
      ]);
    }
  }, [systemMetrics]);

  if (!systemMetrics) {
    return (
      <div className="glass rounded-lg p-6">
        <h2 className="text-lg font-semibold mb-4">System Metrics</h2>
        <div className="text-sm text-muted-foreground">Loading metrics...</div>
      </div>
    );
  }

  const cpuChartData = cpuHistory.map((value, index) => ({ value, index }));
  const networkChartData = networkHistory.map((value, index) => ({ ...value, index }));

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B/s`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB/s`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB/s`;
  };

  const getTemperatureColor = (temp: number) => {
    if (temp < 50) return 'text-blue-400';
    if (temp < 70) return 'text-green-400';
    if (temp < 85) return 'text-yellow-400';
    return 'text-red-400';
  };

  return (
    <div className="space-y-4">
      {/* CPU Usage */}
      <div className="glass rounded-lg p-4">
        <div className="flex items-center gap-2 mb-3">
          <Cpu className="w-4 h-4 text-blue-400" />
          <span className="text-sm font-medium">CPU Usage</span>
        </div>
        <div className="text-2xl font-bold mb-2">
          {systemMetrics.cpuUsage.toFixed(1)}%
        </div>
        <ResponsiveContainer width="100%" height={60}>
          <AreaChart data={cpuChartData}>
            <defs>
              <linearGradient id="cpuGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.8} />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="value"
              stroke="#3b82f6"
              fill="url(#cpuGradient)"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Memory Usage */}
      <div className="glass rounded-lg p-4">
        <div className="flex items-center gap-2 mb-3">
          <MemoryStick className="w-4 h-4 text-purple-400" />
          <span className="text-sm font-medium">Memory</span>
        </div>
        <div className="text-2xl font-bold mb-2">
          {systemMetrics.memoryUsage.toFixed(1)}%
        </div>
        <div className="w-full bg-secondary/20 rounded-full h-2">
          <div
            className="bg-gradient-to-r from-purple-500 to-purple-400 h-2 rounded-full transition-all duration-500"
            style={{ width: `${systemMetrics.memoryUsage}%` }}
          />
        </div>
        <div className="text-xs text-muted-foreground mt-2">
          {(systemMetrics.memoryTotal * (1 - systemMetrics.memoryUsage / 100)).toFixed(1)} GB free
        </div>
      </div>

      {/* Temperature */}
      <div className="glass rounded-lg p-4">
        <div className="flex items-center gap-2 mb-3">
          <Thermometer className="w-4 h-4 text-orange-400" />
          <span className="text-sm font-medium">Temperature</span>
        </div>
        <div className={`text-2xl font-bold ${getTemperatureColor(systemMetrics.temperature)}`}>
          {systemMetrics.temperature.toFixed(1)}°C
        </div>
        <div className="text-xs text-muted-foreground mt-1">
          {systemMetrics.temperature < 50 && 'Cool'}
          {systemMetrics.temperature >= 50 && systemMetrics.temperature < 70 && 'Normal'}
          {systemMetrics.temperature >= 70 && systemMetrics.temperature < 85 && 'Warm'}
          {systemMetrics.temperature >= 85 && 'Hot'}
        </div>
      </div>

      {/* Disk I/O */}
      <div className="glass rounded-lg p-4">
        <div className="flex items-center gap-2 mb-3">
          <HardDrive className="w-4 h-4 text-green-400" />
          <span className="text-sm font-medium">Disk I/O</span>
        </div>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Read</span>
            <span className="font-medium">{formatBytes(systemMetrics.diskRead)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Write</span>
            <span className="font-medium">{formatBytes(systemMetrics.diskWrite)}</span>
          </div>
        </div>
      </div>

      {/* Network */}
      <div className="glass rounded-lg p-4">
        <div className="flex items-center gap-2 mb-3">
          <Network className="w-4 h-4 text-cyan-400" />
          <span className="text-sm font-medium">Network</span>
        </div>
        <div className="space-y-2 mb-3">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">↓ Download</span>
            <span className="font-medium text-cyan-400">{formatBytes(systemMetrics.networkRx)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">↑ Upload</span>
            <span className="font-medium text-green-400">{formatBytes(systemMetrics.networkTx)}</span>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={40}>
          <LineChart data={networkChartData}>
            <Line type="monotone" dataKey="rx" stroke="#06b6d4" strokeWidth={1.5} dot={false} />
            <Line type="monotone" dataKey="tx" stroke="#10b981" strokeWidth={1.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
