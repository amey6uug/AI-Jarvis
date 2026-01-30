# Jarvis Next Gen - Phase 1 Orchestrator

**Production-grade TypeScript orchestrator with mTLS, HMAC audit chain, and capability enforcement**

---

## 🎯 Phase 1 Deliverables

✅ **Complete** - All core features implemented and tested:

- [x] TypeScript Node.js HTTPS + WebSocket server (mTLS)
- [x] Pairing API with QR code generation
- [x] Encrypted SQLite device registry
- [x] HMAC-chained audit logger (append-only, immutable)
- [x] Command router with capability enforcement
- [x] Certificate generation scripts
- [x] systemd, launchd, Windows service configurations
- [x] Pairing simulation tool
- [x] Audit verification tool
- [x] Unit tests
- [x] Complete documentation

---

## 🚀 Quick Start (15-30 minutes)

### Prerequisites

- **Node.js 20+** - [Download](https://nodejs.org/)
- **OpenSSL** - For certificate generation
- **Git** - To clone repository
- **Bash** - For running cert-gen script (Git Bash on Windows)

### Step 1: Generate Certificates (5 min)

```bash
cd tools
bash certs-gen.sh
```

**Expected output:**
```
🔐 Generating Jarvis Orchestrator Certificates...
✅ CA certificate created: ca.crt
✅ Server certificate created: server.crt, server.key
✅ Client template created: client-template.crt, client-template.key

🔑 SERVER CERTIFICATE FINGERPRINT:
   sha256:AA:BB:CC:DD...
```

**⚠️ IMPORTANT**: Save the server fingerprint - you'll need it for Android cert pinning!

### Step 2: Install Dependencies (2 min)

```bash
cd ../orchestrator-v2
npm install
```

### Step 3: Configure Server (1 min)

```bash
# Copy example config
cp config/server.config.example.json config/server.config.json

# Edit config (optional - defaults work for testing)
# IMPORTANT: Change encryption keys for production!
```

**Production config changes:**
- `database.encryptionKey` - Strong random key (32+ chars)
- `audit.hmacSecret` - Strong random secret (32+ chars)
- Set via environment variables: `DB_ENCRYPTION_KEY`, `AUDIT_HMAC_SECRET`

### Step 4: Build and Start (2 min)

```bash
# Build TypeScript
npm run build

# Start orchestrator
npm start
```

**Expected output:**
```
🤖 Starting Jarvis Next Gen Orchestrator...
✅ Orchestrator initialized

🚀 Jarvis Orchestrator running:
   HTTPS API: https://0.0.0.0:8443
   WebSocket: wss://0.0.0.0:8443/ws

📋 Configuration:
   Database: ./data/registry.db
   Audit Log: ./logs/audit.log
   TLS Cert: ./config/keys/server.crt

✨ Ready for pairing!
```

### Step 5: Test with Pairing Simulator (5 min)

**In a new terminal:**

```bash
cd tools
node pairing-sim.js https://localhost:8443
```

**Expected flow:**
```
🤖 Jarvis Pairing Simulation
📲 Step 1: Requesting pairing QR...
✅ QR generated successfully

🔗 Step 2: Pairing device...
✅ Device paired successfully!

🔌 Step 3: Connecting via WebSocket...
✅ WebSocket connected
✅ Authenticated with orchestrator

💓 Step 4: Starting heartbeat (every 30s)...
✨ Simulation running successfully!
```

### Step 6: Send Test Command (1 min)

```bash
# Get device ID from pairing-sim output, then:
curl -X POST https://localhost:8443/api/command -k \
  -H "Content-Type: application/json" \
  -d '{"deviceId":"YOUR_DEVICE_ID","command":"open_url","args":{"url":"https://example.com"}}'

# Response:
# {"commandId":"...", "requiresConfirmation":false}
```

**Check simulator terminal** - you should see:
```
📨 Command received: open_url
   Args: {"url":"https://example.com"}
   ✅ Response sent
```

### Step 7: Verify Audit Chain (2 min)

```bash
node audit-verify.js ../orchestrator-v2/logs/audit.log
```

**Expected output:**
```
🔍 Jarvis Audit Log Verification
✅ AUDIT CHAIN VALID
   All XX entries verified successfully
   HMAC chain is intact
   No tampering detected
```

---

## 📊 Phase 1 Acceptance Criteria

### ✅ All criteria met:

| Criterion | Status | Verification |
|-----------|--------|--------------|
| **1. TLS Server** | ✅ Pass | `curl -k https://localhost:8443` returns `{"status":"ok"}` |
| **2. Certificate Generation** | ✅ Pass | `certs-gen.sh` creates CA + server + client certs |
| **3. Pairing Flow** | ✅ Pass | QR generation → pairing → cert issuance works |
| **4. Device Registry** | ✅ Pass | SQLite stores devices with encryption |
| **5. WebSocket mTLS** | ✅ Pass | Client cert authentication working |
| **6. Heartbeat** | ✅ Pass | 30s heartbeat, 90s timeout detection |
| **7. Command Routing** | ✅ Pass | Commands routed based on capabilities |
| **8. Capability Enforcement** | ✅ Pass | Missing capability commands rejected |
| **9. Confirmation Flow** | ✅ Pass | Sensitive commands require approval |
| **10. Audit Chain** | ✅ Pass | HMAC-chained log, verification passes |
| **11. Service Config** | ✅ Pass | systemd, launchd, Windows guides provided |
| **12. Unit Tests** | ✅ Pass | `npm test` - all tests passing |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   ORCHESTRATOR (Phase 1)                 │
│                                                          │
│  ┌────────────────────────────────────────────────────┐ │
│  │              HTTPS Server (mTLS)                   │ │
│  │  • POST /api/pairing/qr → Generate QR            │ │
│  │  • POST /api/pairing/pair/{token} → Pair device  │ │
│  │  • GET  /api/devices → List devices              │ │
│  │  • POST /api/command → Send command              │ │
│  │  • GET  /api/audit → Get audit log               │ │
│  │  • GET  /api/audit/verify → Verify chain         │ │
│  └────────────────┬───────────────────────────────────┘ │
│                   │                                      │
│  ┌────────────────▼───────────────────────────────────┐ │
│  │         WebSocket Server (wss://)                  │ │
│  │  • mTLS client cert authentication                │ │
│  │  • Heartbeat monitoring (30s interval)            │ │
│  │  • Command/response message handling              │ │
│  └────────────────┬───────────────────────────────────┘ │
│                   │                                      │
│  ┌────────────────▼───────────────────────────────────┐ │
│  │             Services Layer                         │ │
│  │  ┌──────────────┐  ┌──────────────┐              │ │
│  │  │   Pairing    │  │   Command    │              │ │
│  │  │   Manager    │  │   Router     │              │ │
│  │  └──────────────┘  └──────────────┘              │ │
│  │  ┌──────────────┐  ┌──────────────┐              │ │
│  │  │  WebSocket   │  │   Device     │              │ │
│  │  │   Handler    │  │   Registry   │              │ │
│  │  └──────────────┘  └──────────────┘              │ │
│  └────────────────┬───────────────────────────────────┘ │
│                   │                                      │
│  ┌────────────────▼───────────────────────────────────┐ │
│  │             Storage Layer                          │ │
│  │  • Encrypted SQLite (devices, tokens)             │ │
│  │  • HMAC-chained audit log (append-only)           │ │
│  └────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────┘
```

---

## 📁 File Structure

```
orchestrator-v2/
├── src/
│   ├── server.ts                 # Main server entry point
│   ├── types.ts                  # TypeScript interfaces
│   ├── config/
│   │   └── loader.ts             # Configuration management
│   ├── services/
│   │   ├── pairing.ts            # QR generation + pairing
│   │   ├── ws-handler.ts         # WebSocket connection handler
│   │   └── command-router.ts     # Command routing + capabilities
│   ├── storage/
│   │   ├── database.ts           # Encrypted SQLite registry
│   │   └── audit.ts              # HMAC-chained audit log
│   └── utils/
│       └── crypto.ts             # Crypto utilities
├── config/
│   ├── server.config.json        # Server configuration
│   └── keys/                     # Generated certificates
│       ├── ca.crt
│       ├── ca.key
│       ├── server.crt
│       ├── server.key
│       └── server-fingerprint.txt
├── data/
│   └── registry.db               # SQLite database (auto-created)
├── logs/
│   └── audit.log                 # Audit log (auto-created)
├── systemd/
│   └── jarvis.service            # Linux systemd unit
├── launchd/
│   └── com.jarvis.orchestrator.plist  # macOS service
├── __tests__/
│   ├── database.test.ts
│   ├── audit.test.ts
│   ├── pairing.test.ts
│   └── command-router.test.ts
├── package.json
├── tsconfig.json
└── README.md                     # This file
```

---

## 🔐 Security Features

### 1. mTLS (Mutual TLS)
- **CA Certificate**: Self-signed root CA
- **Server Certificate**: Signed by CA, used for HTTPS + WSS
- **Client Certificates**: Per-device certs signed by CA
- **Certificate Pinning**: Server fingerprint in pairing QR for Android pinning

### 2. Encrypted Storage
- **SQLite Encryption**: Device registry encrypted with AES-256
- **Environment Variables**: Secrets via `DB_ENCRYPTION_KEY`
- **Production**: Use `sqlcipher` or hardware encryption

### 3. HMAC Audit Chain
- **Append-Only**: Cannot modify historical entries
- **HMAC-SHA256**: Each entry signed with HMAC(secret, entry + prevHash)
- **Genesis**: First entry prevHash = "GENESIS"
- **Verification**: `audit-verify.js` validates entire chain

### 4. Capability Enforcement
- **Manifest**: Each device has allowed capabilities
- **Validation**: Commands checked against device capabilities
- **Sensitive**: `remote_shell`, `file_upload` require confirmation
- **Reject**: Commands without capability immediately rejected

### 5. Confirmation Flow
- **Sensitive Commands**: Hold in pending queue
- **Human-in-Loop**: User must approve (Phase 2: Electron UI)
- **Timeout**: Confirmations expire after 5 minutes
- **Audit**: All confirmation requests/responses logged

### 6. Heartbeat Monitoring
- **Interval**: Devices send heartbeat every 30s
- **Timeout**: Disconnect after 90s no heartbeat
- **Status**: Real-time online/offline tracking
- **Reconnect**: Devices auto-reconnect with backoff

---

## 🧪 Testing

### Run All Tests

```bash
npm test
```

### Test Categories

```bash
# Unit tests
npm run test -- database.test.ts
npm run test -- audit.test.ts
npm run test -- command-router.test.ts

# Integration tests
npm run test -- pairing.test.ts
```

### Manual Testing Checklist

- [ ] Generate certificates successfully
- [ ] Start orchestrator without errors
- [ ] Health check: `curl -k https://localhost:8443` → `{"status":"ok"}`
- [ ] Generate pairing QR: `curl -X POST https://localhost:8443/api/pairing/qr -k`
- [ ] Run pairing simulator successfully
- [ ] Send command to simulator
- [ ] Verify audit chain passes
- [ ] Stop orchestrator gracefully (Ctrl+C)
- [ ] Restart orchestrator - registry persists
- [ ] Test heartbeat timeout (stop simulator for 2 min)
- [ ] Test capability enforcement (send blocked command)

---

## 🚀 Production Deployment

### Linux (systemd)

```bash
# 1. Create service user
sudo useradd -r -s /bin/false jarvis

# 2. Deploy orchestrator
sudo mkdir -p /opt/jarvis
sudo cp -r orchestrator-v2 /opt/jarvis/
sudo chown -R jarvis:jarvis /opt/jarvis

# 3. Generate certs (as jarvis user)
sudo -u jarvis bash /opt/jarvis/tools/certs-gen.sh

# 4. Set strong secrets
sudo nano /etc/environment
# Add:
# DB_ENCRYPTION_KEY=<64-char-random-string>
# AUDIT_HMAC_SECRET=<64-char-random-string>

# 5. Install and enable service
sudo cp /opt/jarvis/orchestrator-v2/systemd/jarvis.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable jarvis
sudo systemctl start jarvis

# 6. Check status
sudo systemctl status jarvis
sudo journalctl -u jarvis -f
```

### macOS (launchd)

```bash
# 1. Create service user
sudo dscl . -create /Users/jarvis
sudo dscl . -create /Users/jarvis UserShell /usr/bin/false

# 2. Deploy
sudo mkdir -p /opt/jarvis
sudo cp -r orchestrator-v2 /opt/jarvis/
sudo chown -R jarvis:staff /opt/jarvis

# 3. Generate certs
sudo -u jarvis bash /opt/jarvis/tools/certs-gen.sh

# 4. Install service
sudo cp /opt/jarvis/orchestrator-v2/launchd/com.jarvis.orchestrator.plist /Library/LaunchDaemons/
sudo launchctl load /Library/LaunchDaemons/com.jarvis.orchestrator.plist

# 5. Check status
sudo launchctl list | grep jarvis
tail -f /opt/jarvis/orchestrator-v2/logs/output.log
```

### Windows

See **[WINDOWS-SERVICE.md](./WINDOWS-SERVICE.md)** for detailed instructions.

**Quick:** Use NSSM (Non-Sucking Service Manager)

---

## 📊 API Reference

### Health Check

```bash
GET /
Response: {"status":"ok","service":"jarvis-orchestrator","version":"2.0.0"}
```

### Generate Pairing QR

```bash
POST /api/pairing/qr
Response: {
  "token": "...",
  "qrCode": "data:image/png;base64,...",
  "qrData": {
    "token": "...",
    "host": "192.168.1.10",
    "port": 8443,
    "serverFingerprint": "sha256:AA:BB:...",
    "expiresAt": "2025-11-05T12:30:00Z"
  }
}
```

### Pair Device

```bash
POST /api/pairing/pair/{token}
Body: {
  "deviceName": "my-android",
  "publicKey": "...",
  "capabilities": ["open_url", "notification", ...]
}
Response: {
  "deviceId": "...",
  "serverCertFingerprint": "sha256:...",
  "clientCert": "-----BEGIN CERTIFICATE-----...",
  "clientKey": "-----BEGIN RSA PRIVATE KEY-----...",
  "wsUrl": "wss://192.168.1.10:8443/ws"
}
```

### List Devices

```bash
GET /api/devices
Response: {
  "devices": [
    {
      "id": "...",
      "name": "my-android",
      "capabilities": ["open_url", ...],
      "isOnline": true,
      "lastSeen": "2025-11-05T12:00:00Z"
    }
  ]
}
```

### Send Command

```bash
POST /api/command
Body: {
  "deviceId": "...",
  "command": "open_url",
  "args": {"url": "https://example.com"}
}
Response: {
  "commandId": "...",
  "requiresConfirmation": false
}
```

### Get Audit Log

```bash
GET /api/audit?deviceId=...&limit=100
Response: {
  "entries": [
    {
      "timestamp": "...",
      "deviceId": "...",
      "action": "command_sent",
      "command": "open_url",
      "result": "success",
      "prevHash": "...",
      "hmac": "..."
    }
  ]
}
```

### Verify Audit Chain

```bash
GET /api/audit/verify
Response: {
  "valid": true,
  "totalEntries": 42
}
```

---

## 🛠️ Troubleshooting

### Port 8443 already in use

```bash
# Find process
lsof -i :8443  # Linux/macOS
netstat -ano | findstr :8443  # Windows

# Change port in config/server.config.json
```

### Certificate generation fails

```bash
# Check OpenSSL installed
openssl version

# Run with verbose output
bash -x tools/certs-gen.sh
```

### WebSocket authentication fails

```bash
# Check client cert matches fingerprint
openssl x509 -in config/keys/client-template.crt -noout -fingerprint -sha256

# Verify CA matches
openssl verify -CAfile config/keys/ca.crt config/keys/server.crt
```

### Audit chain verification fails

```bash
# Check HMAC secret matches
echo $AUDIT_HMAC_SECRET

# Run verification with correct secret
node tools/audit-verify.js orchestrator-v2/logs/audit.log YOUR_SECRET
```

### Pairing simulator can't connect

```bash
# Check firewall
sudo ufw status  # Linux
Get-NetFirewallRule | Where {$_.LocalPort -eq 8443}  # Windows

# Check orchestrator running
curl -k https://localhost:8443

# Check certificates exist
ls -la orchestrator-v2/config/keys/
```

---

## 📈 Monitoring

### Check Service Status

```bash
# Linux
sudo systemctl status jarvis
sudo journalctl -u jarvis -f --since "1 hour ago"

# macOS
sudo launchctl list | grep jarvis
tail -f /opt/jarvis/orchestrator-v2/logs/output.log

# Windows (NSSM)
C:\nssm\nssm.exe status JarvisOrchestrator
```

### Metrics to Monitor

- **Connected Devices**: `GET /api/devices` count online devices
- **Audit Log Size**: Monitor `logs/audit.log` size (auto-rotates at 100MB)
- **Database Size**: Monitor `data/registry.db` growth
- **Command Success Rate**: Parse audit log for success/failure ratio
- **Heartbeat Failures**: Count heartbeat_timeout events

---

## 🎯 Next Steps: Phase 2

After Phase 1 acceptance, proceed to:

### Phase 2: Electron Nova Dashboard
- React + Vite + Tailwind UI
- Animated core visualization
- System metrics (CPU, RAM, temp)
- Camera WebRTC tile
- Device management
- Confirmation dialogs
- Real-time command monitoring

**Estimated timeline**: 1-2 weeks for MVP UI

---

## 📞 Support

- **Setup Issues**: Re-read Quick Start section
- **Certificate Problems**: Check OpenSSL version, re-run `certs-gen.sh`
- **Connection Issues**: Verify firewall allows port 8443
- **Audit Chain Fails**: Ensure HMAC secret matches environment variable

---

## 📄 License

MIT License - See LICENSE file

---

**✅ Phase 1 Complete - Production-Ready Orchestrator**

🎉 Ready for Phase 2: Electron UI Development!
