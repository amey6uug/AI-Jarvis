# Jarvis Laptop Agent

Production-ready Windows service agent for Jarvis Next Gen with mTLS, pairing, and command execution.

## Features

✅ **mTLS WebSocket Client** - Secure WebSocket with certificate authentication  
✅ **Automatic Reconnection** - Exponential backoff with jitter  
✅ **HTTP Pairing Flow** - QR code scanning and certificate exchange  
✅ **Command Handlers** - URL opening, notifications, clipboard, script execution, system info  
✅ **HMAC Audit Chain** - Cryptographically chained audit log  
✅ **Health Endpoint** - HTTP endpoint for monitoring (`/health`)  
✅ **Structured Logging** - JSON logs to `jarvis.log` and `jarvis.err.log`  
✅ **Windows Service** - NSSM installer for persistent background operation

## Requirements

- **Node.js 18+** (LTS recommended)
- **Windows 10/11** (for service installation)
- **Administrator privileges** (for service installation only)

## Quick Start

### 1. Install Dependencies

```powershell
cd C:\jarvis-laptop-agent
npm install
```

### 2. Configure Environment (Optional)

Create `.env` or set system environment variables:

```powershell
$env:ORCH_WS = "wss://192.168.1.100:8081/ws"
$env:ORCH_HTTP = "https://192.168.1.100:8080"
$env:LOG_LEVEL = "info"  # debug|info|warn|error
```

### 3. Pair with Orchestrator

**Method A: Manual Certificate Copy**

1. Get certificates from orchestrator at `orchestrator-v2/config/keys/`
2. Copy to `C:\jarvis-laptop-agent\certs\`:
   - `ca.crt` - Certificate Authority
   - `client.crt` - Client certificate  
   - `client.key` - Client private key

**Method B: Pairing Token (Future)**

```powershell
node index.js --pair=TOKEN_FROM_QR
```

### 4. Run Agent Manually (Testing)

```powershell
npm start
```

You should see:
```
{"timestamp":"2025-11-05T...","level":"INFO","message":"Jarvis Laptop Agent starting..."}
{"timestamp":"2025-11-05T...","level":"INFO","message":"Health endpoint started","url":"http://localhost:3005/health"}
{"timestamp":"2025-11-05T...","level":"INFO","message":"Connecting to orchestrator"}
{"timestamp":"2025-11-05T...","level":"INFO","message":"WebSocket connected"}
{"timestamp":"2025-11-05T...","level":"INFO","message":"Pairing acknowledged"}
```

### 5. Test Health Endpoint

```powershell
curl http://localhost:3005/health
```

Expected output:
```json
{
  "status": "healthy",
  "deviceId": "abc123...",
  "deviceName": "LAPTOP-XYZ",
  "uptime": 45.2,
  "connected": true,
  "reconnectAttempts": 0,
  "timestamp": 1699200000000
}
```

## Install as Windows Service

### Install Service (Run as Administrator)

```powershell
# Navigate to tools directory
cd "C:\path\to\jarvis\tools"

# Run NSSM installer
.\install-nssm.ps1
```

The script will:
1. Download and install NSSM
2. Create service directory at `C:\jarvis-laptop-agent`
3. Configure service with:
   - Name: `JarvisAgent`
   - Startup: Automatic
   - Logs: `C:\jarvis-laptop-agent\jarvis.log`
4. Start the service

### Manage Service

```powershell
# Check status
sc query JarvisAgent
# or
Get-Service JarvisAgent

# Start service
nssm start JarvisAgent

# Stop service
nssm stop JarvisAgent

# Restart service
nssm restart JarvisAgent

# View logs (live tail)
Get-Content C:\jarvis-laptop-agent\jarvis.log -Tail 50 -Wait

# View error logs
Get-Content C:\jarvis-laptop-agent\jarvis.err.log -Tail 50 -Wait
```

### Uninstall Service

```powershell
# Stop and remove service
nssm stop JarvisAgent
nssm remove JarvisAgent confirm

# Or use the generated uninstall script
C:\jarvis-laptop-agent\uninstall-service.ps1
```

## Supported Commands

The agent supports the following commands from the orchestrator:

### `open_url`
Opens URL in default browser.

```json
{
  "command": "open_url",
  "args": {
    "url": "https://example.com"
  }
}
```

### `notification`
Displays Windows desktop notification.

```json
{
  "command": "notification",
  "args": {
    "title": "Test Notification",
    "body": "This is a test message"
  }
}
```

### `clipboard_get`
Retrieves clipboard content.

```json
{
  "command": "clipboard_get",
  "args": {}
}
```

### `clipboard_set`
Sets clipboard content.

```json
{
  "command": "clipboard_set",
  "args": {
    "content": "Hello, clipboard!"
  }
}
```

### `run_script`
Executes PowerShell script (safe mode with whitelist).

```json
{
  "command": "run_script",
  "args": {
    "script": "Get-Process | Select-Object -First 5"
  }
}
```

**Safety Features:**
- Command whitelist (blocks `rm -rf`, `format`, `shutdown`, etc.)
- 1000 character limit
- 30 second timeout
- 1MB output buffer limit

### `system_info`
Returns system information.

```json
{
  "command": "system_info",
  "args": {}
}
```

### `ping`
Connectivity test.

```json
{
  "command": "ping",
  "args": {}
}
```

## Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `ORCH_WS` | `wss://localhost:8081/ws` | Orchestrator WebSocket URL |
| `ORCH_HTTP` | `https://localhost:8080` | Orchestrator HTTP URL |
| `HEALTH_PORT` | `3005` | Health endpoint port |
| `LOG_LEVEL` | `info` | Logging level (debug/info/warn/error) |

### File Structure

```
C:\jarvis-laptop-agent\
├── index.js              # Main agent code
├── package.json          # Dependencies
├── device-id.txt         # Persistent device ID
├── jarvis.log            # Info/debug logs (JSON)
├── jarvis.err.log        # Error logs (JSON)
├── audit.log             # HMAC-chained audit trail
├── certs/                # mTLS certificates
│   ├── ca.crt            # Certificate Authority
│   ├── client.crt        # Client certificate
│   └── client.key        # Client private key
├── node_modules/         # Dependencies
└── uninstall-service.ps1 # Generated by NSSM installer
```

## Security

### Certificate Permissions

The `certs/` directory is automatically configured with restricted ACLs:
- **Administrators** - Full Control
- **SYSTEM** - Full Control  
- **Current User** - Full Control
- All other users - No access

### Command Execution

The `run_script` handler has safety features:
- Dangerous command patterns are blocked (`rm -rf`, `format`, `shutdown`, etc.)
- Script length limited to 1000 characters
- Execution timeout of 30 seconds
- Output limited to 1MB

**⚠️ Warning:** Do not expose this agent to untrusted networks or use weak certificates in production.

## Logging

### Log Format (JSON)

All logs are structured JSON for easy parsing:

```json
{
  "timestamp": "2025-11-05T12:34:56.789Z",
  "level": "INFO",
  "message": "Command executed successfully",
  "commandId": "abc123",
  "command": "open_url"
}
```

### Log Levels

- **DEBUG** - Verbose diagnostic information
- **INFO** - Normal operational events
- **WARN** - Warning conditions
- **ERROR** - Error conditions

### Audit Trail

The `audit.log` contains a cryptographically chained log of all events:
- WebSocket connections/disconnections
- Pairing events
- Commands received
- Command successes/failures
- Each entry includes HMAC hash linking to previous entry

## Troubleshooting

### Agent won't start

1. Check Node.js is installed:
   ```powershell
   node --version  # Should be v18+
   ```

2. Check certificates exist:
   ```powershell
   Test-Path C:\jarvis-laptop-agent\certs\ca.crt
   Test-Path C:\jarvis-laptop-agent\certs\client.crt
   Test-Path C:\jarvis-laptop-agent\certs\client.key
   ```

3. Check error logs:
   ```powershell
   Get-Content C:\jarvis-laptop-agent\jarvis.err.log -Tail 20
   ```

### WebSocket connection fails

1. Verify orchestrator is running:
   ```powershell
   curl https://localhost:8080/health -k
   ```

2. Check firewall rules (ports 8080, 8081)

3. Verify certificates match orchestrator's CA

4. Check agent logs for TLS errors

### Service won't start

1. Check service status:
   ```powershell
   Get-Service JarvisAgent | Format-List *
   ```

2. Check NSSM logs:
   ```powershell
   nssm dump JarvisAgent
   ```

3. Verify Node.js path:
   ```powershell
   Test-Path "C:\Program Files\nodejs\node.exe"
   ```

4. Check service event logs:
   ```powershell
   Get-EventLog -LogName Application -Source JarvisAgent -Newest 10
   ```

### Commands not executing

1. Check agent is paired:
   ```powershell
   curl http://localhost:3005/health
   ```

2. Verify `status: "healthy"` and `connected: true`

3. Check command handler logs in `jarvis.log`

4. Verify command format matches expected schema

## Development

### Watch Mode

```powershell
npm run dev  # Auto-restart on file changes
```

### Testing

```powershell
# Run test harness
npm test
```

### Adding New Commands

1. Add handler function to `commandHandlers` object in `index.js`
2. Implement async function with signature: `async (args) => result`
3. Throw errors for invalid inputs or failures
4. Return result object for ACK
5. Test with orchestrator

Example:
```javascript
async my_command({ param1, param2 }) {
  if (!param1) throw new Error('param1 required');
  
  // Do work
  const result = doSomething(param1, param2);
  
  return { success: true, result };
}
```

## License

MIT - See LICENSE file

## Support

For issues or questions:
- Check logs: `jarvis.log` and `jarvis.err.log`
- Review audit trail: `audit.log`
- Check health endpoint: `http://localhost:3005/health`
- Verify certificates are valid and not expired
- Ensure orchestrator is reachable and running

---

**Built for Jarvis Next Gen - Local-first AI orchestration**
