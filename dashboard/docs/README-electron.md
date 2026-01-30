# JARVIS Nova Dashboard (Phase 2)

Cross-platform Electron desktop application for managing and controlling JARVIS-enabled devices.

## Features

- **Nova Core Visualization**: Animated concentric ring HUD showing connection status and device count
- **Real-time System Metrics**: CPU, RAM, temperature, disk I/O, and network monitoring
- **Device Management**: Pair, monitor, and control multiple devices
- **Command Composer**: Send commands with argument validation and macro recording
- **Audit Log**: Tamper-proof audit trail with HMAC verification
- **Camera Streaming**: Live WebRTC camera streams from devices
- **Confirmation Modal**: Security approval workflow for sensitive commands
- **Cross-Platform**: Runs on Linux, macOS, and Windows

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Desktop**: Electron 28
- **UI**: Tailwind CSS with glassmorphism effects
- **State**: Zustand
- **Charts**: Recharts
- **Real-time**: WebSocket + WebRTC
- **Icons**: Lucide React

## Prerequisites

- Node.js 18+ (LTS recommended)
- npm or yarn
- Phase 1 Orchestrator running (wss://localhost:8443/ws by default)

## Setup

### 1. Install Dependencies

```powershell
cd dashboard
npm install
```

This will install all required packages including:
- Electron, React, Vite, TypeScript
- Tailwind CSS, PostCSS
- Zustand, Recharts, lucide-react, qrcode.react
- date-fns, clsx, systeminformation
- electron-builder (for packaging)

### 2. Configure Connection

Edit the default orchestrator URL in `src/store.ts`:

```typescript
config: {
  wsUrl: 'wss://localhost:8443/ws', // Your Phase 1 orchestrator
  certPath: undefined,
}
```

Or configure via Settings panel after launch.

### 3. Development Mode

Run both Vite dev server and Electron:

```powershell
npm run dev:electron
```

This starts:
- Vite dev server on `http://localhost:5173` (hot reload enabled)
- Electron window pointing to dev server
- DevTools automatically opened

**Hot Reload**: Edit any `.tsx` or `.css` file and see changes instantly without restarting.

### 4. Build for Production

Build optimized production bundle:

```powershell
npm run build
```

Then run the production app:

```powershell
npm run build:electron
```

This creates an optimized Vite build in `dist/` and runs Electron with production settings.

## Packaging for Distribution

### Package for All Platforms

```powershell
npm run package:all
```

Creates installers in `dist/`:
- **Linux**: `.AppImage`, `.deb`, `.tar.gz`
- **macOS**: `.dmg`, `.zip`
- **Windows**: `.exe` (NSIS installer), portable `.exe`

### Platform-Specific Packaging

```powershell
# Linux only
npm run package:linux

# macOS only (requires macOS host)
npm run package:mac

# Windows only
npm run package:win
```

### electron-builder Configuration

See `package.json` → `build` section for customization:
- App ID: `com.jarvis.nova`
- Product Name: `JARVIS Nova`
- Copyright: `© 2024 JARVIS Project`
- Compression: `maximum`
- Publish: `never` (manual distribution)

## Architecture

### Main Process (`electron/main.js`)

Electron's Node.js backend handling:
- **Window Management**: Creates 1400x900 main window with dark theme
- **IPC Handlers**: Exposes system metrics, config, file access, macros
- **System Monitoring**: Uses `systeminformation` for CPU/RAM/disk/network/temp
- **Security**: Context isolation enabled, nodeIntegration disabled

**IPC API**:
- `system:metrics` → `{ cpuUsage, memoryUsage, temperature, diskRead, diskWrite, networkRx, networkTx, memoryTotal }`
- `config:get` → Returns app config
- `config:set` → Saves app config
- `file:readCert` → Reads TLS certificate
- `macros:list` → Lists saved macros
- `macros:save` → Saves macro to disk
- `macros:delete` → Deletes macro

### Preload Script (`electron/preload.js`)

Secure bridge using `contextBridge`:
- Exposes safe APIs to renderer process
- No direct Node.js access from UI
- Typed `window.electronAPI` interface

### Renderer Process (`src/`)

React UI running in Chromium:

**State Management (`src/store.ts`)**:
- Zustand store with 30+ state properties
- Connection state, devices, metrics, audit log
- Command history, macros, confirmations
- Config, theme, UI state

**Services (`src/services/`)**:

1. **WebSocket (`websocket.ts`)**:
   - Auto-reconnect with exponential backoff (1s → 30s max)
   - 30-second heartbeat
   - Message handler subscriptions
   - Command sending with unique IDs
   - Confirmation responses
   - WebRTC signaling relay

2. **WebRTC (`webrtc.ts`)**:
   - Peer connection management per device
   - STUN server configuration (Google STUN)
   - Offer/answer SDP exchange
   - ICE candidate handling
   - Remote stream tracking

**Components (`src/components/`)**:

- `NovaCore`: Animated SVG ring visualization
- `SystemMetrics`: Real-time charts (CPU, RAM, network)
- `DevicePanel`: Device list, pairing modal, QR codes
- `CommandComposer`: Command selection, arguments, macro recorder
- `AuditLog`: Paginated table with filters and export
- `CameraTile`: WebRTC video player with controls
- `ConfirmationModal`: Approval workflow with countdown timer
- `Settings`: Configuration panel
- `Header`: Theme toggle, connection status
- `Sidebar`: Navigation menu

## WebSocket Protocol

Connect to Phase 1 orchestrator at `wss://localhost:8443/ws`.

### Messages Sent by Dashboard

```typescript
// Subscribe to events
{
  type: 'subscribe',
  events: ['device_status', 'audit_entry', 'command_response', 'confirmation_request']
}

// Send command
{
  type: 'command',
  deviceId: 'device-uuid',
  command: 'screenshot',
  arguments: {},
  commandId: 'generated-uuid',
  nonce: timestamp
}

// Confirmation response
{
  type: 'confirmation_response',
  commandId: 'command-uuid',
  approved: true,
  passphrase: 'optional'
}

// WebRTC signaling
{
  type: 'webrtc_signal',
  deviceId: 'device-uuid',
  signal: { type: 'offer', sdp: '...' }
}
```

### Messages Received by Dashboard

```typescript
// Device status update
{
  type: 'device_status',
  payload: {
    id: 'device-uuid',
    name: 'My Phone',
    online: true,
    lastSeen: timestamp,
    capabilities: ['screenshot', 'camera_stream', 'location'],
    batteryLevel: 85
  }
}

// Device list
{
  type: 'device_list',
  payload: [/* array of devices */]
}

// Audit entry
{
  type: 'audit_entry',
  payload: {
    id: 'audit-uuid',
    timestamp: number,
    deviceId: 'device-uuid',
    action: 'command_executed',
    details: 'Screenshot taken',
    hmac: 'sha256-hex'
  }
}

// Command response
{
  type: 'command_response',
  payload: {
    commandId: 'command-uuid',
    success: true,
    output: 'Command result'
  }
}

// Confirmation request
{
  type: 'confirmation_request',
  payload: {
    commandId: 'command-uuid',
    deviceId: 'device-uuid',
    command: 'shell',
    arguments: { command: 'rm -rf /' },
    requiresPassphrase: true,
    reason: 'Dangerous command'
  }
}
```

## WebRTC Setup

The dashboard uses WebRTC for peer-to-peer camera streaming:

1. **Offer**: Dashboard creates offer via `webrtc.createOffer()`
2. **Signal**: Offer sent through WebSocket to orchestrator
3. **Answer**: Device responds with answer via orchestrator
4. **ICE**: Candidates exchanged through WebSocket
5. **Stream**: Video stream rendered in `<video>` element

**STUN Servers** (configured in `src/services/webrtc.ts`):
```typescript
const config = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};
```

For production, add TURN servers for NAT traversal.

## Keyboard Shortcuts

The dashboard supports keyboard shortcuts (to be implemented in `App.tsx`):

- `Ctrl+K`: Open command composer
- `Ctrl+P`: Open device panel
- `Ctrl+L`: Open audit log
- `Ctrl+,`: Open settings
- `Ctrl+Shift+D`: Toggle DevTools (dev mode)

## Troubleshooting

### Connection Issues

**Problem**: "Disconnected" status in bottom-right corner

**Solutions**:
1. Verify Phase 1 orchestrator is running: `wss://localhost:8443/ws`
2. Check firewall/antivirus isn't blocking port 8443
3. Verify TLS certificate if using custom cert
4. Check orchestrator logs for WebSocket errors
5. Try disabling certificate validation (dev only)

### Build Errors

**Problem**: `Cannot find module 'react'` or similar

**Solution**:
```powershell
rm -rf node_modules package-lock.json
npm install
```

**Problem**: TypeScript errors about implicit `any`

**Solution**: All expected before `npm install`. Run install first.

### Electron Won't Start

**Problem**: "Electron failed to install correctly"

**Solution**:
```powershell
npm rebuild electron
```

**Problem**: Blank window in production build

**Solution**: Check `dist/` folder exists after `npm run build`. Vite must build before Electron starts.

### WebRTC Stream Not Working

**Problem**: Camera tile shows "Start Stream" but nothing happens

**Solutions**:
1. Check device supports `camera_stream` capability
2. Verify device is online
3. Open DevTools → Console for WebRTC errors
4. Check ICE candidate exchange in Network tab
5. Ensure STUN/TURN servers are reachable
6. Try disabling firewall temporarily

### System Metrics Not Updating

**Problem**: Metrics show "Loading..." forever

**Solution**:
1. Verify `systeminformation` package installed
2. Check permissions on Linux/macOS: `sudo npm install -g systeminformation`
3. Restart Electron app
4. Check Electron main process logs

## Development Tips

### Hot Reload

Vite hot reload works for:
- ✅ React components (`.tsx`)
- ✅ CSS/Tailwind (`.css`)
- ✅ TypeScript utilities
- ❌ Electron main process (requires restart)
- ❌ Preload script (requires restart)

To reload Electron main:
```powershell
# Kill current process
# Re-run:
npm run dev:electron
```

### DevTools

Automatically opens in dev mode. Access via:
- `Ctrl+Shift+I` (Windows/Linux)
- `Cmd+Option+I` (macOS)
- Menu → View → Toggle Developer Tools

### Debugging

**Renderer Process**:
Use Chrome DevTools (Elements, Console, Network, Sources)

**Main Process**:
```powershell
# Terminal output shows console.log from main.js
npm run dev:electron
```

Or use VS Code debugging with `.vscode/launch.json`:
```json
{
  "type": "node",
  "request": "launch",
  "name": "Electron Main",
  "runtimeExecutable": "${workspaceFolder}/dashboard/node_modules/.bin/electron",
  "program": "${workspaceFolder}/dashboard/electron/main.js"
}
```

### Adding New Commands

1. Add to `COMMANDS` array in `src/components/CommandComposer.tsx`:
```typescript
{
  id: 'new_command',
  label: 'New Command',
  args: [
    { name: 'param1', type: 'string', required: true },
    { name: 'param2', type: 'number', required: false }
  ]
}
```

2. Update device capabilities check in orchestrator
3. Implement handler on device agent (Phase 1)

## Testing

```powershell
# Run unit tests (Vitest)
npm test

# Watch mode
npm run test:watch

# Coverage
npm run test:coverage
```

Test files: `src/**/*.test.ts` or `src/**/*.test.tsx`

## File Structure

```
dashboard/
├── electron/
│   ├── main.js           # Main process (Node.js backend)
│   └── preload.js        # IPC bridge (context isolation)
├── src/
│   ├── components/       # React components
│   │   ├── App.tsx       # Main component
│   │   ├── NovaCore.tsx  # Animated HUD
│   │   ├── SystemMetrics.tsx
│   │   ├── DevicePanel.tsx
│   │   ├── CommandComposer.tsx
│   │   ├── AuditLog.tsx
│   │   ├── CameraTile.tsx
│   │   ├── ConfirmationModal.tsx
│   │   ├── Settings.tsx
│   │   ├── Header.tsx
│   │   └── Sidebar.tsx
│   ├── services/         # Business logic
│   │   ├── websocket.ts  # WebSocket client
│   │   └── webrtc.ts     # WebRTC manager
│   ├── types.ts          # TypeScript interfaces
│   ├── store.ts          # Zustand state management
│   ├── main.tsx          # React entry point
│   └── index.css         # Global styles + Tailwind
├── index.html            # HTML template
├── package.json          # Dependencies + scripts
├── vite.config.ts        # Vite bundler config
├── tsconfig.json         # TypeScript config
├── tailwind.config.js    # Tailwind customization
└── README-electron.md    # This file
```

## Security Notes

1. **Context Isolation**: Enabled in `main.js` → renderer can't access Node.js directly
2. **Node Integration**: Disabled → uses `contextBridge` for IPC
3. **TLS**: Use `wss://` for WebSocket connections
4. **HMAC Verification**: Audit entries include HMAC for tamper detection
5. **Confirmation Modal**: Sensitive commands require manual approval
6. **Passphrase**: High-risk commands can require passphrase entry

## Performance

- **Vite**: Fast HMR (<200ms typical)
- **Electron**: Chromium 120+ with V8 optimizations
- **System Metrics**: Polled every 2 seconds (configurable)
- **WebSocket**: Heartbeat every 30 seconds
- **WebRTC**: Hardware-accelerated video decoding

## License

Part of the JARVIS Next-Gen AI project. See main repository LICENSE.

## Support

For issues, questions, or contributions:
1. Check this README first
2. Review Phase 1 orchestrator logs
3. Open issue with: OS, Electron version, error logs, screenshots
4. Include `npm run build` output for build issues

## Next Steps (Phase 2+)

- [ ] Implement keyboard shortcuts
- [ ] Add notification system
- [ ] Macro playback UI
- [ ] Multi-device command broadcast
- [ ] Plugin system for custom commands
- [ ] SQLite for audit log persistence
- [ ] Auto-update with `electron-updater`
- [ ] Encrypted config storage
- [ ] Multiple orchestrator profiles
- [ ] Remote desktop sharing (VNC/RDP)
