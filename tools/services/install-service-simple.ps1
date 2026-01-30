# Simple NSSM Service Installer for Jarvis Laptop Agent
# Run this as Administrator

param(
    [string]$AgentPath = "C:\Users\core3\OneDrive\Attachments\jarvis the next gen ai\agent",
    [string]$ServiceName = "JarvisAgent"
)

Write-Host "=== Jarvis Agent - Service Installer ===" -ForegroundColor Cyan
Write-Host ""

# Check if running as Administrator
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-NOT $isAdmin) {
    Write-Host "ERROR: This script must be run as Administrator" -ForegroundColor Red
    Write-Host "Right-click PowerShell and select 'Run as Administrator'" -ForegroundColor Yellow
    exit 1
}

Write-Host "[OK] Running as Administrator" -ForegroundColor Green

# Check Node.js
$nodePath = "C:\Program Files\nodejs\node.exe"
if (-NOT (Test-Path $nodePath)) {
    Write-Host "ERROR: Node.js not found at $nodePath" -ForegroundColor Red
    exit 1
}
Write-Host "[OK] Node.js found" -ForegroundColor Green

# Check agent directory
if (-NOT (Test-Path $AgentPath)) {
    Write-Host "ERROR: Agent directory not found: $AgentPath" -ForegroundColor Red
    exit 1
}
Write-Host "[OK] Agent directory found" -ForegroundColor Green

# Check if NSSM exists
$nssmPath = "C:\Windows\System32\nssm.exe"
if (-NOT (Test-Path $nssmPath)) {
    Write-Host ""
    Write-Host "NSSM not found. Downloading..." -ForegroundColor Yellow
    
    $nssmUrl = "https://nssm.cc/release/nssm-2.24.zip"
    $tempZip = "$env:TEMP\nssm.zip"
    $tempDir = "$env:TEMP\nssm"
    
    try {
        # Download
        Write-Host "Downloading from $nssmUrl..."
        Invoke-WebRequest -Uri $nssmUrl -OutFile $tempZip -UseBasicParsing
        
        # Extract
        Write-Host "Extracting..."
        Expand-Archive -Path $tempZip -DestinationPath $tempDir -Force
        
        # Copy to System32
        $nssmExe = Get-ChildItem -Path $tempDir -Recurse -Filter "nssm.exe" | Where-Object { $_.FullName -like "*win64*" } | Select-Object -First 1
        if ($nssmExe) {
            Copy-Item $nssmExe.FullName -Destination $nssmPath -Force
            Write-Host "[OK] NSSM installed" -ForegroundColor Green
        } else {
            throw "Could not find nssm.exe in download"
        }
        
        # Cleanup
        Remove-Item $tempZip -Force -ErrorAction SilentlyContinue
        Remove-Item $tempDir -Recurse -Force -ErrorAction SilentlyContinue
    }
    catch {
        Write-Host "ERROR: Failed to download NSSM: $_" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "[OK] NSSM already installed" -ForegroundColor Green
}

# Remove existing service if it exists
$existingService = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
if ($existingService) {
    Write-Host ""
    Write-Host "Removing existing service..." -ForegroundColor Yellow
    & $nssmPath stop $ServiceName
    & $nssmPath remove $ServiceName confirm
    Start-Sleep -Seconds 2
}

# Install service
Write-Host ""
Write-Host "Installing service..." -ForegroundColor Cyan

& $nssmPath install $ServiceName $nodePath
& $nssmPath set $ServiceName AppDirectory $AgentPath
& $nssmPath set $ServiceName AppParameters "index.js"
& $nssmPath set $ServiceName DisplayName "Jarvis Laptop Agent"
& $nssmPath set $ServiceName Description "Jarvis AI Assistant - Laptop Agent Service"
& $nssmPath set $ServiceName Start SERVICE_AUTO_START

# Environment variables
& $nssmPath set $ServiceName AppEnvironmentExtra "ORCH_WS=ws://localhost:8081/ws" "ORCH_HTTP=http://localhost:8080" "LOG_LEVEL=info"

# Logging
$logPath = Join-Path $AgentPath "service.log"
$errPath = Join-Path $AgentPath "service.err.log"
& $nssmPath set $ServiceName AppStdout $logPath
& $nssmPath set $ServiceName AppStderr $errPath
& $nssmPath set $ServiceName AppRotateFiles 1
& $nssmPath set $ServiceName AppRotateBytes 10485760

# Auto-restart on failure
& $nssmPath set $ServiceName AppExit Default Restart
& $nssmPath set $ServiceName AppRestartDelay 5000

Write-Host "[OK] Service installed" -ForegroundColor Green

# Start service
Write-Host ""
Write-Host "Starting service..." -ForegroundColor Cyan
& $nssmPath start $ServiceName
Start-Sleep -Seconds 3

# Check status
$service = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
if ($service -and $service.Status -eq 'Running') {
    Write-Host "[OK] Service started successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Service Name: $ServiceName" -ForegroundColor Cyan
    Write-Host "Status: Running" -ForegroundColor Green
    Write-Host "Startup: Automatic" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Management Commands:" -ForegroundColor Yellow
    Write-Host "  View status:   Get-Service $ServiceName"
    Write-Host "  Stop service:  nssm stop $ServiceName"
    Write-Host "  Start service: nssm start $ServiceName"
    Write-Host "  Restart:       nssm restart $ServiceName"
    Write-Host "  View logs:     Get-Content '$logPath' -Tail 20 -Wait"
    Write-Host ""
    Write-Host "Test health endpoint in 5 seconds:" -ForegroundColor Yellow
    Write-Host "  curl http://localhost:3005/health"
    Write-Host ""
} else {
    Write-Host "ERROR: Service failed to start" -ForegroundColor Red
    Write-Host "Check logs at: $errPath" -ForegroundColor Yellow
    exit 1
}

Write-Host "Installation completed successfully!" -ForegroundColor Green
