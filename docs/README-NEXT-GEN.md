# Jarvis Next Gen - Advanced Local-First AI Assistant

**Production-grade, offline-first, always-on assistant with Nova-style dashboard**

---

## 🚀 Overview

Jarvis Next Gen is a **local-first, privacy-focused AI assistant** with:

- **🖥️ Electron Desktop Orchestrator** - Authoritative control center with Nova HUD
- **📱 Android Agent (Kotlin)** - Always-on background service
- **🔐 mTLS Security** - Certificate pinning, signed updates, audit chains
- **🌐 Offline-First** - Works over LAN, USB tether, Wi-Fi Direct
- **🎤 Local AI** - Whisper.cpp, Llama.cpp, Coqui TTS
- **📹 WebRTC Camera** - Real-time video streaming
- **🔒 Human-in-Loop** - Explicit confirmation for sensitive operations

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                 ORCHESTRATOR (Laptop)                    │
│  ┌────────────────────────────────────────────────────┐ │
│  │    Electron Nova Dashboard (React + Tailwind)      │ │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐        │ │
│  │  │  Core    │  │  System  │  │  Camera  │        │ │
│  │  │   Viz    │  │  Metrics │  │   Tile   │        │ │
│  │  └──────────┘  └──────────┘  └──────────┘        │ │
│  └─────────────────┬──────────────────────────────────┘ │
│                    │                                     │
│  ┌─────────────────▼──────────────────────────────────┐ │
│  │    Node.js Backend (TypeScript)                    │ │
│  │  • HTTPS Server (mTLS)                             │ │
│  │  • WebSocket Server (wss://)                       │ │
│  │  • Pairing API (QR generation)                     │ │
│  │  • Command Router                                  │ │
│  │  • Capability Enforcement                          │ │
│  │  • Audit Log (HMAC chain)                          │ │
│  │  • Encrypted SQLite Registry                       │ │
│  └─────────────────┬──────────────────────────────────┘ │
└────────────────────┼────────────────────────────────────┘
                     │ wss:// (mTLS)
                     │ Certificate Pinning
                     │
┌────────────────────▼────────────────────────────────────┐
│              ANDROID AGENT (Kotlin)                      │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Foreground Service (Always-On)                  │  │
│  │  • Auto-start on boot                            │  │
│  │  • Persistent notification                       │  │
│  └──────────────────┬───────────────────────────────┘  │
│                     │                                    │
│  ┌──────────────────▼───────────────────────────────┐  │
│  │  OkHttp WebSocket Client                         │  │
│  │  • Outbound connection only                      │  │
│  │  • Server cert pinning                           │  │
│  │  • Client mTLS cert                              │  │
│  │  • Exponential backoff reconnect                 │  │
│  └──────────────────┬───────────────────────────────┘  │
│                     │                                    │
│  ┌──────────────────▼───────────────────────────────┐  │
│  │  Command Dispatcher                              │  │
│  │  • open_url, screenshot, notification            │  │
│  │  • Camera WebRTC stream                          │  │
│  │  • Accessibility actions                         │  │
│  │  • Clipboard operations                          │  │
│  └──────────────────────────────────────────────────┘  │
│                                                          │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Security & Storage                              │  │
│  │  • Android Keystore (certs)                      │  │
│  │  • Offline command queue                         │  │
│  │  • Signed update verifier                        │  │
│  └──────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────┘
```

---

## 📦 Repository Structure

```
jarvis-next-gen/
├── orchestrator/              # Node.js + TypeScript backend
│   ├── src/
│   │   ├── server.ts          # HTTPS + WSS server
│   │   ├── pairing.ts         # QR generation, device pairing
│   │   ├── auth.ts            # mTLS, JWT validation
│   │   ├── ws-handler.ts      # WebSocket message routing
│   │   ├── commands/          # Command handlers
│   │   ├── storage/
│   │   │   ├── db.ts          # Encrypted SQLite
│   │   │   └── audit.ts       # HMAC-chained audit log
│   │   └── utils/
│   │       ├── certs.ts       # Certificate management
│   │       └── token-rotate.ts
│   ├── config/
│   │   ├── server.config.json
│   │   ├── capability-manifest-template.json
│   │   └── keys/              # Generated certs (gitignored)
│   ├── systemd/
│   │   └── jarvis.service
│   ├── scripts/
│   │   ├── sign-update.sh
│   │   └── verify-update.sh
│   └── README.md
│
├── electron-ui/               # Electron + React Nova Dashboard
│   ├── src/
│   │   ├── main.ts            # Electron main process
│   │   ├── preload.ts         # Secure IPC bridge
│   │   └── renderer/
│   │       ├── App.tsx        # Main React app
│   │       ├── components/
│   │       │   ├── CoreViz.tsx      # Nova core visualization
│   │       │   ├── SystemMetrics.tsx # CPU/RAM/Temp
│   │       │   ├── CameraTile.tsx   # WebRTC camera
│   │       │   └── DeviceList.tsx   # Connected agents
│   │       └── styles/
│   │           └── nova.css   # Nova theme
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── package.json
│
├── agent-android/             # Kotlin Android agent
│   ├── app/
│   │   ├── src/main/
│   │   │   ├── java/com/jarvisagent/
│   │   │   │   ├── MainService.kt        # Foreground service
│   │   │   │   ├── BootReceiver.kt       # Auto-start
│   │   │   │   ├── PairingActivity.kt    # QR scanner
│   │   │   │   ├── WebSocketClient.kt    # mTLS WebSocket
│   │   │   │   ├── CommandDispatcher.kt  # Command handlers
│   │   │   │   ├── AccessibilityBridge.kt
│   │   │   │   ├── CameraStreamer.kt     # WebRTC
│   │   │   │   ├── OfflineQueue.kt       # Command persistence
│   │   │   │   └── UpdateVerifier.kt     # Signed updates
│   │   │   ├── AndroidManifest.xml
│   │   │   └── res/
│   │   ├── build.gradle.kts
│   │   └── proguard-rules.pro
│   ├── gradle/
│   └── README.md
│
├── tools/                     # Utilities and scripts
│   ├── certs-gen.sh           # Generate CA, server, client certs
│   ├── audit-verify.js        # Verify HMAC chain
│   ├── pairing-sim.js         # Test pairing flow
│   ├── whisper-setup.md       # Local STT setup
│   └── llama-setup.md         # Local LLM setup
│
├── docs/                      # Documentation
│   ├── SETUP.md               # Complete setup guide
│   ├── SECURITY.md            # Security architecture
│   ├── PAIRING.md             # Pairing protocol
│   ├── COMMANDS.md            # Command reference
│   ├── OFFLINE.md             # Offline operation guide
│   └── API.md                 # WebSocket API
│
├── tests/                     # Integration tests
│   ├── pairing.test.ts
│   ├── capability.test.ts
│   ├── heartbeat.test.ts
│   └── audit-chain.test.ts
│
├── .github/workflows/         # CI/CD
│   └── test.yml
│
├── package.json               # Workspace root
├── README.md                  # This file
└── LICENSE
```

---

## 🚀 Quick Start

### Prerequisites

- **Laptop:** Node.js 20+, Python 3.9+ (for AI models)
- **Android:** Android Studio, SDK 30+ (Android 11+)
- **OpenSSL:** For certificate generation

### 1. Generate Certificates (5 minutes)

```bash
cd tools
chmod +x certs-gen.sh
./certs-gen.sh

# This creates:
# - orchestrator/config/keys/ca.{crt,key}
# - orchestrator/config/keys/server.{crt,key}
# - orchestrator/config/keys/client-template.{crt,key}
```

### 2. Start Orchestrator (2 minutes)

```bash
cd orchestrator
npm install
npm run build
npm start

# Or install as system service:
# Linux:
sudo cp systemd/jarvis.service /etc/systemd/system/
sudo systemctl enable jarvis
sudo systemctl start jarvis

# macOS:
cp launchd/com.jarvis.orchestrator.plist ~/Library/LaunchAgents/
launchctl load ~/Library/LaunchAgents/com.jarvis.orchestrator.plist

# Windows:
npm run install-service
```

### 3. Start Electron UI (1 minute)

```bash
cd electron-ui
npm install
npm run dev

# For production:
npm run build
npm run start
```

### 4. Build & Install Android Agent (5 minutes)

```bash
cd agent-android
./gradlew assembleDebug
adb install app/build/outputs/apk/debug/app-debug.apk

# Or build signed release:
./gradlew assembleRelease
```

### 5. Pair Android Device (2 minutes)

1. Open Electron UI → **Pairing** tab
2. Click **Generate QR Code**
3. Open Jarvis Agent app on Android
4. Tap **Pair New Device**
5. Scan QR code
6. Confirm pairing on laptop
7. ✅ Device connected!

### 6. Test Commands (1 minute)

```bash
# From Electron UI:
# 1. Select your Android device
# 2. Send command: "Open URL" → https://example.com
# 3. Check audit log for HMAC-chained entry
```

---

## 🔐 Security Features

### Certificate-Based mTLS
- ✅ Self-signed CA for local trust
- ✅ Server certificate pinning in Android
- ✅ Client certificates per device
- ✅ Certificate rotation support

### Capability Manifests
```json
{
  "deviceId": "android-pixel-6",
  "capabilities": [
    "open_url",
    "notification",
    "screenshot",
    "camera_stream",
    "accessibility_actions"
  ],
  "sensitive": [
    "remote_shell",    // Requires confirmation
    "file_upload"      // Requires confirmation
  ],
  "issuedAt": "2025-11-05T12:00:00Z",
  "signature": "ed25519:..."
}
```

### Audit Chain (HMAC)
Every command creates an immutable audit log entry:
```
timestamp | deviceId | command | args | prevHash | HMAC
```

Verify integrity:
```bash
cd tools
node audit-verify.js ../orchestrator/logs/audit.log
```

### Signed Updates
```bash
# Sign update package:
cd orchestrator/scripts
./sign-update.sh config-update.json

# Android verifies signature before applying
```

---

## 📱 Android Agent Features

### Always-On Service
- ✅ Foreground service with persistent notification
- ✅ Auto-start on boot via `BootReceiver`
- ✅ Battery optimization whitelist guidance
- ✅ Doze mode exemption

### Command Handlers
1. **open_url** - Open browser
2. **send_notification** - Show notification
3. **screenshot** - Capture screen (MediaProjection)
4. **paste_clipboard** - Set clipboard content
5. **camera_stream** - WebRTC video stream
6. **accessibility_tap** - Tap UI element by text
7. **get_battery** - Battery status
8. **get_location** - GPS coordinates (with permission)

### Offline Queue
Commands received while offline are persisted and replayed on reconnect.

### WebRTC Camera
Real-time camera feed streamed to Electron dashboard.

---

## 🖥️ Nova Dashboard Features

### Core Visualization
Animated concentric rings showing system state:
- **Blue** - Idle/Ready
- **Green** - Processing
- **Yellow** - Warning
- **Red** - Error/Alert

### System Metrics (Left Panel)
- CPU usage (per-core)
- RAM usage
- Disk I/O
- Network traffic
- Temperature sensors

### Context Panel (Right)
- Current time
- Weather (optional)
- Connected devices
- Active commands
- Recent alerts

### Camera Tile
WebRTC video feed from Android camera.

---

## 🤖 Local AI Integration

### Speech-to-Text (Whisper.cpp)
```bash
# Install whisper.cpp
git clone https://github.com/ggerganov/whisper.cpp
cd whisper.cpp
make
./models/download-ggml-model.sh base.en

# Configure in orchestrator/config/server.config.json
{
  "ai": {
    "stt": {
      "engine": "whisper.cpp",
      "model": "./models/ggml-base.en.bin"
    }
  }
}
```

### LLM Intent Mapping (Llama.cpp)
```bash
# Install llama.cpp
git clone https://github.com/ggerganov/llama.cpp
cd llama.cpp
make
# Download model (e.g., Mistral 7B)

# Configure:
{
  "ai": {
    "llm": {
      "engine": "llama.cpp",
      "model": "./models/mistral-7b-instruct-v0.2.Q4_K_M.gguf"
    }
  }
}
```

### Text-to-Speech (Coqui TTS)
```bash
pip install TTS
# Configure:
{
  "ai": {
    "tts": {
      "engine": "coqui",
      "model": "tts_models/en/ljspeech/tacotron2-DDC"
    }
  }
}
```

---

## 🌐 Offline Operation

### LAN (Default)
Orchestrator listens on `0.0.0.0:8443`
Android connects via local IP: `wss://192.168.1.10:8443/ws`

### USB Tethering
```bash
# Enable USB tethering on Android
# Orchestrator automatically binds to USB interface
# Android connects to gateway IP (usually 192.168.42.129)
```

### Wi-Fi Direct
```bash
# Create Wi-Fi Direct group on laptop
# Android joins as client
# Orchestrator advertises via mDNS
```

### Airplane Mode Testing
```bash
# 1. Enable USB tether
# 2. Enable airplane mode on both devices
# 3. Verify connection still works
```

---

## 🧪 Testing

### Run All Tests
```bash
npm test

# Or specific test suites:
npm run test:pairing
npm run test:capability
npm run test:heartbeat
npm run test:audit
```

### Manual Test Checklist
- [ ] Generate certs
- [ ] Start orchestrator
- [ ] Start Electron UI
- [ ] Install Android APK
- [ ] Pair device via QR
- [ ] Verify heartbeat in logs
- [ ] Send `open_url` command
- [ ] Test offline queue (airplane mode)
- [ ] Verify audit chain
- [ ] Test camera WebRTC stream
- [ ] Test signed update delivery
- [ ] Reboot Android, verify auto-start
- [ ] Test capability enforcement (try blocked command)

---

## 📊 System Requirements

### Laptop (Orchestrator)
- **OS:** Windows 10+, macOS 11+, Ubuntu 20.04+
- **CPU:** 4+ cores (8+ recommended for AI models)
- **RAM:** 8 GB minimum (16 GB for AI models)
- **Disk:** 10 GB free space (100 GB for AI models)
- **Network:** Wi-Fi or Ethernet

### Android (Agent)
- **OS:** Android 11+ (API 30+)
- **RAM:** 2 GB minimum
- **Storage:** 50 MB app + queue space
- **Permissions:** Accessibility, Camera, Location, Draw Over

---

## 🔄 Migration from Basic Version

This project **replaces** the basic version with:

### Major Upgrades
1. **Desktop UI:** Web UI → Electron Nova Dashboard
2. **Security:** Basic JWT → mTLS + Certificate Pinning
3. **Android:** Basic structure → Full Kotlin implementation
4. **Offline:** None → Complete offline queue + USB tether
5. **AI:** OpenAI API → Local Whisper + Llama + Coqui
6. **Audit:** JSON logs → HMAC-chained immutable logs
7. **Updates:** None → Signed update system
8. **Boot:** Manual start → Auto-start systemd/launchd/BootReceiver

### Migration Steps
1. **Backup:** Save your old `config.json` and `config.yaml`
2. **Certificates:** Run `tools/certs-gen.sh`
3. **Orchestrator:** Follow setup in `docs/SETUP.md`
4. **Android:** Build and install new Kotlin agent
5. **Pairing:** Re-pair devices with QR code
6. **Testing:** Verify all features with test suite

---

## 📚 Documentation

| Document | Description |
|----------|-------------|
| **SETUP.md** | Complete installation guide |
| **SECURITY.md** | Security architecture & threat model |
| **PAIRING.md** | Device pairing protocol details |
| **COMMANDS.md** | All available commands |
| **OFFLINE.md** | Offline operation modes |
| **API.md** | WebSocket API reference |

---

## 🤝 Contributing

This is a personal project, but feel free to fork and customize.

---

## 📄 License

MIT License - See LICENSE file

---

## 🆘 Support

- **Setup Issues:** See `docs/SETUP.md`
- **Pairing Problems:** See `docs/PAIRING.md`
- **Security Questions:** See `docs/SECURITY.md`
- **Command Errors:** See `docs/COMMANDS.md`

---

## 🎯 Roadmap

### Phase 1 (Current) ✅
- [x] Orchestrator backend (mTLS, WebSocket)
- [x] Electron Nova dashboard
- [x] Android agent (Kotlin)
- [x] QR pairing
- [x] Basic commands
- [x] Audit chain
- [x] Auto-start

### Phase 2 (Next)
- [ ] WebRTC camera implementation
- [ ] Whisper.cpp integration
- [ ] Llama.cpp integration
- [ ] Coqui TTS integration
- [ ] Advanced accessibility actions
- [ ] Screen recording

### Phase 3 (Future)
- [ ] iOS agent (Swift)
- [ ] Multi-orchestrator federation
- [ ] End-to-end encryption for messages
- [ ] Voice wake word detection
- [ ] Custom macro builder UI
- [ ] Plugin system

---

**Built for privacy, security, and offline-first operation. Your data stays on your devices.**

🤖 **Welcome to Jarvis Next Gen!**
