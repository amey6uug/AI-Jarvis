import { useState } from 'react';
import { useStore } from '@/store';
import { Save } from 'lucide-react';

export default function Settings() {
  const { config, setConfig } = useStore();
  const [wsUrl, setWsUrl] = useState(config.wsUrl);
  const [certPath, setCertPath] = useState(config.certPath || '');
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    const newConfig = {
      ...config,
      wsUrl,
      certPath,
    };

    setConfig(newConfig);

    if (window.electronAPI) {
      await window.electronAPI.setConfig(newConfig);
    }

    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold mb-2">Settings</h2>
        <p className="text-muted-foreground">
          Configure dashboard and connection settings
        </p>
      </div>

      {/* Connection Settings */}
      <div className="glass rounded-lg p-6">
        <h3 className="font-semibold mb-4">Connection</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Orchestrator WebSocket URL
            </label>
            <input
              type="text"
              value={wsUrl}
              onChange={(e) => setWsUrl(e.target.value)}
              placeholder="wss://localhost:8443/ws"
              className="w-full px-4 py-2 rounded-lg bg-secondary/20 border border-border/40 focus:border-primary focus:outline-none"
            />
            <p className="text-xs text-muted-foreground mt-1">
              The WebSocket URL of your Phase 1 orchestrator
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              TLS Certificate Path (Optional)
            </label>
            <input
              type="text"
              value={certPath}
              onChange={(e) => setCertPath(e.target.value)}
              placeholder="/path/to/cert.pem"
              className="w-full px-4 py-2 rounded-lg bg-secondary/20 border border-border/40 focus:border-primary focus:outline-none"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Path to custom TLS certificate for secure connections
            </p>
          </div>
        </div>
      </div>

      {/* Appearance Settings */}
      <div className="glass rounded-lg p-6">
        <h3 className="font-semibold mb-4">Appearance</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">Theme</div>
              <div className="text-sm text-muted-foreground">
                Managed via header theme toggle
              </div>
            </div>
            <div className="text-sm text-primary">
              Current: {useStore.getState().theme === 'dark' ? 'Dark' : 'Light'}
            </div>
          </div>
        </div>
      </div>

      {/* Security Settings */}
      <div className="glass rounded-lg p-6">
        <h3 className="font-semibold mb-4">Security</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">Audit Log Retention</div>
              <div className="text-sm text-muted-foreground">
                Keep audit logs for 30 days
              </div>
            </div>
            <div className="text-sm text-green-500">Enabled</div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">HMAC Verification</div>
              <div className="text-sm text-muted-foreground">
                Verify message authenticity
              </div>
            </div>
            <div className="text-sm text-green-500">Enabled</div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium">Command Confirmation</div>
              <div className="text-sm text-muted-foreground">
                Require approval for sensitive commands
              </div>
            </div>
            <div className="text-sm text-green-500">Enabled</div>
          </div>
        </div>
      </div>

      {/* About */}
      <div className="glass rounded-lg p-6">
        <h3 className="font-semibold mb-4">About</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Version</span>
            <span className="font-medium">2.0.0 (Phase 2)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Platform</span>
            <span className="font-medium capitalize">{window.electronAPI?.platform || 'Unknown'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Electron</span>
            <span className="font-medium">28.0.0</span>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <button
        onClick={handleSave}
        className={`w-full flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
          saved
            ? 'bg-green-500/20 text-green-500'
            : 'bg-primary text-primary-foreground hover:bg-primary/90'
        }`}
      >
        <Save className="w-5 h-5" />
        {saved ? 'Saved!' : 'Save Settings'}
      </button>
    </div>
  );
}
