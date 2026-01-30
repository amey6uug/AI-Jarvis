# End-to-End Integration Testing Guide

## 🎯 Test Phases 1, 2, and 3 Together

This guide walks through testing the complete JARVIS system: **Orchestrator (Phase 1) → Dashboard (Phase 2) → Android Agent (Phase 3)**

## 📋 Pre-Test Checklist

### Phase 1: Orchestrator Ready
- [ ] Node.js 18+ installed
- [ ] SQLite database initialized
- [ ] TLS certificates generated (`certs-gen.sh`)
- [ ] Port 8443 available (not blocked by firewall)
- [ ] `server.js` can start without errors

### Phase 2: Dashboard Ready
- [ ] Node.js 18+ installed
- [ ] Dependencies installed (`npm install` in dashboard/)
- [ ] Vite can build (`npm run build`)
- [ ] Electron can launch (`npm run dev:electron`)

### Phase 3: Android Agent Ready
- [ ] Android Studio installed
- [ ] Android device (API 26+) or emulator
- [ ] USB debugging enabled
- [ ] APK built (`./gradlew assembleDebug`)
- [ ] ADB connected (`adb devices`)

---

## 🧪 Test Suite 1: Orchestrator Standalone

### Test 1.1: Certificate Generation
```powershell
cd "c:\Users\core3\OneDrive\Attachments\jarvis the next gen ai\orchestrator"

# Run certificate generation script
bash certs-gen.sh

# Verify certificates created
ls certs/
# Expected files:
# - ca-key.pem (CA private key)
# - ca-cert.pem (CA certificate)
# - server-key.pem (Server private key)
# - server-cert.pem (Server certificate)

# Test certificate validity
openssl x509 -in certs/ca-cert.pem -text -noout
```

**Success Criteria**:
- ✅ All 4 certificate files exist
- ✅ CA cert is valid for 10 years
- ✅ Server cert is signed by CA
- ✅ No errors during generation

### Test 1.2: Orchestrator Startup
```powershell
cd orchestrator
node server.js
```

**Expected Output**:
```
🔐 TLS certificates loaded
📦 Database initialized: jarvis.db
🚀 HTTPS server listening on https://localhost:8443
🔌 WebSocket server ready on wss://localhost:8443/ws
✅ JARVIS Orchestrator started successfully
```

**Success Criteria**:
- ✅ Server starts without errors
- ✅ HTTPS server on port 8443
- ✅ WebSocket endpoint active
- ✅ Database file created (jarvis.db)

### Test 1.3: API Endpoints
```powershell
# Test health check
curl -k https://localhost:8443/health

# Expected: {"status":"ok","timestamp":...}

# Test WebSocket (using wscat)
npm install -g wscat
wscat -c wss://localhost:8443/ws --no-check

# Should connect and show: Connected (press CTRL+C to quit)
```

**Success Criteria**:
- ✅ /health returns 200 OK
- ✅ WebSocket accepts connection
- ✅ TLS handshake succeeds

---

## 🧪 Test Suite 2: Dashboard Standalone

### Test 2.1: Build & Launch
```powershell
cd "c:\Users\core3\OneDrive\Attachments\jarvis the next gen ai\dashboard"

# Install dependencies (first time only)
npm install

# Start development server
npm run dev:electron
```

**Expected Behavior**:
1. Vite dev server starts on http://localhost:5173
2. Electron window opens (1400x900)
3. DevTools automatically open
4. Dashboard UI visible

**Success Criteria**:
- ✅ No npm install errors
- ✅ Vite server starts <5 seconds
- ✅ Electron window displays UI
- ✅ Nova Core rings visible (red = disconnected)
- ✅ System metrics loading
- ✅ Connection status: "Disconnected" (bottom-right)

### Test 2.2: UI Components
**Check each view**:
- [ ] **Dashboard**: Nova Core, System Metrics, Device Panel
- [ ] **Commands**: Command Composer with 9 command types
- [ ] **Audit**: Empty audit log table
- [ ] **Camera**: "Select a device" message
- [ ] **Settings**: Orchestrator URL field (default: wss://localhost:8443/ws)

**Success Criteria**:
- ✅ All 5 views accessible via sidebar
- ✅ No console errors
- ✅ System metrics update every 2 seconds
- ✅ Theme toggle works (dark/light)

### Test 2.3: Configuration
1. Click **Settings** (gear icon)
2. Verify orchestrator URL: `wss://localhost:8443/ws`
3. Click **Save Settings**
4. Check console: No errors

**Success Criteria**:
- ✅ Settings save successfully
- ✅ "Saved!" confirmation appears

---

## 🧪 Test Suite 3: Orchestrator ↔ Dashboard Integration

### Test 3.1: WebSocket Connection
**Setup**:
1. Start orchestrator: `node server.js` (Terminal 1)
2. Start dashboard: `npm run dev:electron` (Terminal 2)

**Expected Behavior**:
- Dashboard connection status turns **GREEN**: "● Connected"
- Nova Core rings turn **YELLOW** (no devices yet)
- Orchestrator logs: `WebSocket client connected`

**Success Criteria**:
- ✅ Connection established within 2 seconds
- ✅ Heartbeat messages every 30 seconds (check orchestrator logs)
- ✅ No errors in either console

### Test 3.2: Simulate Pairing (pairing-sim.js)

**Create pairing simulator**:
```javascript
// pairing-sim.js
const WebSocket = require('ws');
const crypto = require('crypto');

const ws = new WebSocket('wss://localhost:8443/ws', {
  rejectUnauthorized: false // For self-signed certs
});

ws.on('open', () => {
  console.log('✅ Connected to orchestrator');
  
  // Send pairing request
  const deviceId = crypto.randomUUID();
  ws.send(JSON.stringify({
    type: 'pairing_request',
    deviceId,
    deviceName: 'Test Device (Simulator)',
    deviceType: 'android',
    capabilities: ['screenshot', 'location', 'clipboard']
  }));
  
  console.log(`📱 Pairing request sent: ${deviceId}`);
});

ws.on('message', (data) => {
  const msg = JSON.parse(data.toString());
  console.log('📥 Received:', msg.type);
  
  if (msg.type === 'pairing_response') {
    console.log('✅ Pairing successful!');
    console.log('📜 Certificate:', msg.certificate.substring(0, 50) + '...');
  }
  
  if (msg.type === 'command') {
    console.log('🎮 Command:', msg.command, msg.arguments);
    
    // Send ACK
    ws.send(JSON.stringify({
      type: 'command_ack',
      commandId: msg.commandId
    }));
    
    // Simulate execution (2 seconds)
    setTimeout(() => {
      ws.send(JSON.stringify({
        type: 'command_result',
        commandId: msg.commandId,
        success: true,
        output: 'Command executed successfully'
      }));
    }, 2000);
  }
});

ws.on('error', (err) => console.error('❌ Error:', err.message));
```

**Run simulator**:
```powershell
node pairing-sim.js
```

**Expected Output**:
```
✅ Connected to orchestrator
📱 Pairing request sent: abc-def-ghi
📥 Received: pairing_response
✅ Pairing successful!
📜 Certificate: -----BEGIN CERTIFICATE-----MIIDXTCCAkW...
```

**Dashboard should show**:
- Device appears in Device Panel
- Device name: "Test Device (Simulator)"
- Status: **Online** (green dot)
- Capabilities: 3 badges (screenshot, location, clipboard)

**Success Criteria**:
- ✅ Pairing completes <5 seconds
- ✅ Device visible in dashboard
- ✅ Certificate issued by orchestrator
- ✅ Audit log entry: "device_paired"

### Test 3.3: Send Command
1. In dashboard, **select the test device**
2. Click **Commands** in sidebar
3. Select "Screenshot" command
4. Click **Send Command**

**Expected Flow**:
```
Dashboard → Orchestrator → Simulator
   ↓            ↓             ↓
Send Cmd → Route Cmd → Receive Cmd
               ↓             ↓
           Store Cmd → Execute (2s)
               ↑             ↓
           Result ← ─ Send Result
               ↓
         Dashboard ← ─ ─ ─ ─
```

**Console Outputs**:

**Orchestrator**:
```
📤 Command sent: screenshot → abc-def-ghi
✅ Command ACK received
✅ Command result: success
```

**Simulator**:
```
🎮 Command: screenshot {}
✅ Command executed successfully
```

**Dashboard**:
- Command appears in "Recent Commands"
- Status: **Pending** → **Success** (green)
- Timestamp visible

**Success Criteria**:
- ✅ Command delivered <500ms
- ✅ ACK received
- ✅ Result returned in 2 seconds
- ✅ Audit entry created
- ✅ Command history updated

### Test 3.4: Audit Verification
```powershell
cd orchestrator
node audit-verify.js
```

**Expected Output**:
```
🔍 Verifying audit log integrity...
✅ Entry 1: device_paired - HMAC valid
✅ Entry 2: command_sent - HMAC valid
✅ Entry 3: command_executed - HMAC valid
✅ Chain integrity: VALID
📊 Total entries: 3
🎉 Audit log verified successfully!
```

**Success Criteria**:
- ✅ All entries have valid HMAC
- ✅ Chain integrity maintained
- ✅ No gaps in timestamp sequence

---

## 🧪 Test Suite 4: Android Agent Integration

### Test 4.1: APK Installation
```powershell
cd android-agent

# Build debug APK
./gradlew assembleDebug

# Install on device
adb install app/build/outputs/apk/debug/app-debug.apk

# Verify installed
adb shell pm list packages | findstr jarvis
# Expected: package:com.jarvis.agent
```

**Success Criteria**:
- ✅ APK builds without errors
- ✅ APK installs successfully
- ✅ App icon appears on device

### Test 4.2: Permission Grants
```powershell
# Grant all permissions at once
adb shell pm grant com.jarvis.agent android.permission.CAMERA
adb shell pm grant com.jarvis.agent android.permission.ACCESS_FINE_LOCATION
adb shell pm grant com.jarvis.agent android.permission.ACCESS_COARSE_LOCATION
adb shell pm grant com.jarvis.agent android.permission.RECORD_AUDIO
adb shell pm grant com.jarvis.agent android.permission.POST_NOTIFICATIONS

# Disable battery optimization
adb shell dumpsys deviceidle whitelist +com.jarvis.agent

# Verify permissions
adb shell dumpsys package com.jarvis.agent | findstr permission
```

**Success Criteria**:
- ✅ All permissions granted
- ✅ No "Permission denied" errors
- ✅ App whitelisted for battery optimization

### Test 4.3: Device Pairing (Real Android Agent)
**Orchestrator** (Terminal 1):
```powershell
cd orchestrator
node server.js
```

**Dashboard** (Terminal 2):
```powershell
cd dashboard
npm run dev:electron
```

**Android Device**:
1. Open **JARVIS Agent** app
2. Tap **"Pair Device"**
3. Point camera at dashboard QR code
4. Wait for "Pairing Successful" message

**Expected Behavior**:

**Orchestrator Console**:
```
📱 Pairing request from: Samsung Galaxy S21 (Android 13)
🔐 Generating certificate...
✅ Certificate issued
📤 Pairing response sent
```

**Dashboard**:
- New device appears: "Samsung Galaxy S21"
- Status: **Online**
- Capabilities: All 9 commands (if permissions granted)

**Android App**:
- "Pairing Successful!" toast
- Notification: "JARVIS Agent - Connected"
- Main screen shows: Connected status

**Success Criteria**:
- ✅ QR scan works
- ✅ Certificate generated and stored in Keystore
- ✅ WebSocket connection established (mTLS)
- ✅ Device visible in dashboard
- ✅ Foreground service notification visible

### Test 4.4: Screenshot Command (Real Device)
1. In dashboard, **select Android device**
2. Click **Commands**
3. Select **"Screenshot"**
4. Click **Send Command**

**Android Device**:
- Screenshot permission prompt appears (first time)
- Screenshot captured
- Upload progress notification

**Dashboard**:
- Command status: Pending → Success
- Screenshot thumbnail in result (optional)

**Success Criteria**:
- ✅ Command received on device <1 second
- ✅ Screenshot captured successfully
- ✅ Result returned to dashboard
- ✅ Audit entry created

### Test 4.5: Location Command
1. Send **"Location"** command from dashboard

**Android Device**:
- GPS activated (if needed)
- Location acquired

**Dashboard**:
- Result shows: `{ "lat": 37.7749, "lng": -122.4194, "accuracy": 10 }`

**Success Criteria**:
- ✅ Location permission granted
- ✅ GPS coordinates returned
- ✅ Accuracy <50 meters (if GPS available)

### Test 4.6: Camera Stream (WebRTC)
1. Click **Camera** in dashboard
2. Select Android device
3. Click **"Start Stream"**

**Android Device**:
- Camera permission prompt (first time)
- Camera preview starts
- Notification: "Camera in use"

**Dashboard**:
- WebRTC negotiation (offer/answer/ICE)
- Video stream appears
- Connection quality: Good/Fair/Poor

**Success Criteria**:
- ✅ Camera permission granted
- ✅ WebRTC connection established
- ✅ Video stream visible <3 seconds
- ✅ Stream stops cleanly
- ✅ No memory leaks (check Android Profiler)

### Test 4.7: Offline Queue
**Simulate offline scenario**:
1. Disconnect Android device from Wi-Fi
2. Send 3 commands from dashboard (will fail)
3. Reconnect Android device to Wi-Fi

**Expected Behavior**:
- Commands queued locally on orchestrator
- When device reconnects, commands execute automatically
- Results returned to dashboard

**Success Criteria**:
- ✅ Commands queued during offline
- ✅ Commands execute on reconnect
- ✅ Queue persists across app restart

### Test 4.8: Boot Persistence
1. **Reboot Android device**
2. Wait for device to start
3. Check dashboard - device should auto-reconnect

**Success Criteria**:
- ✅ MainService starts on boot
- ✅ WebSocket reconnects automatically
- ✅ Device appears online in dashboard

---

## 🧪 Test Suite 5: Confirmation Flow

### Test 5.1: Dangerous Command Confirmation
1. Send **"Shell"** command: `{ "command": "rm -rf /sdcard/test" }`

**Expected Flow**:
1. Dashboard sends command
2. Orchestrator marks as dangerous
3. Orchestrator sends confirmation request to dashboard
4. **Confirmation Modal** appears in dashboard
5. User clicks **Approve** or **Deny**
6. Response sent to orchestrator
7. Orchestrator forwards to device (if approved)
8. Device executes (if approved)

**Success Criteria**:
- ✅ Confirmation modal appears
- ✅ 30-second countdown visible
- ✅ Command details displayed
- ✅ If approved: command executes
- ✅ If denied: command rejected
- ✅ If timeout: auto-denied
- ✅ Audit entry for confirmation

---

## 🧪 Test Suite 6: Stress Testing

### Test 6.1: Multiple Devices
**Pair 3+ devices** (use simulators or real devices)

**Success Criteria**:
- ✅ All devices connect simultaneously
- ✅ Commands route to correct device
- ✅ No cross-device command leakage
- ✅ Dashboard shows all devices

### Test 6.2: Rapid Commands
**Send 20 commands in 10 seconds**

**Success Criteria**:
- ✅ All commands queued
- ✅ Rate limiting applied (max 10/minute)
- ✅ No dropped commands
- ✅ No orchestrator crash

### Test 6.3: 24-Hour Stability
**Run orchestrator, dashboard, and agent for 24 hours**

**Monitor**:
- Memory usage (should stay <500MB)
- CPU usage (should stay <10%)
- Battery drain on Android (<2%/hour idle)
- WebSocket reconnections
- Heartbeat consistency

**Success Criteria**:
- ✅ No crashes
- ✅ No memory leaks
- ✅ WebSocket stays connected
- ✅ Commands still execute correctly

---

## 📊 Success Criteria Summary

### Phase 1 (Orchestrator)
- ✅ HTTPS server on port 8443
- ✅ WebSocket endpoint active
- ✅ SQLite database operational
- ✅ Audit log with HMAC integrity
- ✅ Certificate issuance working

### Phase 2 (Dashboard)
- ✅ Electron app launches
- ✅ Nova Core HUD animates
- ✅ System metrics update
- ✅ WebSocket connects to orchestrator
- ✅ QR code generation works
- ✅ Command composer functional
- ✅ Audit log displays entries
- ✅ Confirmation modal appears

### Phase 3 (Android Agent)
- ✅ APK installs on Android 8.0+
- ✅ QR pairing works
- ✅ Certificate stored in Keystore
- ✅ mTLS WebSocket connection
- ✅ All 9 commands execute
- ✅ WebRTC camera stream works
- ✅ Offline queue functional
- ✅ Boot persistence works
- ✅ Battery drain acceptable

---

## 🐛 Common Issues & Fixes

### Issue: Dashboard won't connect to orchestrator
**Symptoms**: "Disconnected" status persists

**Fixes**:
1. Check orchestrator is running: `netstat -an | findstr 8443`
2. Check firewall: Allow port 8443
3. Verify URL in Settings: `wss://localhost:8443/ws`
4. Check certificate: `openssl s_client -connect localhost:8443`

### Issue: Android agent won't pair
**Symptoms**: "Pairing failed" error

**Fixes**:
1. Check network: Device and laptop on same Wi-Fi
2. Use laptop IP instead of localhost: `wss://192.168.1.100:8443/ws`
3. Verify permissions granted: Camera permission needed for QR scan
4. Check orchestrator logs for errors

### Issue: WebRTC stream not working
**Symptoms**: "Start Stream" button does nothing

**Fixes**:
1. Grant camera permission: `adb shell pm grant com.jarvis.agent android.permission.CAMERA`
2. Check STUN servers reachable
3. Verify WebRTC implemented in agent (Phase 3.3)
4. Check console for ICE candidate errors

### Issue: Commands not executing
**Symptoms**: Commands stuck in "Pending"

**Fixes**:
1. Check device online status
2. Verify WebSocket connection
3. Check permissions on device
4. Review orchestrator logs for routing errors
5. Test with simple command first (clipboard)

---

## 🎉 Next Steps After Successful Testing

1. **Phase 3 Complete** - Mark as validated ✅
2. **Option A**: Build iOS agent (Swift, Phase 4)
3. **Option B**: Hardening (token rotation, revoke flow, backups)
4. **Option C**: Macro playback + UX polish
5. **Option D**: Distribution (APK signing, F-Droid, installers)

---

**Ready to test?** Start with Test Suite 1 (Orchestrator Standalone) and work your way up! 🚀
