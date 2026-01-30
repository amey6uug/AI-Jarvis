import { useState } from 'react';
import { useStore } from '@/store';
import { Send, Circle as CircleIcon, History, Play, Square } from 'lucide-react';
import { getWebSocketService } from '@/services/websocket';

const COMMANDS = [
  { id: 'screenshot', label: 'Screenshot', args: [] },
  { id: 'camera_stream', label: 'Camera Stream', args: [{ name: 'duration', type: 'number', required: false }] },
  { id: 'location', label: 'Get Location', args: [] },
  { id: 'clipboard', label: 'Get Clipboard', args: [] },
  { id: 'notification', label: 'Send Notification', args: [{ name: 'message', type: 'string', required: true }] },
  { id: 'audio_record', label: 'Record Audio', args: [{ name: 'duration', type: 'number', required: true }] },
  { id: 'app_list', label: 'List Apps', args: [] },
  { id: 'app_launch', label: 'Launch App', args: [{ name: 'app', type: 'string', required: true }] },
  { id: 'shell', label: 'Run Shell Command', args: [{ name: 'command', type: 'string', required: true }] },
];

export default function CommandComposer() {
  const { selectedDeviceId, devices, addCommandToHistory, recordingMacro, setRecordingMacro, macros, setMacros } = useStore();
  const [selectedCommand, setSelectedCommand] = useState('');
  const [commandArgs, setCommandArgs] = useState<Record<string, any>>({});
  const [macroName, setMacroName] = useState('');

  const selectedDevice = devices.find((d) => d.id === selectedDeviceId);
  const command = COMMANDS.find((c) => c.id === selectedCommand);

  const handleArgChange = (argName: string, value: any) => {
    setCommandArgs((prev) => ({ ...prev, [argName]: value }));
  };

  const handleSendCommand = async () => {
    if (!selectedDevice || !command) return;

    const ws = getWebSocketService();
    const commandId = await ws.sendCommand(
      selectedDevice.id,
      command.id,
      commandArgs
    );

    addCommandToHistory({
      commandId,
      deviceId: selectedDevice.id,
      command: command.id,
      arguments: commandArgs,
      timestamp: Date.now(),
      status: 'pending',
    });

    // Add to macro if recording
    if (recordingMacro) {
      const macro = recordingMacro;
      macro.commands.push({
        command: command.id,
        arguments: commandArgs,
        delay: macro.commands.length > 0 ? 1000 : 0, // 1s delay between commands
      });
      setRecordingMacro({ ...macro });
    }

    // Reset form
    setCommandArgs({});
  };

  const handleStartRecording = () => {
    setRecordingMacro({
      name: '',
      commands: [],
      createdAt: Date.now(),
    });
    setMacroName('');
  };

  const handleStopRecording = async () => {
    if (!recordingMacro || !macroName) return;

    const macro = { ...recordingMacro, name: macroName };
    const updatedMacros = [...macros, macro];
    setMacros(updatedMacros);

    // Save to disk
    if (window.electronAPI) {
      await window.electronAPI.saveMacro(macro);
    }

    setRecordingMacro(null);
    setMacroName('');
  };

  const canSend = selectedDevice && selectedDevice.online && command && 
    command.args.every((arg: any) => !arg.required || commandArgs[arg.name]);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold mb-2">Command Composer</h2>
        <p className="text-muted-foreground">
          Send commands to connected devices
        </p>
      </div>

      {/* Macro Recorder */}
      <div className="glass rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">Macro Recorder</h3>
          {recordingMacro ? (
            <div className="flex items-center gap-2">
              <CircleIcon className="w-3 h-3 fill-red-500 text-red-500 animate-pulse" />
              <span className="text-sm text-red-500">Recording</span>
            </div>
          ) : (
            <span className="text-sm text-muted-foreground">Not recording</span>
          )}
        </div>

        {recordingMacro ? (
          <div className="space-y-3">
            <input
              type="text"
              value={macroName}
              onChange={(e) => setMacroName(e.target.value)}
              placeholder="Enter macro name..."
              className="w-full px-4 py-2 rounded-lg bg-secondary/20 border border-border/40 focus:border-primary focus:outline-none"
            />
            <div className="text-sm text-muted-foreground">
              Commands recorded: {recordingMacro.commands.length}
            </div>
            <button
              onClick={handleStopRecording}
              disabled={!macroName || recordingMacro.commands.length === 0}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/20 text-red-500 hover:bg-red-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Square className="w-4 h-4" />
              Stop Recording
            </button>
          </div>
        ) : (
          <button
            onClick={handleStartRecording}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/20 text-primary hover:bg-primary/30 transition-colors"
          >
            <Play className="w-4 h-4" />
            Start Recording
          </button>
        )}
      </div>

      {/* Command Selection */}
      <div className="glass rounded-lg p-6">
        <h3 className="font-semibold mb-4">Select Command</h3>

        {!selectedDevice ? (
          <div className="text-sm text-muted-foreground text-center py-8">
            Select a device from the Device Panel to send commands
          </div>
        ) : !selectedDevice.online ? (
          <div className="text-sm text-yellow-500 text-center py-8">
            Selected device is offline
          </div>
        ) : (
          <div className="space-y-4">
            {/* Command Type Grid */}
            <div className="grid grid-cols-3 gap-2">
              {COMMANDS.map((cmd) => (
                <button
                  key={cmd.id}
                  onClick={() => {
                    setSelectedCommand(cmd.id);
                    setCommandArgs({});
                  }}
                  className={`p-3 rounded-lg text-sm transition-colors ${
                    selectedCommand === cmd.id
                      ? 'bg-primary/20 text-primary ring-2 ring-primary'
                      : 'bg-secondary/20 hover:bg-secondary/30'
                  }`}
                >
                  {cmd.label}
                </button>
              ))}
            </div>

            {/* Command Arguments */}
            {command && command.args.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-border/40">
                <h4 className="font-medium text-sm">Arguments</h4>
                {command.args.map((arg: any) => (
                  <div key={arg.name}>
                    <label className="block text-sm mb-1">
                      {arg.name} {arg.required && <span className="text-red-500">*</span>}
                    </label>
                    {arg.type === 'string' ? (
                      <input
                        type="text"
                        value={commandArgs[arg.name] || ''}
                        onChange={(e) => handleArgChange(arg.name, e.target.value)}
                        className="w-full px-4 py-2 rounded-lg bg-secondary/20 border border-border/40 focus:border-primary focus:outline-none"
                        placeholder={`Enter ${arg.name}...`}
                      />
                    ) : (
                      <input
                        type="number"
                        value={commandArgs[arg.name] || ''}
                        onChange={(e) => handleArgChange(arg.name, parseFloat(e.target.value))}
                        className="w-full px-4 py-2 rounded-lg bg-secondary/20 border border-border/40 focus:border-primary focus:outline-none"
                        placeholder={`Enter ${arg.name}...`}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Send Button */}
            <button
              onClick={handleSendCommand}
              disabled={!canSend}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              <Send className="w-5 h-5" />
              Send Command
            </button>
          </div>
        )}
      </div>

      {/* Command History */}
      <div className="glass rounded-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <History className="w-5 h-5" />
          <h3 className="font-semibold">Recent Commands</h3>
        </div>

        <div className="space-y-2 max-h-64 overflow-auto">
          {useStore.getState().commandHistory.length === 0 ? (
            <div className="text-sm text-muted-foreground text-center py-4">
              No commands sent yet
            </div>
          ) : (
            useStore.getState().commandHistory.slice().reverse().map((cmd) => (
              <div key={cmd.commandId} className="p-3 rounded-lg bg-secondary/20 text-sm">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-mono font-medium">{cmd.command}</span>
                  <span className={`text-xs px-2 py-0.5 rounded ${
                    cmd.status === 'success' ? 'bg-green-500/20 text-green-500' :
                    cmd.status === 'error' ? 'bg-red-500/20 text-red-500' :
                    'bg-yellow-500/20 text-yellow-500'
                  }`}>
                    {cmd.status}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">
                  {new Date(cmd.timestamp).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
