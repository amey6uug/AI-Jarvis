import { useStore } from '@/store';
import { LayoutDashboard, Terminal, FileText, Video, Settings, ChevronLeft, ChevronRight } from 'lucide-react';

export default function Sidebar() {
  const { currentView, setCurrentView, sidebarOpen, setSidebarOpen } = useStore();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'commands', label: 'Commands', icon: Terminal },
    { id: 'audit', label: 'Audit Log', icon: FileText },
    { id: 'camera', label: 'Camera', icon: Video },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div
      className={`border-r border-border/40 backdrop-blur-sm bg-background/60 transition-all duration-300 ${
        sidebarOpen ? 'w-64' : 'w-16'
      }`}
    >
      <div className="flex flex-col h-full">
        {/* Toggle Button */}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-4 hover:bg-secondary/20 transition-colors flex items-center justify-center border-b border-border/40"
        >
          {sidebarOpen ? (
            <ChevronLeft className="w-5 h-5" />
          ) : (
            <ChevronRight className="w-5 h-5" />
          )}
        </button>

        {/* Navigation */}
        <nav className="flex-1 p-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;

            return (
              <button
                key={item.id}
                onClick={() => setCurrentView(item.id as any)}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-all mb-1 ${
                  isActive
                    ? 'bg-primary/20 text-primary'
                    : 'hover:bg-secondary/20 text-muted-foreground hover:text-foreground'
                }`}
                title={!sidebarOpen ? item.label : undefined}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {sidebarOpen && (
                  <span className="text-sm font-medium">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
