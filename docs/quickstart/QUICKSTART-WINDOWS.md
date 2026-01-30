# Jarvis Next Gen - Quick Start Guide

## 🚀 Windows Quick Start

### Option 1: Automated Setup (Recommended)

```powershell
# Run in PowerShell (as Administrator)
cd "c:\Users\core3\OneDrive\Attachments\jarvis the next gen ai"
.\setup-windows.ps1
```

This will:
1. Check prerequisites (Node.js, Git Bash)
2. Generate certificates
3. Install npm dependencies
4. Build TypeScript
5. Configure firewall
6. Display next steps

**Time**: 5-10 minutes

### Option 2: Manual Setup

```powershell
# 1. Generate certificates (requires Git Bash)
cd tools
bash certs-gen.sh

# 2. Install dependencies
cd ..\orchestrator-v2
npm install

# 3. Build
npm run build

# 4. Configure
copy config\server.config.example.json config\server.config.json

# 5. Start
npm start
```

---

## 🧪 Testing

### Test 1: Health Check

```powershell
curl.exe -k https://localhost:8443
# Expected: {"status":"ok","service":"jarvis-orchestrator","version":"2.0.0"}
```

### Test 2: Pairing Simulation

**New PowerShell window:**

```powershell
cd tools
node pairing-sim.js https://localhost:8443
```

**Expected output:**
```
🤖 Jarvis Pairing Simulation
📲 Step 1: Requesting pairing QR...
✅ QR generated successfully
🔗 Step 2: Pairing device...
✅ Device paired successfully!
🔌 Step 3: Connecting via WebSocket...
✅ WebSocket connected
💓 Step 4: Starting heartbeat...
✨ Simulation running successfully!
```

### Test 3: Send Command

Get device ID from simulator output, then:

```powershell
$deviceId = "YOUR_DEVICE_ID"
$body = @{
    deviceId = $deviceId
    command = "open_url"
    args = @{url = "https://example.com"}
} | ConvertTo-Json

Invoke-RestMethod -Uri "https://localhost:8443/api/command" `
    -Method Post `
    -Body $body `
    -ContentType "application/json" `
    -SkipCertificateCheck
```

Check simulator window for command received message.

### Test 4: Verify Audit Chain

```powershell
cd tools
node audit-verify.js ..\orchestrator-v2\logs\audit.log

# Expected:
# ✅ AUDIT CHAIN VALID
# All XX entries verified successfully
```

---

## 📋 Acceptance Checklist

- [ ] Certificates generated successfully
- [ ] `npm install` completed without errors
- [ ] `npm run build` completed successfully
- [ ] Orchestrator starts without errors
- [ ] Health check returns `{"status":"ok"}`
- [ ] Pairing simulator connects successfully
- [ ] Command sent and received by simulator
- [ ] Audit chain verification passes

**If all checked**: ✅ Phase 1 Complete!

---

## 🛠️ Troubleshooting

### Port 8443 already in use

```powershell
# Find process using port 8443
netstat -ano | findstr :8443

# Kill process (replace PID)
taskkill /F /PID <PID>
```

### Git Bash not found

Install Git for Windows: https://git-scm.com/download/win

Restart PowerShell after installation.

### npm install fails

```powershell
# Clear npm cache
npm cache clean --force

# Retry
npm install
```

### Firewall blocks connections

```powershell
# Run as Administrator
New-NetFirewallRule -DisplayName "Jarvis Orchestrator" `
    -Direction Inbound `
    -LocalPort 8443 `
    -Protocol TCP `
    -Action Allow
```

---

## 📚 Documentation

- **orchestrator-v2/README.md** - Complete orchestrator documentation
- **PHASE1-COMPLETE.md** - Phase 1 delivery summary
- **README-NEXT-GEN.md** - Project overview and roadmap

---

## 🎯 Next Steps

After successful Phase 1 validation:

1. **Production Deployment** - See `orchestrator-v2/WINDOWS-SERVICE.md`
2. **Android Agent** - Build full Kotlin agent (Phase 1.5)
3. **Electron UI** - Nova dashboard development (Phase 2)

---

## ✅ Success Criteria

**You're ready for Phase 2 if:**
- ✅ Orchestrator runs without errors
- ✅ Pairing simulator connects successfully  
- ✅ Commands execute and return responses
- ✅ Audit chain verification passes
- ✅ All tests pass: `npm test`

---

**🤖 Jarvis Next Gen - Windows deployment ready!**
