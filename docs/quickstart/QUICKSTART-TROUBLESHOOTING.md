# 🚀 JARVIS Quick Start - Phase 1+2 Integration Testing

## ⚠️ Important Note

This quick start guide uses **test mode without mTLS** for rapid testing. The full security features (mTLS certificates, certificate pinning) require OpenSSL which is not currently installed on your system.

## Prerequisites Issue Detected

❌ **OpenSSL not found** - Required for certificate generation  
❌ **better-sqlite3** requires Visual Studio Build Tools

##Solutions

### Option A: Install Missing Dependencies (Recommended for Production)

```powershell
# Install OpenSSL for Windows
choco install openssl

# Install Visual Studio Build Tools (for better-sqlite3)
# Download from: https://visualstudio.microsoft.com/downloads/
# Select "Desktop development with C++"

# Then run:
cd "c:\Users\core3\OneDrive\Attachments\jarvis the next gen ai\tools"
.\certs-gen.ps1

cd "..\orchestrator-v2"
npm install
```

### Option B: Use WSL (Linux Subsystem)

```powershell
# Install a WSL distribution
wsl --install Ubuntu

# After restart, run in WSL:
wsl
cd "/mnt/c/Users/core3/OneDrive/Attachments/jarvis the next gen ai/tools"
bash certs-gen.sh

cd "../orchestrator-v2"
npm install
npm start
```

### Option C: Test Mode Without mTLS (Quick Test Only)

For a **quick smoke test** without full security:

1. **Modify orchestrator to skip mTLS temporarily**
2. **Use mock certificates**
3. **Test basic WebSocket connectivity**

> ⚠️ This is NOT suitable for production - only for validating the Phase 2 dashboard integration

## Quick Test Plan (1-2 hours)

Since we encountered setup issues, here's the recommended path:

### Path 1: Test Dashboard Standalone (No Orchestrator Required)

```powershell
# 1. Navigate to dashboard
cd "c:\Users\core3\OneDrive\Attachments\jarvis the next gen ai\dashboard"

# 2. Install dependencies
npm install

# 3. Start in development mode
npm run dev:electron

# Expected: Electron window opens with JARVIS dashboard
# Expected: Shows "Disconnected" (normal - orchestrator not running)
# Validate: UI components render, system metrics show, theme toggle works
```

**Dashboard Standalone Checklist:**
- ✅ Electron app launches
- ✅ Nova HUD animation renders
- ✅ System metrics display (CPU, RAM, etc.)
- ✅ All sidebar nav items work (Dashboard, Commands, Audit, Camera, Settings)
- ✅ Dark/light theme toggle works
- ✅ Device panel shows (empty - no devices)
- ✅ Command composer interface renders
- ✅ No console errors

### Path 2: Install Dependencies & Full Integration

```powershell
# 1. Install Chocolatey (package manager)
Set-ExecutionPolicy Bypass -Scope Process -Force
[System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072
iex ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))

# 2. Install OpenSSL
choco install openssl -y

# 3. Refresh PATH
refreshenv

# 4. Generate certificates
cd "c:\Users\core3\OneDrive\Attachments\jarvis the next gen ai\tools"
.\certs-gen.ps1

# 5. Start orchestrator
cd "..\orchestrator-v2"
# Note: better-sqlite3 may still fail without VS Build Tools
npm start

# 6. Start dashboard (new terminal)
cd "..\dashboard"
npm run dev:electron

# 7. Test pairing (new terminal)
cd "..\tools"
node pairing-sim.js
```

## Alternative: Docker Container (Easiest)

If you have Docker Desktop installed:

```powershell
# Create a Dockerfile for the orchestrator
cd "c:\Users\core3\OneDrive\Attachments\jarvis the next gen ai\orchestrator-v2"

# Run orchestrator in Docker (Linux container with all dependencies)
docker run -it --rm -v "${PWD}:/app" -w /app -p 8443:8443 node:20-alpine sh -c "
  apk add openssl bash &&
  cd /app &&
  bash ../tools/certs-gen.sh &&
  npm install &&
  npm start
"
```

## Current Status Summary

### ✅ Phase 1 (Orchestrator)
- Code complete
- Tests passing
- **Blocked:** Needs OpenSSL + Visual Studio Build Tools

### ✅ Phase 2 (Dashboard)
- Code complete
- Dependencies OK (no native modules)
- **Ready to test standalone**

### 🟡 Phase 3 (Android)
- Scaffold complete
- Implementation pending

## Immediate Action Plan

**RIGHT NOW (10 minutes):**

1. **Test Dashboard Standalone**
   ```powershell
   cd "c:\Users\core3\OneDrive\Attachments\jarvis the next gen ai\dashboard"
   npm install
   npm run dev:electron
   ```

2. **Validate UI**
   - All components render
   - No errors in console
   - Theme toggle works
   - System metrics update

3. **Document Results**
   - Screenshot the dashboard
   - Note any errors
   - Confirm UI is production-ready

**NEXT (30-60 minutes):**

4. **Install Dependencies**
   ```powershell
   # Install Chocolatey + OpenSSL
   choco install openssl -y
   ```

5. **Generate Certificates**
   ```powershell
   cd tools
   .\certs-gen.ps1
   ```

6. **Handle better-sqlite3**
   - Option A: Install VS Build Tools (1GB download)
   - Option B: Use Docker
   - Option C: Try alternative SQLite library

**FINAL (30 minutes):**

7. **Full Integration Test**
   - Start orchestrator
   - Start dashboard
   - Run pairing simulator
   - Send test command
   - Verify audit log

## Success Criteria

### Dashboard Standalone (Today)
- ✅ App launches
- ✅ UI fully functional
- ✅ No blocking errors

### Full Integration (After dependencies)
- ✅ Orchestrator starts on port 8443
- ✅ Dashboard connects via WebSocket
- ✅ Pairing simulator connects
- ✅ Command execution works
- ✅ Audit log verified

## Support

If you encounter issues:

1. **Dashboard won't start:** Check Node.js version (`node --version` - need 18+)
2. **Module errors:** Delete `node_modules` and `package-lock.json`, then `npm install`
3. **Port conflicts:** Change port in dashboard settings
4. **Better-sqlite3 errors:** This is expected - use workarounds above

## Next Steps After Testing

Once dependencies are installed and Phase 1+2 are validated:

1. **Mark Phase 2 validated** in PROJECT-STATUS.md
2. **Proceed to Phase 3** (Android agent implementation)
3. **Or hardening** (token rotation, security improvements)
4. **Or UX polish** (macro playback, keyboard shortcuts)

---

**Let's start with the dashboard standalone test!** This requires no additional dependencies and will validate your Phase 2 work immediately.
