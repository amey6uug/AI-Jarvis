# Phase 2: Electron Nova Dashboard & UX

## Executive Summary

**Goal**: Build a production-grade Electron desktop application that provides a Nova-style HUD interface for the Jarvis orchestrator, enabling real-time device management, command composition, audit monitoring, and WebRTC camera streaming.

**Timeline**: 10-15 days (7-10 days MVP + 3-5 days polish)

**Tech Stack**:
- **Frontend**: React 18 + TypeScript + Vite 5
- **UI Framework**: Tailwind CSS 3 + shadcn/ui components
- **Desktop**: Electron 28+ with IPC bridge
- **Real-time**: WebSocket client with auto-reconnect
- **Video**: WebRTC with local signaling
- **Testing**: Playwright + Vitest
- **Packaging**: electron-builder (Linux/macOS/Windows)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    ELECTRON MAIN PROCESS                        │
│                                                                 │
│  • Window management                                            │
│  • Certificate handling (mTLS)                                  │
│  • Auto-updater                                                 │
│  • System tray integration                                      │
│  • Deep link handler (jarvis://)                                │
│                                                                 │
│  IPC Bridge:                                                    │
│  - orchestrator:connect                                         │
│  - orchestrator:command                                         │
│  - system:metrics                                               │
│  - pairing:generate                                             │
└──────────────────────┬──────────────────────────────────────────┘
                       │
                       │ IPC
                       │
┌──────────────────────▼──────────────────────────────────────────┐
│                  ELECTRON RENDERER PROCESS                      │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │                    React Application                      │ │
│  │                                                           │ │
│  │  ┌─────────────────────────────────────────────────────┐ │ │
│  │  │             Nova HUD Layout                        │ │ │
│  │  │                                                     │ │ │
│  │  │  ┌──────────┐  ┌──────────┐  ┌──────────────────┐ │ │ │
│  │  │  │ System   │  │  Core    │  │  Device          │ │ │ │
│  │  │  │ Metrics  │  │  Visual  │  │  Management      │ │ │ │
│  │  │  │ (Left)   │  │ (Center) │  │  (Right)         │ │ │ │
│  │  │  │          │  │          │  │                  │ │ │ │
│  │  │  │ • CPU    │  │ Animated │  │ • Device List    │ │ │ │
│  │  │  │ • RAM    │  │ Concen-  │  │ • Pairing QR     │ │ │ │
│  │  │  │ • Temp   │  │ tric     │  │ • Status         │ │ │ │
│  │  │  │ • Network│  │ Rings    │  │ • Capabilities   │ │ │ │
│  │  │  │ • Disk   │  │          │  │                  │ │ │ │
│  │  │  └──────────┘  └──────────┘  └──────────────────┘ │ │ │
│  │  │                                                     │ │ │
│  │  │  ┌──────────────────────────────────────────────┐ │ │ │
│  │  │  │         Bottom Toolbar                       │ │ │ │
│  │  │  │                                              │ │ │ │
│  │  │  │ [Command]  [Audit]  [Camera]  [Settings]    │ │ │ │
│  │  │  └──────────────────────────────────────────────┘ │ │ │
│  │  └─────────────────────────────────────────────────┘ │ │
│  │                                                       │ │
│  │  ┌─────────────────────────────────────────────────┐ │ │
│  │  │         WebSocket Client Service                │ │ │
│  │  │                                                 │ │ │
│  │  │  • Connection management                        │ │ │
│  │  │  • Auto-reconnect (exponential backoff)         │ │ │
│  │  │  • Message dispatcher                           │ │ │
│  │  │  • Event emitter (React Context)                │ │ │
│  │  └─────────────────────────────────────────────────┘ │ │
│  │                                                       │ │
│  │  ┌─────────────────────────────────────────────────┐ │ │
│  │  │         WebRTC Client Service                   │ │ │
│  │  │                                                 │ │ │
│  │  │  • Peer connection management                   │ │ │
│  │  │  • Signaling via WebSocket                      │ │ │
│  │  │  • Local STUN configuration                     │ │ │
│  │  │  • Stream handling                              │ │ │
│  │  └─────────────────────────────────────────────────┘ │ │
│  └───────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

---

## Phase 2 Breakdown

### **Week 1: Core UI & Integration (7-10 days)**

#### Day 1-2: Project Setup & Scaffolding
- [x] Initialize Electron + Vite + React + TypeScript project
- [x] Configure Tailwind CSS + shadcn/ui
- [x] Set up electron-builder for multi-platform packaging
- [x] Create main/renderer IPC bridge
- [x] Configure hot reload for development
- [x] Set up Vitest + Playwright test environment

#### Day 3-4: Nova HUD Core Components
- [x] Implement animated concentric rings core visualization
  - SVG-based rendering with CSS animations
  - Pulse effect on connection events
  - Color states: green (healthy), yellow (degraded), red (offline)
  - Device count overlay
- [x] System metrics panel (left sidebar)
  - CPU usage with mini chart (os-utils)
  - RAM usage with bar chart
  - Temperature monitoring (systeminformation)
  - Network activity graph
  - Auto-refresh every 2 seconds
- [x] Responsive layout with glassmorphism design

#### Day 5-6: Device Management & Pairing
- [x] Device management panel (right sidebar)
  - Device list with card layout
  - Online/offline status badges
  - Last seen timestamp
  - Capability tags (visual chips)
  - Device detail drawer
- [x] Pairing UI
  - "Add Device" button → Modal
  - QR code generator (calls /api/pairing/qr)
  - QR display with auto-refresh
  - Manual pairing info input (for remote users)
  - Pairing success notification

#### Day 7-8: Command Composer & Real-time Telemetry
- [x] Command composer interface
  - Command type dropdown (9 commands)
  - Dynamic argument form based on command schema
  - Validation with error messages
  - Execute button with loading state
  - Command history sidebar (last 20 commands)
- [x] WebSocket integration
  - Connection to ws://localhost:8443/ws
  - Auto-reconnect with exponential backoff (1s → 30s)
  - Real-time device status updates
  - Command response handling
  - Connection health indicator in header

#### Day 9-10: Audit Log Viewer & Camera Tile MVP
- [x] Audit log viewer
  - Paginated table (50 entries per page)
  - Real-time log streaming via WebSocket
  - Filters: device, action, date range
  - HMAC verification status column
  - "Verify Chain" button (calls /api/audit/verify)
  - Export to CSV/JSON
- [x] WebRTC camera tile (basic)
  - Start/stop camera button
  - WebRTC peer connection setup
  - Signaling via orchestrator WebSocket
  - Video element with controls
  - Connection quality indicator

---

### **Week 2: Polish & Advanced Features (3-5 days)**

#### Day 11-12: Sensitive Action UX Pattern
- [x] Confirmation modal for sensitive commands
  - Triggered for: remote_shell, file_upload, accessibility_tap
  - Display: command details, device name, warning message
  - Timeout: 30s auto-deny with countdown
  - Actions: Approve / Deny
- [x] Biometric/passphrase hook (placeholder)
  - Architecture for future integration
  - Passphrase input field (optional)
  - Windows Hello / Touch ID integration points
- [x] Replay protection
  - Nonce generation for each confirmation
  - Nonce validation on orchestrator
  - Expired confirmation rejection

#### Day 13: Macro System
- [x] Macro recorder
  - Record sequence of commands
  - Save macro with name/description
  - Macro library storage (localStorage)
- [x] Macro player
  - Execute macro with delay configuration
  - Pause/resume controls
  - Macro execution log

#### Day 14: Signed Updates UI
- [x] Update checker integration
  - Check for updates on launch
  - Update notification banner
  - Download progress indicator
  - Install and restart button
- [x] Release notes display
  - Changelog modal
  - Version comparison

#### Day 15: Final Polish
- [x] Dark/light theme toggle
- [x] Keyboard shortcuts
  - Ctrl+K: Command palette
  - Ctrl+P: Pairing modal
  - Ctrl+L: Audit log
  - Ctrl+,: Settings
- [x] Settings panel
  - Orchestrator URL configuration
  - Auto-reconnect toggle
  - Log level selection
  - Export settings
- [x] Performance optimization
  - Virtualized lists for devices/logs
  - Debounced search inputs
  - Memoized components

---

## Parallel Work Stream: Operations & Documentation

### **Phase 1 Operationalization (2-3 days)**

#### Acceptance Testing
```bash
# 1. Run full test suite
cd orchestrator-v2
npm test -- --coverage

# 2. Start orchestrator
npm start

# 3. Run pairing simulation
node ../tools/pairing-sim.js

# 4. Verify audit chain
node ../tools/audit-verify.js logs/audit.log

# 5. Load test (50 concurrent connections)
npm run test:load

# 6. Security scan
npm audit
npm run lint:security
```

**Deliverable**: `PHASE1-ACCEPTANCE-RESULTS.md` with:
- Test coverage report (target: >80%)
- Performance benchmarks (latency, throughput)
- Security scan results
- Load test results
- All logs attached

#### Certificate/Token Rotation
```bash
# Create rotation script
./tools/rotate-certs.sh --backup

# Test workflow:
# 1. Backup existing certs
# 2. Generate new CA
# 3. Re-issue all client certs
# 4. Update server cert
# 5. Restart orchestrator
# 6. Re-pair one device
# 7. Verify connection
```

**Deliverable**: `tools/rotate-certs.sh` + `ROTATION-GUIDE.md`

#### Backup & Restore
```bash
# Backup script
./tools/backup.sh

# Creates:
# - backup-YYYY-MM-DD/
#   - registry.db.enc
#   - audit.log
#   - certs/ (excluding private keys)
#   - config/

# Restore script
./tools/restore.sh backup-2025-11-05

# Verify:
# - Database integrity
# - Audit chain (HMAC verification)
# - Device count matches
```

**Deliverable**: `tools/backup.sh` + `tools/restore.sh` + `BACKUP-GUIDE.md`

#### Service Watchdog Validation
```bash
# Linux (systemd)
sudo systemctl restart jarvis
sudo systemctl status jarvis
# Check auto-restart after crash

# macOS (launchd)
launchctl stop com.jarvis.orchestrator
launchctl start com.jarvis.orchestrator

# Windows (NSSM)
nssm restart jarvis
# Or simulate crash and verify restart
```

**Deliverable**: `WATCHDOG-TEST-RESULTS.md`

---

### **Parallel: Hardware Requirements Documentation**

**Add to `orchestrator-v2/README.md`:**

#### Hardware Requirements

| Component | Minimum | Recommended | High-End |
|-----------|---------|-------------|----------|
| **CPU** | 4 cores @ 2.0 GHz | 8 cores @ 3.0 GHz | 16+ cores @ 3.5+ GHz |
| **RAM** | 8 GB | 16 GB | 32+ GB |
| **GPU** | Integrated | GTX 1060 / RX 580 | RTX 3060+ / RX 6700+ |
| **Disk** | 50 GB SSD | 200 GB NVMe | 500+ GB NVMe |
| **Network** | 100 Mbps | 1 Gbps | 10 Gbps |

#### Local AI Model Sizing

**Speech-to-Text (Whisper)**
| Model | Size | RAM | GPU VRAM | Accuracy | Speed |
|-------|------|-----|----------|----------|-------|
| tiny | 75 MB | 1 GB | N/A (CPU) | Good | ~10x RT |
| base | 150 MB | 1 GB | 1 GB | Better | ~7x RT |
| small | 500 MB | 2 GB | 2 GB | Great | ~4x RT |
| medium | 1.5 GB | 5 GB | 5 GB | Excellent | ~2x RT |
| large-v3 | 3 GB | 10 GB | 10 GB | Best | ~1x RT |

**Language Model (Llama)**
| Model | Size | RAM | GPU VRAM | Context | Use Case |
|-------|------|-----|----------|---------|----------|
| Llama 3.2 1B | 1 GB | 4 GB | 2 GB | 4K | Quick responses |
| Llama 3.2 3B | 3 GB | 8 GB | 4 GB | 8K | General assistant |
| Llama 3.1 8B | 8 GB | 16 GB | 8 GB | 128K | Advanced reasoning |
| Llama 3.1 70B | 70 GB | 128 GB | 48 GB (2x24) | 128K | Expert-level |

**Text-to-Speech (Coqui TTS)**
| Model | Size | RAM | GPU VRAM | Quality | Speed |
|-------|------|-----|----------|---------|-------|
| VITS Fast | 50 MB | 1 GB | N/A | Good | ~5x RT |
| VITS Quality | 200 MB | 2 GB | 1 GB | Excellent | ~2x RT |
| XTTS v2 | 2 GB | 4 GB | 4 GB | Human-like | ~1x RT |

**Recommendations**:
- **Budget Setup** (8GB RAM, integrated GPU): Whisper tiny + Llama 3.2 1B + VITS Fast
- **Standard Setup** (16GB RAM, GTX 1060): Whisper base + Llama 3.2 3B + VITS Quality
- **Performance Setup** (32GB RAM, RTX 3060): Whisper small + Llama 3.1 8B + XTTS v2
- **High-End Setup** (64GB+ RAM, RTX 4090): Whisper large-v3 + Llama 3.1 70B (quantized) + XTTS v2

---

### **Parallel: Security Compromise Drill**

**Create `tools/security-drill.sh`:**

```bash
#!/bin/bash
# Security compromise drill script

set -e

echo "=== JARVIS SECURITY COMPROMISE DRILL ==="
echo ""

# Scenario: Device X is compromised
COMPROMISED_DEVICE_ID="test-android-001"

echo "Scenario: Device '$COMPROMISED_DEVICE_ID' detected as compromised"
echo ""

# Step 1: Quarantine device
echo "Step 1: Quarantining device..."
curl -X POST https://localhost:8443/api/devices/$COMPROMISED_DEVICE_ID/quarantine \
  --cert certs/admin-client.crt \
  --key certs/admin-client.key \
  --cacert certs/ca.crt

# Step 2: Revoke token
echo "Step 2: Revoking all tokens for device..."
curl -X POST https://localhost:8443/api/tokens/revoke \
  -H "Content-Type: application/json" \
  -d "{\"deviceId\": \"$COMPROMISED_DEVICE_ID\"}" \
  --cert certs/admin-client.crt \
  --key certs/admin-client.key \
  --cacert certs/ca.crt

# Step 3: Revoke client certificate
echo "Step 3: Revoking client certificate..."
openssl ca -revoke certs/clients/$COMPROMISED_DEVICE_ID.crt \
  -keyfile certs/ca.key \
  -cert certs/ca.crt

openssl ca -gencrl -out certs/ca.crl \
  -keyfile certs/ca.key \
  -cert certs/ca.crt

# Step 4: Analyze audit log
echo "Step 4: Analyzing audit log for suspicious activity..."
node tools/audit-verify.js logs/audit.log --device $COMPROMISED_DEVICE_ID

# Step 5: Generate incident report
echo "Step 5: Generating incident report..."
node tools/incident-report.js \
  --device $COMPROMISED_DEVICE_ID \
  --output reports/incident-$(date +%Y%m%d-%H%M%S).json

echo ""
echo "=== DRILL COMPLETE ==="
echo "Device quarantined, tokens revoked, certificate revoked, audit analyzed."
echo "Review incident report in reports/ directory."
```

**Deliverable**: `tools/security-drill.sh` + `SECURITY-DRILL-GUIDE.md` + `tools/incident-report.js`

---

## Component Specifications

### 1. Nova Core Visualization

**File**: `dashboard/src/components/NovaCore.tsx`

```tsx
interface NovaCoreProps {
  status: 'healthy' | 'degraded' | 'offline';
  deviceCount: number;
  activeCommands: number;
}

// Features:
// - 3 concentric rings (CSS animations)
// - Pulse effect on connection events
// - Color gradient based on status
// - Device count in center
// - Active command counter
```

**Animation**: CSS keyframes for rotation + pulsing

---

### 2. System Metrics Panel

**File**: `dashboard/src/components/SystemMetrics.tsx`

```tsx
// Uses:
// - os-utils (CPU)
// - systeminformation (RAM, temp, network, disk)
// - recharts (mini charts)

// Metrics:
// 1. CPU: Percentage + 60s line chart
// 2. RAM: Used/Total + bar chart
// 3. Temperature: CPU/GPU temp + warning threshold
// 4. Network: Upload/download rates + 60s area chart
// 5. Disk I/O: Read/write rates

// Refresh: Every 2 seconds
// Charts: Retain 60s of data
```

---

### 3. Device Management Panel

**File**: `dashboard/src/components/DevicePanel.tsx`

```tsx
interface Device {
  id: string;
  name: string;
  isOnline: boolean;
  lastSeen: string;
  capabilities: string[];
  certFingerprint: string;
  osVersion: string;
}

// Features:
// - Device cards with status badges
// - Capability chips (color-coded)
// - Last seen timestamp (relative time)
// - Click to expand detail drawer
// - Pair new device button → Modal
// - Remove device button (with confirmation)
```

---

### 4. Pairing Modal

**File**: `dashboard/src/components/PairingModal.tsx`

```tsx
// Workflow:
// 1. Click "Pair New Device"
// 2. Modal opens
// 3. Call POST /api/pairing/qr
// 4. Display QR code (qrcode.react)
// 5. Show pairing info as text (fallback)
// 6. Auto-refresh QR every 5 minutes
// 7. Listen for pairing success event via WebSocket
// 8. Show success notification
// 9. Close modal

// Tabs:
// - QR Code (primary)
// - Manual Entry (for remote users)
```

---

### 5. Command Composer

**File**: `dashboard/src/components/CommandComposer.tsx`

```tsx
// Command definitions (from orchestrator):
const commands = [
  { id: 'open_url', label: 'Open URL', args: ['url'] },
  { id: 'send_notification', label: 'Send Notification', args: ['title', 'message'] },
  // ... 7 more
];

// Features:
// - Command type select (dropdown)
// - Dynamic form based on command schema
// - Validation (required, pattern, min/max)
// - Target device selector
// - Execute button with loading state
// - Command history sidebar (last 20)
// - Macro recorder toggle
```

---

### 6. Audit Log Viewer

**File**: `dashboard/src/components/AuditLog.tsx`

```tsx
// Features:
// - Paginated table (react-table)
// - Real-time updates (WebSocket subscription)
// - Columns: Timestamp, Device, User, Action, Command, Status, HMAC
// - Filters: Device dropdown, action dropdown, date range picker
// - "Verify Chain" button (calls /api/audit/verify)
// - Export button (CSV/JSON download)
// - HMAC status column (✓ valid, ✗ invalid, ? pending)

// Pagination: 50 entries per page
// Auto-scroll to bottom on new entry
```

---

### 7. WebRTC Camera Tile

**File**: `dashboard/src/components/CameraTile.tsx`

```tsx
// WebRTC flow:
// 1. User clicks "Start Camera" on device
// 2. Dashboard sends start_camera_stream command
// 3. Android agent creates offer → sends via WebSocket
// 4. Dashboard receives offer → creates answer
// 5. Dashboard sends answer via WebSocket
// 6. ICE candidates exchanged
// 7. Peer connection established
// 8. Video stream rendered in <video> element

// Features:
// - Start/stop button
// - Fullscreen toggle
// - Mute audio toggle
// - Connection quality indicator (green/yellow/red)
// - Latency display
// - Error handling with retry
```

---

### 8. Confirmation Modal

**File**: `dashboard/src/components/ConfirmationModal.tsx`

```tsx
interface ConfirmationRequest {
  commandId: string;
  deviceId: string;
  deviceName: string;
  command: string;
  args: Record<string, any>;
  reason: string;
  timeout: number; // seconds
  nonce: string;
}

// Features:
// - Modal triggered by sensitive command
// - Display command details (highlighted)
// - Warning message (red banner)
// - Optional passphrase input
// - Countdown timer (30s default)
// - Approve / Deny buttons
// - Auto-deny on timeout
// - Send confirmation response via WebSocket
// - Replay protection (nonce validation)
```

---

## WebSocket Message Protocol (Dashboard ↔ Orchestrator)

### Dashboard → Orchestrator

```typescript
// Connection authentication (if needed)
{
  type: "dashboard_auth",
  payload: {
    token: "admin-token-xyz"
  }
}

// Subscribe to real-time updates
{
  type: "subscribe",
  payload: {
    events: ["device_status", "command_response", "audit_entry", "pairing_success"]
  }
}

// Send command (alternative to REST API)
{
  type: "command",
  payload: {
    deviceId: "...",
    command: "open_url",
    args: { url: "https://..." }
  }
}

// Confirmation response
{
  type: "confirmation_response",
  payload: {
    commandId: "...",
    approved: true,
    nonce: "..."
  }
}

// WebRTC signaling
{
  type: "webrtc_signal",
  payload: {
    deviceId: "...",
    signalType: "offer" | "answer" | "ice_candidate",
    data: { ... }
  }
}
```

### Orchestrator → Dashboard

```typescript
// Device status update
{
  type: "device_status",
  payload: {
    deviceId: "...",
    isOnline: true,
    lastSeen: "2025-11-05T12:34:56Z"
  }
}

// Command response
{
  type: "command_response",
  payload: {
    commandId: "...",
    success: true,
    output: "..."
  }
}

// New audit entry
{
  type: "audit_entry",
  payload: {
    timestamp: "...",
    deviceId: "...",
    action: "...",
    // ... full entry
  }
}

// Pairing success
{
  type: "pairing_success",
  payload: {
    deviceId: "...",
    deviceName: "..."
  }
}

// Confirmation request
{
  type: "confirmation_request",
  payload: {
    commandId: "...",
    deviceId: "...",
    command: "remote_shell",
    args: { cmd: "rm -rf /" },
    reason: "Destructive command requires approval",
    timeout: 30,
    nonce: "..."
  }
}

// WebRTC signaling
{
  type: "webrtc_signal",
  payload: {
    deviceId: "...",
    signalType: "offer" | "answer" | "ice_candidate",
    data: { ... }
  }
}
```

---

## Testing Strategy

### Unit Tests (Vitest)
- Component rendering
- WebSocket client logic
- Command validation
- Confirmation flow
- Macro recording/playback

### Integration Tests (Playwright)
```typescript
test('Complete pairing flow', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.click('button:has-text("Pair New Device")');
  // ... verify QR generation, wait for pairing, verify device appears
});

test('Send command to device', async ({ page }) => {
  // ... select device, choose command, fill args, execute, verify response
});

test('Audit log verification', async ({ page }) => {
  // ... open audit log, click verify chain, check result
});
```

### Visual Regression Tests
- Screenshot comparisons for main views
- Theme switching validation

### Accessibility Tests
- Keyboard navigation
- Screen reader compatibility
- Focus management

---

## Packaging Configuration

**electron-builder.yml**:
```yaml
appId: com.jarvis.dashboard
productName: Jarvis Dashboard
copyright: Copyright © 2025

directories:
  output: dist-electron

files:
  - dist/
  - electron/
  - package.json

mac:
  category: public.app-category.developer-tools
  target:
    - dmg
    - zip
  icon: build/icon.icns
  hardenedRuntime: true
  gatekeeperAssess: false
  entitlements: build/entitlements.mac.plist
  entitlementsInherit: build/entitlements.mac.plist

linux:
  target:
    - AppImage
    - deb
    - tar.gz
  icon: build/icon.png
  category: Development

win:
  target:
    - nsis
    - portable
  icon: build/icon.ico

nsis:
  oneClick: false
  allowToChangeInstallationDirectory: true
  createDesktopShortcut: true
  createStartMenuShortcut: true
```

---

## Timeline Summary

| Phase | Days | Deliverables |
|-------|------|--------------|
| **Project Setup** | 1-2 | Electron scaffold, build config, IPC bridge |
| **Nova HUD Core** | 3-4 | Animated visualization, system metrics, layout |
| **Device Management** | 5-6 | Device panel, pairing UI, WebSocket integration |
| **Command & Audit** | 7-8 | Command composer, audit log viewer, real-time updates |
| **WebRTC Camera** | 9-10 | Camera tile, WebRTC setup, signaling |
| **Polish & Advanced** | 11-15 | Confirmation modal, macros, signed updates, themes |
| **Documentation** | Throughout | User guide, screenshots, keyboard shortcuts |
| **Operations** | Parallel | Acceptance tests, rotation, backup/restore, watchdog |

**Total**: 10-15 days (MVP in 7-10 days)

---

## Success Criteria

- [ ] Electron app launches on Linux/macOS/Windows
- [ ] Nova HUD displays and animates correctly
- [ ] Real-time system metrics update every 2s
- [ ] Pairing flow generates QR and successfully pairs device
- [ ] Device list shows online/offline status
- [ ] Commands can be sent and responses displayed
- [ ] Audit log streams in real-time with HMAC verification
- [ ] WebRTC camera stream displays video from Android agent
- [ ] Confirmation modal appears for sensitive commands
- [ ] Macros can be recorded and played back
- [ ] Signed updates can be downloaded and installed
- [ ] Keyboard shortcuts work correctly
- [ ] UI is responsive and accessible
- [ ] Integration tests pass (>90% coverage)
- [ ] Packaged builds for all platforms (AppImage, dmg, exe)

---

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| WebRTC complexity | Start with local-only setup, use simple STUN config, defer TURN to Phase 3 |
| Electron bundle size | Use code splitting, lazy loading, optimize dependencies |
| Real-time performance | Use React.memo, virtualized lists, debounced updates |
| Cross-platform packaging | Test early on all platforms, use electron-builder best practices |
| Certificate handling in Electron | Use node-forge or native crypto, store securely in system keychain |

---

## Next Steps

1. **Review this plan** and confirm priorities
2. **Run Phase 1 acceptance tests** to validate orchestrator
3. **Begin Day 1-2**: Scaffold Electron project
4. **Parallel work**: Hardware requirements doc + security drill

Ready to start implementation! 🚀
