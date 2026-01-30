# Jarvis Agent - Simple Service Installer
# This script installs the Jarvis Laptop Agent as a Windows Service using NSSM

param(
    [string]$AgentPath = "C:\Users\core3\OneDrive\Attachments\jarvis the next gen ai\agent",
    [string]$ServiceName = "JarvisAgent"
)

$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Jarvis Agent Service Installer" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if running as Administrator
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-NOT $isAdmin) {
    Write-Host "ERROR: This script must be run as Administrator" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please right-click PowerShell and select 'Run as Administrator'" -ForegroundColor Yellow
    Write-Host "Then run this script again." -ForegroundColor Yellow
    Write-Host ""
    Read-Host "Press Enter to exit"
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
    Write-Host "ERROR: Agent directory not found at $AgentPath" -ForegroundColor Red
    exit 1
}
if (-NOT (Test-Path "$AgentPath\index.js")) {
    Write-Host "ERROR: index.js not found in $AgentPath" -ForegroundColor Red
    exit 1
}
Write-Host "[OK] Agent directory found" -ForegroundColor Green

# Check for existing service
Write-Host ""
Write-Host "Checking for existing service..." -ForegroundColor Cyan
$existingService = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
if ($existingService) {
    Write-Host "Found existing service: $ServiceName" -ForegroundColor Yellow
    Write-Host "Stopping and removing..." -ForegroundColor Yellow
    
    if ($existingService.Status -eq 'Running') {
        Stop-Service -Name $ServiceName -Force
        Start-Sleep -Seconds 2
    }
    
    # Try to use NSSM to remove, if available
    $nssmPath = "C:\Windows\System32\nssm.exe"
    if (Test-Path $nssmPath) {
        & $nssmPath remove $ServiceName confirm | Out-Null
    } else {
        # Use sc.exe as fallback
        sc.exe delete $ServiceName | Out-Null
    }
    
    Start-Sleep -Seconds 2
    Write-Host "[OK] Existing service removed" -ForegroundColor Green
}

# Download and install NSSM
Write-Host ""
Write-Host "Installing NSSM (Non-Sucking Service Manager)..." -ForegroundColor Cyan
$nssmPath = "C:\Windows\System32\nssm.exe"

if (Test-Path $nssmPath) {
    Write-Host "[OK] NSSM already installed" -ForegroundColor Green
} else {
    Write-Host "Downloading NSSM..." -ForegroundColor Yellow
    $nssmUrl = "https://nssm.cc/release/nssm-2.24.zip"
    $nssmZip = "$env:TEMP\nssm.zip"
    $nssmExtract = "$env:TEMP\nssm"
    
    try {
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
        Invoke-WebRequest -Uri $nssmUrl -OutFile $nssmZip -UseBasicParsing
        
        Expand-Archive -Path $nssmZip -DestinationPath $nssmExtract -Force
        
        $nssmExe = Get-ChildItem -Path $nssmExtract -Filter "nssm.exe" -Recurse | Where-Object { $_.Directory.Name -eq "win64" } | Select-Object -First 1
        
        if ($nssmExe) {
            Copy-Item -Path $nssmExe.FullName -Destination $nssmPath -Force
            Write-Host "[OK] NSSM installed" -ForegroundColor Green
        } else {
            throw "Could not find nssm.exe in downloaded archive"
        }
        
        # Cleanup
        Remove-Item $nssmZip -Force -ErrorAction SilentlyContinue
        Remove-Item $nssmExtract -Recurse -Force -ErrorAction SilentlyContinue
    } catch {
        Write-Host "ERROR: Failed to download/install NSSM: $_" -ForegroundColor Red
        exit 1
    }
}

# Install the service
Write-Host ""
Write-Host "Installing $ServiceName service..." -ForegroundColor Cyan

# Set environment variables for the service
$env_ORCH_WS = "ws://localhost:8081/ws"
$env_ORCH_HTTP = "http://localhost:8080"

# Install service
& $nssmPath install $ServiceName "$nodePath" "index.js" | Out-Null
& $nssmPath set $ServiceName AppDirectory "$AgentPath" | Out-Null
& $nssmPath set $ServiceName DisplayName "Jarvis Laptop Agent" | Out-Null
& $nssmPath set $ServiceName Description "Jarvis Next-Gen AI Agent for Windows" | Out-Null
& $nssmPath set $ServiceName Start SERVICE_AUTO_START | Out-Null

# Set environment variables
& $nssmPath set $ServiceName AppEnvironmentExtra "ORCH_WS=$env_ORCH_WS" "ORCH_HTTP=$env_ORCH_HTTP" | Out-Null

# Configure logging
$logPath = "$AgentPath\jarvis.log"
$errPath = "$AgentPath\jarvis.err.log"
& $nssmPath set $ServiceName AppStdout "$logPath" | Out-Null
& $nssmPath set $ServiceName AppStderr "$errPath" | Out-Null
& $nssmPath set $ServiceName AppStdoutCreationDisposition 4 | Out-Null
& $nssmPath set $ServiceName AppStderrCreationDisposition 4 | Out-Null

# Configure restart on failure
& $nssmPath set $ServiceName AppExit Default Restart | Out-Null
& $nssmPath set $ServiceName AppRestartDelay 5000 | Out-Null

Write-Host "[OK] Service installed" -ForegroundColor Green

# Start the service
Write-Host ""
Write-Host "Starting service..." -ForegroundColor Cyan
Start-Sleep -Seconds 1
Start-Service -Name $ServiceName

Start-Sleep -Seconds 3
$service = Get-Service -Name $ServiceName
if ($service.Status -eq 'Running') {
    Write-Host "[OK] Service is running!" -ForegroundColor Green
} else {
    Write-Host "WARNING: Service status is $($service.Status)" -ForegroundColor Yellow
}

# Create uninstall script
$uninstallScript = @"
# Uninstall Jarvis Agent Service
Write-Host "Stopping and removing $ServiceName service..." -ForegroundColor Cyan
Stop-Service -Name $ServiceName -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2
& nssm remove $ServiceName confirm
Write-Host "Service removed successfully" -ForegroundColor Green
"@

$uninstallPath = "$AgentPath\uninstall-service.ps1"
$uninstallScript | Out-File -FilePath $uninstallPath -Encoding UTF8 -Force
Write-Host ""
Write-Host "[OK] Uninstall script created: $uninstallPath" -ForegroundColor Green

# Display summary
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Installation Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Service Name: $ServiceName" -ForegroundColor White
Write-Host "Status: $($service.Status)" -ForegroundColor White
Write-Host "Agent Path: $AgentPath" -ForegroundColor White
Write-Host ""
Write-Host "Useful Commands:" -ForegroundColor Cyan
Write-Host "  Check status:   Get-Service $ServiceName" -ForegroundColor White
Write-Host "  Stop service:   Stop-Service $ServiceName" -ForegroundColor White
Write-Host "  Start service:  Start-Service $ServiceName" -ForegroundColor White
Write-Host "  Restart:        Restart-Service $ServiceName" -ForegroundColor White
Write-Host "  View logs:      Get-Content '$AgentPath\jarvis.log' -Tail 20" -ForegroundColor White
Write-Host "  Live logs:      Get-Content '$AgentPath\jarvis.log' -Tail 10 -Wait" -ForegroundColor White
Write-Host "  Health check:   Invoke-WebRequest http://localhost:3005/health" -ForegroundColor White
Write-Host ""
Write-Host "To uninstall, run: $uninstallPath" -ForegroundColor Yellow
Write-Host ""
Read-Host "Press Enter to exit"
