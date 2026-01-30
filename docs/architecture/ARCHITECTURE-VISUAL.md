# Jarvis Next Gen - Visual Architecture

```
╔════════════════════════════════════════════════════════════════════════════╗
║                    JARVIS NEXT GEN - PHASE 1 ARCHITECTURE                  ║
╚════════════════════════════════════════════════════════════════════════════╝

┌─────────────────────────────────────────────────────────────────────────────┐
│                         ORCHESTRATOR (Laptop)                                │
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │                    HTTPS Server (Port 8443)                            │ │
│  │                                                                        │ │
│  │  REST API:                                                             │ │
│  │  • POST /api/pairing/qr          → Generate QR code                  │ │
│  │  • POST /api/pairing/pair/:token → Pair device                       │ │
│  │  • GET  /api/devices             → List devices                      │ │
│  │  • POST /api/command             → Send command                      │ │
│  │  • GET  /api/audit               → Get audit log                     │ │
│  │  • GET  /api/audit/verify        → Verify HMAC chain                │ │
│  │                                                                        │ │
│  │  TLS Configuration:                                                    │ │
│  │  ✓ Server certificate (signed by CA)                                  │ │
│  │  ✓ Client certificate required (mTLS)                                 │ │
│  │  ✓ Certificate fingerprint pinning                                    │ │
│  └────────────────┬───────────────────────────────────────────────────────┘ │
│                   │                                                          │
│  ┌────────────────▼───────────────────────────────────────────────────────┐ │
│  │              WebSocket Server (wss://)                                 │ │
│  │                                                                        │ │
│  │  Message Types:                                                        │ │
│  │  ← auth               (authentication result)                         │ │
│  │  → heartbeat          (keep-alive from device)                        │ │
│  │  ← command            (command to execute)                            │ │
│  │  → command_response   (execution result)                              │ │
│  │  → status             (device status update)                          │ │
│  │  ← confirmation_request (approval needed)                             │ │
│  │  → confirmation_response (user approval)                              │ │
│  │                                                                        │ │
│  │  Security:                                                             │ │
│  │  ✓ Client cert authentication                                         │ │
│  │  ✓ Heartbeat timeout (90s)                                           │ │
│  │  ✓ Message validation                                                 │ │
│  └────────────────┬───────────────────────────────────────────────────────┘ │
│                   │                                                          │
│  ┌────────────────▼───────────────────────────────────────────────────────┐ │
│  │                       Service Layer                                    │ │
│  │                                                                        │ │
│  │  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐            │ │
│  │  │ Pairing       │  │ WebSocket     │  │ Command       │            │ │
│  │  │ Manager       │  │ Handler       │  │ Router        │            │ │
│  │  │               │  │               │  │               │            │ │
│  │  │ • Generate QR │  │ • Auth        │  │ • Validate    │            │ │
│  │  │ • Issue certs │  │ • Heartbeat   │  │ • Enforce     │            │ │
│  │  │ • Store token │  │ • Route msgs  │  │ • Confirm     │            │ │
│  │  └───────────────┘  └───────────────┘  └───────────────┘            │ │
│  └────────────────┬───────────────────────────────────────────────────────┘ │
│                   │                                                          │
│  ┌────────────────▼───────────────────────────────────────────────────────┐ │
│  │                       Storage Layer                                    │ │
│  │                                                                        │ │
│  │  ┌─────────────────────────────────┐  ┌─────────────────────────────┐│ │
│  │  │  Encrypted SQLite Database      │  │  HMAC Audit Log            ││ │
│  │  │  (data/registry.db)             │  │  (logs/audit.log)          ││ │
│  │  │                                  │  │                            ││ │
│  │  │  Tables:                         │  │  Format:                   ││ │
│  │  │  • devices                       │  │  Entry0: {                 ││ │
│  │  │    - id, name, publicKey*        │  │    timestamp, deviceId,    ││ │
│  │  │    - cert_fingerprint            │  │    action, command,        ││ │
│  │  │    - capabilities                │  │    prevHash: "GENESIS",    ││ │
│  │  │    - is_online, last_seen        │  │    hmac: H(secret, entry0) ││ │
│  │  │  • pairing_tokens                │  │  }                         ││ │
│  │  │    - token, expires_at, used     │  │  Entry1: {                 ││ │
│  │  │                                  │  │    ...,                    ││ │
│  │  │  * encrypted with AES-256        │  │    prevHash: entry0.hmac,  ││ │
│  │  │                                  │  │    hmac: H(secret, entry1) ││ │
│  │  │  Security:                       │  │  }                         ││ │
│  │  │  ✓ Encrypted sensitive fields    │  │                            ││ │
│  │  │  ✓ Token expiry tracking         │  │  Security:                 ││ │
│  │  │  ✓ Device capability manifests   │  │  ✓ Append-only             ││ │
│  │  │                                  │  │  ✓ HMAC chained            ││ │
│  │  │                                  │  │  ✓ Tamper-evident          ││ │
│  │  └─────────────────────────────────┘  └─────────────────────────────┘│ │
│  └────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────┬───────────────────────────────────────────────┘
                               │
                               │ wss://host:8443/ws
                               │ (mTLS connection)
                               │
┌──────────────────────────────▼───────────────────────────────────────────────┐
│                      ANDROID AGENT (Phase 1.5 - Future)                      │
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────────────────┐ │
│  │  Foreground Service (Always-On)                                         │ │
│  │  • Auto-start on boot (BootReceiver)                                    │ │
│  │  • Persistent notification                                              │ │
│  │  • Battery optimization whitelist                                       │ │
│  └───────────────────────────┬─────────────────────────────────────────────┘ │
│                              │                                                │
│  ┌───────────────────────────▼─────────────────────────────────────────────┐ │
│  │  OkHttp WebSocket Client                                                │ │
│  │  • Outbound connection only (NAT-friendly)                              │ │
│  │  • Server cert pinning (fingerprint from QR)                            │ │
│  │  • Client cert from Android Keystore                                    │ │
│  │  • Exponential backoff reconnect                                        │ │
│  │  • Heartbeat every 30s                                                  │ │
│  └───────────────────────────┬─────────────────────────────────────────────┘ │
│                              │                                                │
│  ┌───────────────────────────▼─────────────────────────────────────────────┐ │
│  │  Command Dispatcher                                                     │ │
│  │                                                                         │ │
│  │  Commands:                                                              │ │
│  │  ✓ open_url          → Open browser                                    │ │
│  │  ✓ send_notification → Show notification                               │ │
│  │  ✓ screenshot        → Capture screen (MediaProjection)                │ │
│  │  ✓ paste_clipboard   → Set clipboard content                           │ │
│  │  ✓ camera_stream     → WebRTC video stream                             │ │
│  │  ✓ accessibility_tap → Tap UI element                                  │ │
│  │  ✓ get_battery       → Battery status                                  │ │
│  │  ✓ remote_shell      → Execute command (confirmation required)         │ │
│  │  ✓ file_upload       → Upload file (confirmation required)             │ │
│  └─────────────────────────────────────────────────────────────────────────┘ │
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────────────────┐ │
│  │  Security & Storage                                                     │ │
│  │  • Android Keystore (client cert)                                       │ │
│  │  • Offline command queue                                                │ │
│  │  • Signed update verifier                                               │ │
│  └─────────────────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────────────────┘


╔════════════════════════════════════════════════════════════════════════════╗
║                         PAIRING FLOW (SIMPLIFIED)                           ║
╚════════════════════════════════════════════════════════════════════════════╝

     ORCHESTRATOR                                  ANDROID AGENT
          │                                              │
          │ 1. User clicks "Pair New Device"             │
          │                                              │
          ▼                                              │
    ┌──────────┐                                         │
    │ Generate │                                         │
    │ QR Code  │                                         │
    └──────────┘                                         │
          │                                              │
          │ QR Data: {                                   │
          │   token: "xyz...",                           │
          │   host: "192.168.1.10",                      │
          │   port: 8443,                                │
          │   serverFingerprint: "sha256:AA:BB..."       │
          │ }                                            │
          │                                              │
          │ ─────────────── QR Code Display ───────────►│
          │                                              │
          │                                              ▼
          │                                        ┌──────────┐
          │                                        │  Scan QR │
          │                                        └──────────┘
          │                                              │
          │ ◄─── 2. POST /api/pairing/pair/:token ──────│
          │      {                                       │
          │        deviceName: "My Android",             │
          │        publicKey: "...",                     │
          │        capabilities: ["open_url",...]        │
          │      }                                       │
          │                                              │
          ▼                                              │
    ┌──────────┐                                         │
    │ Validate │                                         │
    │  Token   │                                         │
    └──────────┘                                         │
          │                                              │
          ▼                                              │
    ┌──────────┐                                         │
    │ Generate │                                         │
    │  Client  │                                         │
    │   Cert   │                                         │
    └──────────┘                                         │
          │                                              │
          ▼                                              │
    ┌──────────┐                                         │
    │ Register │                                         │
    │  Device  │                                         │
    └──────────┘                                         │
          │                                              │
          │ ────── 3. Response with client cert ────────►│
          │      {                                       │
          │        deviceId: "...",                      │
          │        clientCert: "-----BEGIN...",          │
          │        clientKey: "-----BEGIN...",           │
          │        wsUrl: "wss://192.168.1.10:8443/ws"   │
          │      }                                       │
          │                                              │
          │                                              ▼
          │                                        ┌──────────┐
          │                                        │  Store   │
          │                                        │  Cert in │
          │                                        │ Keystore │
          │                                        └──────────┘
          │                                              │
          │ ◄──── 4. WebSocket connect with cert ───────│
          │                                              │
          ▼                                              │
    ┌──────────┐                                         │
    │ Verify   │                                         │
    │  Client  │                                         │
    │   Cert   │                                         │
    └──────────┘                                         │
          │                                              │
          │ ────────── 5. Auth success ─────────────────►│
          │                                              │
          │ ◄────────── 6. Heartbeat ────────────────────│
          │                                              │
          │                                              │
          ●  PAIRED AND CONNECTED                        ●


╔════════════════════════════════════════════════════════════════════════════╗
║                         COMMAND FLOW (SIMPLIFIED)                           ║
╚════════════════════════════════════════════════════════════════════════════╝

    USER/UI               ORCHESTRATOR                   ANDROID AGENT
       │                        │                               │
       │ 1. Send command        │                               │
       │    POST /api/command   │                               │
       ├───────────────────────►│                               │
       │    {                   │                               │
       │      deviceId: "...",  │                               │
       │      command: "open_url",                              │
       │      args: {url: "..."}                                │
       │    }                   │                               │
       │                        │                               │
       │                        ▼                               │
       │                  ┌──────────┐                          │
       │                  │ Validate │                          │
       │                  │  Device  │                          │
       │                  └──────────┘                          │
       │                        │                               │
       │                        ▼                               │
       │                  ┌──────────┐                          │
       │                  │  Check   │                          │
       │                  │Capability│                          │
       │                  └──────────┘                          │
       │                        │                               │
       │                        ▼                               │
       │                  ┌──────────┐                          │
       │                  │ Validate │                          │
       │                  │   Args   │                          │
       │                  └──────────┘                          │
       │                        │                               │
       │                        ▼                               │
       │                  ┌──────────┐                          │
       │                  │  Needs   │                          │
       │                  │Confirm?  │                          │
       │                  └──────────┘                          │
       │                        │                               │
       │                  ┌─────┴─────┐                         │
       │                 Yes          No                        │
       │                  │             │                       │
       │    ┌─────────────┘             │                       │
       │    │                           │                       │
       │    ▼                           ▼                       │
       │  REQUEST                    ROUTE                      │
       │  CONFIRM                  DIRECTLY                     │
       │    │                           │                       │
       │    └──────────────┬────────────┘                       │
       │                   │                                    │
       │                   ▼                                    │
       │             ┌──────────┐                               │
       │             │   Log    │                               │
       │             │  to      │                               │
       │             │  Audit   │                               │
       │             └──────────┘                               │
       │                   │                                    │
       │                   │ 2. Send via WebSocket              │
       │                   ├───────────────────────────────────►│
       │                   │    {                               │
       │                   │      type: "command",              │
       │                   │      payload: { ... }              │
       │                   │    }                               │
       │                   │                                    │
       │                   │                                    ▼
       │                   │                             ┌──────────┐
       │                   │                             │ Dispatch │
       │                   │                             │  to      │
       │                   │                             │ Handler  │
       │                   │                             └──────────┘
       │                   │                                    │
       │                   │                                    ▼
       │                   │                              ┌──────────┐
       │                   │                              │ Execute  │
       │                   │                              │ Command  │
       │                   │                              └──────────┘
       │                   │                                    │
       │                   │ 3. Response                       │
       │                   │◄───────────────────────────────────│
       │                   │    {                               │
       │                   │      type: "command_response",     │
       │                   │      payload: {                    │
       │                   │        commandId: "...",           │
       │                   │        success: true,              │
       │                   │        output: "..."               │
       │                   │      }                             │
       │                   │    }                               │
       │                   │                                    │
       │                   ▼                                    │
       │             ┌──────────┐                               │
       │             │   Log    │                               │
       │             │Response  │                               │
       │             │ to Audit │                               │
       │             └──────────┘                               │
       │                   │                                    │
       │ ◄─────────────────┘                                    │
       │   4. API Response                                      │
       │   { commandId, status }                                │
       │                                                        │
       ●                                                        ●
```
