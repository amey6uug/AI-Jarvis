import { useState, useEffect } from 'react';
import { useStore } from '@/store';
import { AlertTriangle, Clock, X } from 'lucide-react';
import { getWebSocketService } from '@/services/websocket';

export default function ConfirmationModal() {
  const { pendingConfirmation, setPendingConfirmation } = useStore();
  const [passphrase, setPassphrase] = useState('');
  const [timeLeft, setTimeLeft] = useState(30);

  useEffect(() => {
    if (!pendingConfirmation) {
      setPassphrase('');
      setTimeLeft(30);
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleDeny();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [pendingConfirmation]);

  if (!pendingConfirmation) return null;

  const handleApprove = () => {
    const ws = getWebSocketService();
    ws.sendConfirmationResponse(
      pendingConfirmation.commandId,
      true,
      pendingConfirmation.requiresPassphrase ? passphrase : undefined
    );
    setPendingConfirmation(null);
  };

  const handleDeny = () => {
    const ws = getWebSocketService();
    ws.sendConfirmationResponse(pendingConfirmation.commandId, false);
    setPendingConfirmation(null);
  };

  const isValid = !pendingConfirmation.requiresPassphrase || passphrase.length > 0;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 animate-fadeIn">
      <div className="glass-light rounded-lg p-6 max-w-lg w-full mx-4 border-2 border-yellow-500/50">
        {/* Header */}
        <div className="flex items-start gap-3 mb-4">
          <AlertTriangle className="w-6 h-6 text-yellow-500 flex-shrink-0 mt-1" />
          <div className="flex-1">
            <h3 className="text-lg font-bold text-yellow-500">Confirmation Required</h3>
            <p className="text-sm text-muted-foreground mt-1">
              This command requires your approval before execution
            </p>
          </div>
          <button
            onClick={handleDeny}
            className="p-1 rounded hover:bg-secondary/20"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Countdown Timer */}
        <div className="flex items-center gap-2 mb-4 p-3 bg-yellow-500/10 rounded-lg border border-yellow-500/30">
          <Clock className="w-4 h-4 text-yellow-500" />
          <span className="text-sm font-medium">
            Auto-deny in <span className="font-bold text-yellow-500">{timeLeft}s</span>
          </span>
          <div className="flex-1 h-1 bg-yellow-500/20 rounded-full overflow-hidden ml-2">
            <div
              className="h-full bg-yellow-500 transition-all duration-1000 ease-linear"
              style={{ width: `${(timeLeft / 30) * 100}%` }}
            />
          </div>
        </div>

        {/* Command Details */}
        <div className="space-y-3 mb-6">
          <div>
            <label className="text-xs text-muted-foreground">Command</label>
            <div className="font-mono text-sm font-bold text-primary mt-1">
              {pendingConfirmation.command}
            </div>
          </div>

          {pendingConfirmation.arguments && Object.keys(pendingConfirmation.arguments).length > 0 && (
            <div>
              <label className="text-xs text-muted-foreground">Arguments</label>
              <div className="mt-1 space-y-1">
                {Object.entries(pendingConfirmation.arguments).map(([key, value]) => (
                  <div key={key} className="text-sm">
                    <span className="text-muted-foreground">{key}:</span>{' '}
                    <span className="font-medium">{String(value)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {pendingConfirmation.deviceId && (
            <div>
              <label className="text-xs text-muted-foreground">Target Device</label>
              <div className="text-sm font-medium mt-1">{pendingConfirmation.deviceId}</div>
            </div>
          )}

          {pendingConfirmation.reason && (
            <div>
              <label className="text-xs text-muted-foreground">Reason</label>
              <div className="text-sm mt-1">{pendingConfirmation.reason}</div>
            </div>
          )}
        </div>

        {/* Passphrase Input */}
        {pendingConfirmation.requiresPassphrase && (
          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">
              Enter Passphrase to Approve
            </label>
            <input
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="Enter passphrase..."
              className="w-full px-4 py-2 rounded-lg bg-secondary/20 border border-border/40 focus:border-primary focus:outline-none"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter' && isValid) {
                  handleApprove();
                }
              }}
            />
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            onClick={handleDeny}
            className="flex-1 px-4 py-2.5 rounded-lg bg-red-500/20 text-red-500 hover:bg-red-500/30 transition-colors font-medium"
          >
            Deny
          </button>
          <button
            onClick={handleApprove}
            disabled={!isValid}
            className={`flex-1 px-4 py-2.5 rounded-lg font-medium transition-colors ${
              isValid
                ? 'bg-green-500/20 text-green-500 hover:bg-green-500/30'
                : 'bg-secondary/20 text-muted-foreground cursor-not-allowed'
            }`}
          >
            Approve
          </button>
        </div>
      </div>
    </div>
  );
}
