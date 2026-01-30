import { useStore } from '@/store';
import { Moon, Sun, Settings as SettingsIcon } from 'lucide-react';

export default function Header() {
  const { theme, setTheme, wsConnected, config } = useStore();

  return (
    <header className="border-b border-border/40 backdrop-blur-sm bg-background/60 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            JARVIS Nova
          </h1>
          <div className="text-sm text-muted-foreground">
            Next-Gen Device Control
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Connection Status */}
          <div className="flex items-center gap-2 text-sm">
            <div className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-green-500' : 'bg-red-500'} animate-pulse`} />
            <span className="text-muted-foreground">
              {config.wsUrl.replace('wss://', '').replace('ws://', '')}
            </span>
          </div>

          {/* Theme Toggle */}
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="p-2 rounded-lg hover:bg-secondary/20 transition-colors"
            title="Toggle theme"
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5 text-yellow-400" />
            ) : (
              <Moon className="w-5 h-5 text-blue-400" />
            )}
          </button>

          {/* Settings */}
          <button
            onClick={() => useStore.getState().setCurrentView('settings')}
            className="p-2 rounded-lg hover:bg-secondary/20 transition-colors"
            title="Settings"
          >
            <SettingsIcon className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
