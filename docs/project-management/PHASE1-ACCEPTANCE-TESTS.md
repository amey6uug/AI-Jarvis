# Phase 1 Acceptance Test Checklist

> **Purpose**: Validate all Phase 1 requirements before proceeding to Phase 2  
> **Run Date**: _______________  
> **Tester**: _______________

---

## Pre-Test Setup

### Environment Information
- [ ] **Operating System**: ________________ (Linux / macOS / Windows)
- [ ] **Node.js Version**: ________________ (run: `node --version`)
- [ ] **npm Version**: ________________ (run: `npm --version`)
- [ ] **OpenSSL Version**: ________________ (run: `openssl version`)
- [ ] **Git Version**: ________________ (run: `git --version`)

### Initial Setup
```bash
cd "c:\Users\core3\OneDrive\Attachments\jarvis the next gen ai\orchestrator-v2"

# Install dependencies
npm install

# Build TypeScript
npm run build

# Verify build output exists
ls dist/
```

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

## Certificate Generation Tests

### Test 1.1: Generate Certificates
```bash
cd ..
bash tools/certs-gen.sh
```

**Expected Output**:
```
Generating CA certificate...
CA certificate generated successfully.

Generating server certificate...
Server certificate generated successfully.

Generating client template certificate...
Client template generated successfully.

Server certificate SHA256 fingerprint:
sha256:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99
```

**Verification**:
- [ ] `certs/ca.crt` exists
- [ ] `certs/ca.key` exists
- [ ] `certs/server.crt` exists
- [ ] `certs/server.key` exists
- [ ] `certs/client-template.crt` exists
- [ ] Fingerprint displayed correctly

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

### Test 1.2: Verify Certificate Chain
```bash
# Verify server cert signed by CA
openssl verify -CAfile certs/ca.crt certs/server.crt
```

**Expected Output**: `certs/server.crt: OK`

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

## Orchestrator Server Tests

### Test 2.1: Start Orchestrator Server
```bash
cd orchestrator-v2
npm start
```

**Expected Output**:
```
[INFO] Loading configuration...
[INFO] Initializing services...
[INFO] Starting HTTPS server on port 8443...
[INFO] WebSocket server ready
[INFO] Orchestrator running at https://localhost:8443
```

**Verification**:
- [ ] Server starts without errors
- [ ] Port 8443 is listening
- [ ] No certificate errors
- [ ] Logs show initialization complete

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

### Test 2.2: Health Check Endpoint
```bash
# In a new terminal
curl -k https://localhost:8443/health
```

**Expected Output**: `{"status":"ok","timestamp":"2025-11-05T12:34:56.789Z"}`

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

### Test 2.3: API Endpoints (Without Auth)
```bash
# Generate pairing QR
curl -k -X POST https://localhost:8443/api/pairing/qr

# List devices (should be empty initially)
curl -k https://localhost:8443/api/devices

# Get audit log
curl -k https://localhost:8443/api/audit
```

**Verification**:
- [ ] Pairing QR returns token and QR data
- [ ] Device list returns empty array `[]`
- [ ] Audit log returns empty array `[]` or GENESIS entry

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

## Pairing Flow Tests

### Test 3.1: Generate Pairing QR Code
```bash
node ../tools/pairing-sim.js
```

**Expected Output** (partial):
```
[INFO] Requesting pairing QR...
[INFO] Pairing QR received:
  Token: abc123...
  Host: 192.168.x.x
  Port: 8443
  Fingerprint: sha256:AA:BB:CC...
```

**Verification**:
- [ ] Token generated (24+ characters)
- [ ] Host IP is correct
- [ ] Port is 8443
- [ ] Fingerprint matches server cert

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

### Test 3.2: Complete Pairing Flow
**Continue from Test 3.1** (pairing-sim.js should continue running)

**Expected Output**:
```
[INFO] Pairing device...
[INFO] Device paired successfully!
  Device ID: dev_1234567890abc
  WebSocket URL: wss://192.168.x.x:8443/ws

[INFO] Connecting to WebSocket...
[INFO] WebSocket connection established
[INFO] Authenticated successfully
[INFO] Starting heartbeat (every 30s)...
[INFO] Heartbeat sent
```

**Verification**:
- [ ] Device paired successfully
- [ ] Device ID assigned
- [ ] Client certificate generated
- [ ] WebSocket connection established
- [ ] Authentication successful
- [ ] Heartbeat working

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

### Test 3.3: Verify Device in Registry
```bash
# In another terminal
curl -k https://localhost:8443/api/devices
```

**Expected Output** (similar to):
```json
[
  {
    "id": "dev_1234567890abc",
    "name": "Simulated Android Device",
    "isOnline": true,
    "lastSeen": "2025-11-05T12:34:56.789Z",
    "capabilities": ["open_url", "send_notification", "screenshot", "paste_clipboard", "get_battery"],
    "pairedAt": "2025-11-05T12:30:00.000Z"
  }
]
```

**Verification**:
- [ ] Device appears in list
- [ ] `isOnline: true`
- [ ] Capabilities array populated
- [ ] Last seen timestamp recent

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

## Command Routing Tests

### Test 4.1: Send Simple Command
```bash
DEVICE_ID="dev_1234567890abc"  # Replace with actual device ID

curl -k -X POST https://localhost:8443/api/command \
  -H "Content-Type: application/json" \
  -d "{
    \"deviceId\": \"$DEVICE_ID\",
    \"command\": \"open_url\",
    \"args\": {\"url\": \"https://example.com\"}
  }"
```

**Expected Output**:
```json
{
  "commandId": "cmd_xyz123",
  "status": "sent",
  "message": "Command sent to device"
}
```

**Verification** (check pairing-sim.js output):
```
[INFO] Received command: open_url
[INFO] Executing command...
[INFO] Command executed successfully
[INFO] Sending response...
```

**Checklist**:
- [ ] Command sent successfully
- [ ] Device received command
- [ ] Command executed
- [ ] Response sent back
- [ ] No errors in logs

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

### Test 4.2: Test Capability Enforcement
```bash
# Try sending a command the device doesn't support
curl -k -X POST https://localhost:8443/api/command \
  -H "Content-Type: application/json" \
  -d "{
    \"deviceId\": \"$DEVICE_ID\",
    \"command\": \"remote_shell\",
    \"args\": {\"cmd\": \"ls -la\"}
  }"
```

**Expected Output**:
```json
{
  "error": "Device does not have required capability: remote_shell"
}
```

**Verification**:
- [ ] Command rejected
- [ ] Error message indicates missing capability
- [ ] Device not contacted

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

### Test 4.3: Test Argument Validation
```bash
# Try sending invalid arguments
curl -k -X POST https://localhost:8443/api/command \
  -H "Content-Type: application/json" \
  -d "{
    \"deviceId\": \"$DEVICE_ID\",
    \"command\": \"open_url\",
    \"args\": {\"url\": \"not-a-valid-url\"}
  }"
```

**Expected Output**:
```json
{
  "error": "Invalid argument: url must be a valid URL"
}
```

**Verification**:
- [ ] Command rejected
- [ ] Validation error returned
- [ ] Device not contacted

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

## Audit Log Tests

### Test 5.1: Verify Audit Entries
```bash
curl -k https://localhost:8443/api/audit
```

**Expected Output** (should contain entries like):
```json
[
  {
    "timestamp": "2025-11-05T12:30:00.000Z",
    "deviceId": "dev_1234567890abc",
    "action": "device_paired",
    "userId": "system",
    "prevHash": "GENESIS",
    "hmac": "abc123..."
  },
  {
    "timestamp": "2025-11-05T12:31:00.000Z",
    "deviceId": "dev_1234567890abc",
    "action": "command_sent",
    "command": "open_url",
    "args": "{\"url\":\"https://example.com\"}",
    "userId": "system",
    "prevHash": "abc123...",
    "hmac": "def456..."
  },
  ...
]
```

**Verification**:
- [ ] GENESIS entry exists (first entry)
- [ ] Device pairing logged
- [ ] Commands logged
- [ ] HMAC chain present (prevHash → hmac)

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

### Test 5.2: Verify HMAC Chain Integrity
```bash
node ../tools/audit-verify.js logs/audit.log
```

**Expected Output**:
```
=== AUDIT LOG VERIFICATION ===

Reading audit log: logs/audit.log
Verifying HMAC chain...

✓ Entry 0: GENESIS (timestamp: 2025-11-05T12:00:00.000Z)
✓ Entry 1: device_paired (timestamp: 2025-11-05T12:30:00.000Z)
✓ Entry 2: command_sent (timestamp: 2025-11-05T12:31:00.000Z)
...

=== VERIFICATION COMPLETE ===
✓ All 15 entries verified successfully
✓ HMAC chain is intact
✓ No tampering detected

Statistics:
  Total entries: 15
  Unique devices: 1
  Unique users: 1
  Date range: 2025-11-05 12:00:00 - 2025-11-05 12:35:00

Action breakdown:
  device_paired: 1
  command_sent: 10
  command_response: 10
  heartbeat: 3
```

**Verification**:
- [ ] All entries verified
- [ ] HMAC chain intact
- [ ] No tampering detected
- [ ] Statistics displayed

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

### Test 5.3: Test Tamper Detection
```bash
# Manually corrupt an audit entry
sed -i 's/command_sent/command_hack/g' logs/audit.log

# Re-run verification
node ../tools/audit-verify.js logs/audit.log
```

**Expected Output**:
```
=== AUDIT LOG VERIFICATION ===

Reading audit log: logs/audit.log
Verifying HMAC chain...

✓ Entry 0: GENESIS
✓ Entry 1: device_paired
✗ Entry 2: HMAC verification failed!
  Expected: abc123...
  Actual: def456...
  TAMPERING DETECTED AT ENTRY 2

=== VERIFICATION FAILED ===
✗ HMAC chain broken at entry 2
✗ Log may have been tampered with
```

**Verification**:
- [ ] Tampering detected
- [ ] Specific entry identified
- [ ] Verification failed

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

**Cleanup**: Restore original audit log or regenerate:
```bash
rm logs/audit.log
# Restart orchestrator to create new log
```

---

## WebSocket Tests

### Test 6.1: Heartbeat Monitoring
**Keep pairing-sim.js running for 2 minutes**

**Expected Output** (every 30s):
```
[INFO] Heartbeat sent
[INFO] Heartbeat sent
[INFO] Heartbeat sent
```

**Verification** (check orchestrator logs):
```
[DEBUG] Heartbeat received from dev_1234567890abc
[DEBUG] Device dev_1234567890abc last seen updated
```

**Checklist**:
- [ ] Heartbeats sent every 30 seconds
- [ ] Orchestrator receives heartbeats
- [ ] Last seen timestamp updates
- [ ] Device remains online

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

### Test 6.2: Connection Timeout
**Stop pairing-sim.js (Ctrl+C), then wait 90 seconds**

**Expected Orchestrator Output**:
```
[WARN] Device dev_1234567890abc heartbeat timeout (90s)
[INFO] Marking device dev_1234567890abc as offline
```

**Verification**:
```bash
curl -k https://localhost:8443/api/devices
```

**Expected**: `"isOnline": false`

**Checklist**:
- [ ] Timeout detected after 90 seconds
- [ ] Device marked offline
- [ ] Device list reflects status

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

### Test 6.3: Reconnection
**Restart pairing-sim.js** (it should skip pairing and reconnect directly)

**Expected Output**:
```
[INFO] Connecting to WebSocket...
[INFO] WebSocket connection established
[INFO] Authenticated successfully
[INFO] Starting heartbeat...
```

**Expected Orchestrator Output**:
```
[INFO] Device dev_1234567890abc reconnected
[INFO] Marking device online
```

**Checklist**:
- [ ] Reconnection successful
- [ ] Device marked online
- [ ] No re-pairing required
- [ ] Heartbeat resumes

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

## Encrypted Storage Tests

### Test 7.1: Verify Database Encryption
```bash
# View raw database file (should be unreadable)
head -c 100 data/registry.db | od -c

# Expected: Binary/encrypted data, not plaintext SQL
```

**Verification**:
- [ ] Database file exists
- [ ] Contents are not plaintext
- [ ] No readable SQL commands visible

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

### Test 7.2: Database Integrity
```bash
# Use SQLite to verify structure (orchestrator must be stopped)
npm run db:check
```

**Expected Output**:
```
Checking database integrity...
✓ Database file exists
✓ Schema valid
✓ All tables present (devices, pairing_tokens)
✓ No corruption detected
✓ 1 device(s) registered
```

**Verification**:
- [ ] Database intact
- [ ] Schema correct
- [ ] Data accessible via orchestrator

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

## Unit Tests

### Test 8.1: Run Full Test Suite
```bash
npm test
```

**Expected Output**:
```
 PASS  __tests__/database.test.ts
  DeviceRegistry
    ✓ should register a new device (15ms)
    ✓ should get device by ID (5ms)
    ✓ should get device by certificate fingerprint (6ms)
    ✓ should update device status (8ms)
    ✓ should create pairing token (4ms)
    ✓ should consume pairing token (7ms)
    ✓ should not consume expired token (5ms)
    ... (17 tests total)

 PASS  __tests__/audit.test.ts
  AuditLogger
    ✓ should initialize with GENESIS entry (12ms)
    ✓ should log entries with HMAC chain (8ms)
    ✓ should verify valid chain (10ms)
    ✓ should detect tampered entries (9ms)
    ... (12 tests total)

 PASS  __tests__/command-router.test.ts
  CommandRouter
    ✓ should route valid commands (6ms)
    ✓ should enforce capabilities (5ms)
    ✓ should validate arguments (7ms)
    ✓ should require confirmation for sensitive commands (8ms)
    ... (19 tests total)

Test Suites: 3 passed, 3 total
Tests:       48 passed, 48 total
Snapshots:   0 total
Time:        4.521 s
```

**Verification**:
- [ ] All 48 tests pass
- [ ] No test failures
- [ ] No timeout errors
- [ ] Coverage >80% (if coverage enabled)

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

### Test 8.2: Test Coverage Report
```bash
npm test -- --coverage
```

**Expected Output**:
```
----------------------|---------|----------|---------|---------|
File                  | % Stmts | % Branch | % Funcs | % Lines |
----------------------|---------|----------|---------|---------|
All files             |   85.32 |    78.45 |   90.12 |   86.78 |
 src/                 |   82.14 |    75.32 |   88.67 |   83.91 |
  server.ts           |   88.23 |    81.25 |   92.31 |   89.47 |
  types.ts            |  100.00 |   100.00 |  100.00 |  100.00 |
 src/services/        |   87.45 |    79.83 |   91.23 |   88.32 |
  pairing.ts          |   85.67 |    77.42 |   89.47 |   86.53 |
  ws-handler.ts       |   84.91 |    78.95 |   88.89 |   85.71 |
  command-router.ts   |   91.23 |    83.64 |   94.74 |   92.15 |
 src/storage/         |   89.34 |    82.17 |   93.75 |   90.28 |
  database.ts         |   90.12 |    83.67 |   94.44 |   91.23 |
  audit.ts            |   88.56 |    80.67 |   93.06 |   89.33 |
----------------------|---------|----------|---------|---------|
```

**Verification**:
- [ ] Overall coverage >80%
- [ ] All critical files >75% coverage
- [ ] No major gaps in coverage

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

## Service Installation Tests

### Test 9.1: Linux (systemd)
```bash
# Copy service file
sudo cp systemd/jarvis.service /etc/systemd/system/

# Enable and start
sudo systemctl daemon-reload
sudo systemctl enable jarvis
sudo systemctl start jarvis

# Check status
sudo systemctl status jarvis

# Check logs
sudo journalctl -u jarvis -f
```

**Verification**:
- [ ] Service starts successfully
- [ ] Runs as non-root user
- [ ] Logs appear in journald
- [ ] Auto-starts on boot (reboot to verify)

**Result**: [ ] Pass [ ] Fail (or N/A if not Linux)  
**Notes**: ______________________________________________

---

### Test 9.2: macOS (launchd)
```bash
# Copy plist
cp launchd/com.jarvis.orchestrator.plist ~/Library/LaunchAgents/

# Load service
launchctl load ~/Library/LaunchAgents/com.jarvis.orchestrator.plist

# Check status
launchctl list | grep jarvis

# Check logs
tail -f /usr/local/var/log/jarvis.log
```

**Verification**:
- [ ] Service loads successfully
- [ ] Appears in launchctl list
- [ ] Logs to file
- [ ] Auto-starts on login (reboot to verify)

**Result**: [ ] Pass [ ] Fail (or N/A if not macOS)  
**Notes**: ______________________________________________

---

### Test 9.3: Windows (Manual Service)
Follow `WINDOWS-SERVICE.md` guide using one of:
- NSSM (Non-Sucking Service Manager)
- PM2 (Process Manager)
- Task Scheduler

**Verification**:
- [ ] Service installs successfully
- [ ] Starts automatically
- [ ] Runs in background
- [ ] Logs to file
- [ ] Auto-restarts on failure

**Result**: [ ] Pass [ ] Fail (or N/A if not Windows)  
**Notes**: ______________________________________________

---

## Acceptance Criteria Summary

| # | Criterion | Status | Notes |
|---|-----------|--------|-------|
| 1 | TLS server listens on port 8443 | [ ] Pass [ ] Fail | |
| 2 | Certificate generation script works | [ ] Pass [ ] Fail | |
| 3 | Pairing QR generation endpoint functional | [ ] Pass [ ] Fail | |
| 4 | Device pairing completes successfully | [ ] Pass [ ] Fail | |
| 5 | Encrypted SQLite registry stores devices | [ ] Pass [ ] Fail | |
| 6 | WebSocket accepts mTLS connections | [ ] Pass [ ] Fail | |
| 7 | Heartbeat monitoring detects offline devices | [ ] Pass [ ] Fail | |
| 8 | Command routing validates and dispatches | [ ] Pass [ ] Fail | |
| 9 | Capability enforcement blocks unauthorized commands | [ ] Pass [ ] Fail | |
| 10 | Confirmation flow triggers for sensitive commands | [ ] Pass [ ] Fail | |
| 11 | HMAC audit chain verifiable and tamper-evident | [ ] Pass [ ] Fail | |
| 12 | Service can be installed and auto-started | [ ] Pass [ ] Fail | |

**Overall Phase 1 Status**: [ ] PASS [ ] FAIL

---

## Performance Benchmarks

### Latency Tests
```bash
# Measure API response times
time curl -k https://localhost:8443/api/devices

# Expected: <50ms for simple queries
```

**Results**:
- `/health`: _______ ms
- `/api/devices`: _______ ms
- `/api/audit`: _______ ms
- `/api/command`: _______ ms

---

### Load Tests
```bash
# Install autocannon
npm install -g autocannon

# Run load test (100 req/s for 30s)
autocannon -c 100 -d 30 https://localhost:8443/health -k
```

**Expected Output**:
```
Running 30s test @ https://localhost:8443/health
100 connections

Stat         Avg     Stdev    Max
Latency (ms) 25      12       150
Req/Sec      3200    450      3800
Bytes/Sec    640 kB  90 kB    760 kB

90k requests in 30s, 19.2 MB read
```

**Verification**:
- [ ] Average latency <50ms
- [ ] >2000 req/sec throughput
- [ ] No errors under load

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

## Security Scan

### Test 11.1: npm audit
```bash
npm audit
```

**Expected Output**: `found 0 vulnerabilities`

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

### Test 11.2: Dependency Check
```bash
npm outdated
```

**Verification**:
- [ ] No critical outdated packages
- [ ] Security updates applied

**Result**: [ ] Pass [ ] Fail  
**Notes**: ______________________________________________

---

## Final Checklist

- [ ] All 12 acceptance criteria passed
- [ ] All 48 unit tests passed
- [ ] Certificate generation works
- [ ] Pairing flow completes end-to-end
- [ ] Commands route correctly
- [ ] Audit log verifiable
- [ ] Service installs on target OS
- [ ] Performance benchmarks met
- [ ] Security scan clean
- [ ] Documentation complete

---

## Issues Encountered

| # | Issue | Severity | Status | Resolution |
|---|-------|----------|--------|------------|
| 1 | | [ ] Critical [ ] Major [ ] Minor | [ ] Open [ ] Resolved | |
| 2 | | [ ] Critical [ ] Major [ ] Minor | [ ] Open [ ] Resolved | |
| 3 | | [ ] Critical [ ] Major [ ] Minor | [ ] Open [ ] Resolved | |

---

## Sign-Off

**Tester Name**: ___________________  
**Date**: ___________________  
**Signature**: ___________________

**Phase 1 Status**: [ ] APPROVED FOR PHASE 2 [ ] REQUIRES FIXES

**Next Steps**:
- [ ] Begin Phase 2 (Electron Dashboard)
- [ ] Fix blocking issues
- [ ] Re-test failed criteria

---

**Report Generated**: November 5, 2025  
**Last Updated**: ___________________
