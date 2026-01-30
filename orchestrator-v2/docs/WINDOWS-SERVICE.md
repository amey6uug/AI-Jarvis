# Jarvis Orchestrator - Windows Service Setup

## Option 1: NSSM (Non-Sucking Service Manager) - Recommended

### Install NSSM

Download from: https://nssm.cc/download

```powershell
# Extract nssm.exe to C:\nssm\nssm.exe

# Install as service
C:\nssm\nssm.exe install JarvisOrchestrator "C:\Program Files\nodejs\node.exe" "C:\jarvis\orchestrator-v2\dist\server.js"

# Set working directory
C:\nssm\nssm.exe set JarvisOrchestrator AppDirectory "C:\jarvis\orchestrator-v2"

# Set environment variables
C:\nssm\nssm.exe set JarvisOrchestrator AppEnvironmentExtra NODE_ENV=production DB_ENCRYPTION_KEY=CHANGE_ME AUDIT_HMAC_SECRET=CHANGE_ME

# Configure restart policy
C:\nssm\nssm.exe set JarvisOrchestrator AppExit Default Restart
C:\nssm\nssm.exe set JarvisOrchestrator AppRestartDelay 10000

# Set stdout/stderr logging
C:\nssm\nssm.exe set JarvisOrchestrator AppStdout "C:\jarvis\orchestrator-v2\logs\output.log"
C:\nssm\nssm.exe set JarvisOrchestrator AppStderr "C:\jarvis\orchestrator-v2\logs\error.log"

# Start service
C:\nssm\nssm.exe start JarvisOrchestrator
```

### Manage Service

```powershell
# Start
C:\nssm\nssm.exe start JarvisOrchestrator

# Stop
C:\nssm\nssm.exe stop JarvisOrchestrator

# Restart
C:\nssm\nssm.exe restart JarvisOrchestrator

# Remove
C:\nssm\nssm.exe remove JarvisOrchestrator confirm
```

## Option 2: PowerShell Script Autostart

Create `start-jarvis.ps1`:

```powershell
# Start Jarvis Orchestrator
$env:NODE_ENV = "production"
$env:DB_ENCRYPTION_KEY = "CHANGE_ME_IN_PRODUCTION"
$env:AUDIT_HMAC_SECRET = "CHANGE_ME_IN_PRODUCTION"

Set-Location "C:\jarvis\orchestrator-v2"
node dist\server.js
```

Add to Windows Task Scheduler:
- Open Task Scheduler
- Create Basic Task → "Jarvis Orchestrator"
- Trigger: At startup
- Action: Start a program
- Program: `powershell.exe`
- Arguments: `-ExecutionPolicy Bypass -File "C:\jarvis\start-jarvis.ps1"`
- Run whether user is logged on or not
- Run with highest privileges

## Option 3: Manual Start with PM2

```powershell
# Install PM2
npm install -g pm2
npm install -g pm2-windows-startup

# Configure PM2 to start on boot
pm2-startup install

# Start Jarvis with PM2
cd C:\jarvis\orchestrator-v2
pm2 start dist\server.js --name jarvis-orchestrator

# Save PM2 config
pm2 save

# View logs
pm2 logs jarvis-orchestrator

# Restart
pm2 restart jarvis-orchestrator
```

## Firewall Configuration

```powershell
# Allow port 8443 through Windows Firewall
New-NetFirewallRule -DisplayName "Jarvis Orchestrator" -Direction Inbound -LocalPort 8443 -Protocol TCP -Action Allow
```

## Testing

```powershell
# Test HTTPS endpoint
curl.exe -k https://localhost:8443

# Should return: {"status":"ok","service":"jarvis-orchestrator","version":"2.0.0"}
```
