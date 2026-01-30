import { useEffect } from 'react';
import { useStore } from '@/store';
import { getWebSocketService } from '@/services/websocket';
import Header from '@/components/Header';
import Sidebar from '@/components/Sidebar';
import NovaCore from '@/components/NovaCore';
import SystemMetrics from '@/components/SystemMetrics';
import DevicePanel from '@/components/DevicePanel';
import CommandComposer from '@/components/CommandComposer';
import AuditLog from '@/components/AuditLog';
import CameraTile from '@/components/CameraTile';
import ConfirmationModal from '@/components/ConfirmationModal';
import Settings from '@/components/Settings';

function App() {
  const { currentView, config, wsConnected, setWsConnected, theme } = useStore();

  useEffect(() => {
    // Apply theme
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    // Initialize WebSocket connection
    const ws = getWebSocketService(config.wsUrl);

    ws.connect()
      .then(() => {
        setWsConnected(true);
        ws.subscribeToEvents();
      })
      .catch((error) => {
        console.error('Failed to connect to orchestrator:', error);
        setWsConnected(false);
      });

    // Set up message handlers
    const unsubscribe = ws.subscribe((message) => {
      handleWebSocketMessage(message);
    });

    // Load system metrics
    startSystemMetricsPolling();

    return () => {
      unsubscribe();
      ws.disconnect();
    };
  }, [config.wsUrl, setWsConnected]);

  const handleWebSocketMessage = (message: any) => {
    const { setDevices, updateDevice, addAuditEntry, updateCommandStatus, setPendingConfirmation } = useStore.getState();

    switch (message.type) {
      case 'device_status':
        updateDevice(message.payload);
        break;
      
      case 'device_list':
        setDevices(message.payload);
        break;
      
      case 'audit_entry':
        addAuditEntry(message.payload);
        break;
      
      case 'command_response':
        updateCommandStatus(
          message.payload.commandId,
          message.payload.success ? 'success' : 'error',
          message.payload.output || message.payload.error
        );
        break;
      
      case 'confirmation_request':
        setPendingConfirmation(message.payload);
        break;
      
      case 'pairing_success':
        console.log('Device paired:', message.payload);
        // Could show a notification here
        break;
    }
  };

  const startSystemMetricsPolling = () => {
    const updateMetrics = async () => {
      if (window.electronAPI) {
        const metrics = await window.electronAPI.getSystemMetrics();
        if (metrics) {
          useStore.getState().setSystemMetrics(metrics);
        }
      }
    };

    updateMetrics();
    const interval = setInterval(updateMetrics, 2000); // Every 2 seconds

    return () => clearInterval(interval);
  };

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return (
          <div className="grid grid-cols-12 gap-4 h-full">
            {/* Left: System Metrics */}
            <div className="col-span-3 space-y-4">
              <SystemMetrics />
            </div>

            {/* Center: Nova Core */}
            <div className="col-span-6 flex items-center justify-center">
              <NovaCore />
            </div>

            {/* Right: Device Panel */}
            <div className="col-span-3">
              <DevicePanel />
            </div>
          </div>
        );
      
      case 'commands':
        return <CommandComposer />;
      
      case 'audit':
        return <AuditLog />;
      
      case 'camera':
        return <CameraTile />;
      
      case 'settings':
        return <Settings />;
      
      default:
        return <div>Unknown view</div>;
    }
  };

  return (
    <div className="flex h-screen bg-background text-foreground">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        
        <main className="flex-1 overflow-auto p-6">
          {renderView()}
        </main>
      </div>

      {/* Confirmation Modal */}
      <ConfirmationModal />

      {/* Connection status indicator */}
      <div className="fixed bottom-4 right-4">
        <div className={`px-3 py-1 rounded-full text-xs font-medium ${
          wsConnected 
            ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
            : 'bg-red-500/20 text-red-400 border border-red-500/30'
        }`}>
          {wsConnected ? '● Connected' : '● Disconnected'}
        </div>
      </div>
    </div>
  );
}

export default App;
