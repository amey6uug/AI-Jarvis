#Requires -RunAsAdministrator
<#
.SYNOPSIS
    Installs NSSM and registers Jarvis Laptop Agent as a Windows Service
.DESCRIPTION
    Downloads NSSM, configures JarvisAgent Windows service to run Node.js agent,
    sets up logging, environment variables, and auto-start behavior.
.NOTES
    Version: 1.0.0
    Requires: Administrator privileges, Node.js installed
    Author: Jarvis Next Gen Team
#>

[CmdletBinding()]
param(
    [string]$AgentPath = "C:\jarvis-laptop-agent",
    [string]$NodePath = "C:\Program Files\nodejs\node.exe",
    [string]$ServiceName = "JarvisAgent",
    [string]$OrchestratorWS = "wss://localhost:8081/ws"
)

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"

# Color output functions
function Write-Success { param($msg) Write-Host "✓ $msg" -ForegroundColor Green }
function Write-Info { param($msg) Write-Host "→ $msg" -ForegroundColor Cyan }
function Write-Warn { param($msg) Write-Host "⚠ $msg" -ForegroundColor Yellow }
function Write-Fail { param($msg) Write-Host "✗ $msg" -ForegroundColor Red }

Write-Host @"
╔════════════════════════════════════════════════════════════════════════════╗
║                   Jarvis Agent - Windows Service Installer                 ║
║                            NSSM + Service Setup                            ║
╚════════════════════════════════════════════════════════════════════════════╝
"@ -ForegroundColor Cyan

# ============================================================================
#  STEP 1: SAFETY CHECKS
# ============================================================================
Write-Info "Performing safety checks..."

# Check if running as Administrator
if (-NOT ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Fail "This script must be run as Administrator"
    Write-Host "`nPlease right-click PowerShell and select 'Run as Administrator'"
    exit 1
}
Write-Success "Running as Administrator"

# Verify Node.js is installed
if (-NOT (Test-Path $NodePath)) {
    Write-Fail "Node.js not found at: $NodePath"
    Write-Host "`nPlease install Node.js from: https://nodejs.org/"
    Write-Host "Expected location: $NodePath"
    exit 1
}

$nodeVersion = & $NodePath --version 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Fail "Node.js executable is not working properly"
    exit 1
}
Write-Success "Node.js found: $nodeVersion"

# Check if agent directory exists
if (-NOT (Test-Path $AgentPath)) {
    Write-Warn "Agent directory not found: $AgentPath"
    Write-Info "Creating agent directory..."
    New-Item -ItemType Directory -Path $AgentPath -Force | Out-Null
    Write-Success "Created: $AgentPath"
} else {
    Write-Success "Agent directory exists: $AgentPath"
}

# Check if index.js exists
$agentScript = Join-Path $AgentPath "index.js"
if (-NOT (Test-Path $agentScript)) {
    Write-Warn "Agent script not found: $agentScript"
    Write-Info "You'll need to deploy your agent code to: $AgentPath"
}

# ============================================================================
#  STEP 2: DOWNLOAD AND INSTALL NSSM
# ============================================================================
Write-Host "`n" -NoNewline
Write-Info "Installing NSSM (Non-Sucking Service Manager)..."

$nssmPath = "C:\Windows\System32\nssm.exe"

# Check if NSSM already exists
if (Test-Path $nssmPath) {
    $nssmVersion = & $nssmPath version 2>$null
    Write-Success "NSSM already installed: $nssmVersion"
} else {
    Write-Info "Downloading NSSM from official source..."
    
    $nssmVersion = "2.24"
    $nssmUrl = "https://nssm.cc/release/nssm-$nssmVersion.zip"
    $tempDir = Join-Path $env:TEMP "nssm-install-$(Get-Random)"
    $zipPath = Join-Path $tempDir "nssm.zip"
    
    try {
        # Create temp directory
        New-Item -ItemType Directory -Path $tempDir -Force | Out-Null
        
        # Download NSSM
        Write-Info "Downloading from: $nssmUrl"
        Invoke-WebRequest -Uri $nssmUrl -OutFile $zipPath -UseBasicParsing
        Write-Success "Downloaded NSSM $nssmVersion"
        
        # Extract ZIP
        Write-Info "Extracting archive..."
        Expand-Archive -Path $zipPath -DestinationPath $tempDir -Force
        
        # Find nssm.exe for win64
        $nssmExe = Get-ChildItem -Path $tempDir -Filter "nssm.exe" -Recurse | 
            Where-Object { $_.FullName -match "win64" } | 
            Select-Object -First 1
        
        if (-NOT $nssmExe) {
            throw "Could not find nssm.exe (win64) in downloaded archive"
        }
        
        # Copy to System32
        Write-Info "Installing to: $nssmPath"
        Copy-Item -Path $nssmExe.FullName -Destination $nssmPath -Force
        
        # Verify installation
        $installedVersion = & $nssmPath version 2>$null
        if ($LASTEXITCODE -ne 0) {
            throw "NSSM installation verification failed"
        }
        
        Write-Success "NSSM installed successfully: $installedVersion"
        
    } catch {
        Write-Fail "Failed to install NSSM: $_"
        exit 1
    } finally {
        # Cleanup temp directory
        if (Test-Path $tempDir) {
            Remove-Item -Path $tempDir -Recurse -Force -ErrorAction SilentlyContinue
        }
    }
}

# ============================================================================
#  STEP 3: CONFIGURE DIRECTORY PERMISSIONS
# ============================================================================
Write-Host "`n" -NoNewline
Write-Info "Configuring directory permissions..."

# Create certs directory if it doesn't exist
$certsPath = Join-Path $AgentPath "certs"
if (-NOT (Test-Path $certsPath)) {
    New-Item -ItemType Directory -Path $certsPath -Force | Out-Null
    Write-Success "Created certs directory"
}

# Set ACL for certs directory (Administrators + SYSTEM + Current User)
try {
    $acl = Get-Acl $certsPath
    $acl.SetAccessRuleProtection($true, $false) # Disable inheritance
    
    # Add Administrators (Full Control)
    $adminRule = New-Object System.Security.AccessControl.FileSystemAccessRule(
        "BUILTIN\Administrators", "FullControl", 
        "ContainerInherit,ObjectInherit", "None", "Allow"
    )
    $acl.AddAccessRule($adminRule)
    
    # Add SYSTEM (Full Control)
    $systemRule = New-Object System.Security.AccessControl.FileSystemAccessRule(
        "NT AUTHORITY\SYSTEM", "FullControl",
        "ContainerInherit,ObjectInherit", "None", "Allow"
    )
    $acl.AddAccessRule($systemRule)
    
    # Add Current User (Full Control)
    $userRule = New-Object System.Security.AccessControl.FileSystemAccessRule(
        [System.Security.Principal.WindowsIdentity]::GetCurrent().Name,
        "FullControl", "ContainerInherit,ObjectInherit", "None", "Allow"
    )
    $acl.AddAccessRule($userRule)
    
    Set-Acl -Path $certsPath -AclObject $acl
    Write-Success "Configured secure permissions for certs directory"
} catch {
    Write-Warn "Could not set strict permissions on certs directory: $_"
    Write-Info "Continuing with default permissions..."
}

# ============================================================================
#  STEP 4: REMOVE EXISTING SERVICE (IF EXISTS)
# ============================================================================
Write-Host "`n" -NoNewline
Write-Info "Checking for existing service..."

$existingService = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
if ($existingService) {
    Write-Warn "Service '$ServiceName' already exists"
    
    if ($existingService.Status -eq "Running") {
        Write-Info "Stopping service..."
        & $nssmPath stop $ServiceName
        Start-Sleep -Seconds 2
    }
    
    Write-Info "Removing existing service..."
    & $nssmPath remove $ServiceName confirm
    Start-Sleep -Seconds 1
    Write-Success "Removed existing service"
}

# ============================================================================
#  STEP 5: INSTALL SERVICE WITH NSSM
# ============================================================================
Write-Host "`n" -NoNewline
Write-Info "Installing JarvisAgent Windows Service..."

# Install service
$installResult = & $nssmPath install $ServiceName $NodePath $agentScript 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Fail "Failed to install service: $installResult"
    exit 1
}
Write-Success "Service installed"

# Configure service parameters
Write-Info "Configuring service parameters..."

# Set application directory
& $nssmPath set $ServiceName AppDirectory $AgentPath
Write-Success "AppDirectory: $AgentPath"

# Set stdout log
$stdoutLog = Join-Path $AgentPath "jarvis.log"
& $nssmPath set $ServiceName AppStdout $stdoutLog
Write-Success "Stdout log: $stdoutLog"

# Set stderr log
$stderrLog = Join-Path $AgentPath "jarvis.err.log"
& $nssmPath set $ServiceName AppStderr $stderrLog
Write-Success "Stderr log: $stderrLog"

# Set log rotation (10MB max, rotate on size)
& $nssmPath set $ServiceName AppStdoutCreationDisposition 4  # Append
& $nssmPath set $ServiceName AppStderrCreationDisposition 4  # Append
& $nssmPath set $ServiceName AppRotateFiles 1
& $nssmPath set $ServiceName AppRotateBytes 10485760  # 10MB

# Set environment variable
& $nssmPath set $ServiceName AppEnvironmentExtra "ORCH_WS=$OrchestratorWS"
Write-Success "Environment: ORCH_WS=$OrchestratorWS"

# Set display name and description
& $nssmPath set $ServiceName DisplayName "Jarvis Laptop Agent"
& $nssmPath set $ServiceName Description "Jarvis Next Gen - Local laptop agent for remote command execution and monitoring"

# Set startup type to Automatic
& $nssmPath set $ServiceName Start SERVICE_AUTO_START
Write-Success "Startup type: Automatic"

# Set service to restart on failure
& $nssmPath set $ServiceName AppExit Default Restart
& $nssmm set $ServiceName AppRestartDelay 5000  # 5 seconds

# ============================================================================
#  STEP 6: START SERVICE
# ============================================================================
Write-Host "`n" -NoNewline
Write-Info "Starting service..."

$startResult = & $nssmPath start $ServiceName 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Warn "Service may have failed to start: $startResult"
    Write-Info "Check logs at: $stderrLog"
} else {
    Start-Sleep -Seconds 2
    $service = Get-Service -Name $ServiceName
    if ($service.Status -eq "Running") {
        Write-Success "Service started successfully"
    } else {
        Write-Warn "Service status: $($service.Status)"
    }
}

# ============================================================================
#  STEP 7: DISPLAY SUCCESS MESSAGE
# ============================================================================
Write-Host @"

╔════════════════════════════════════════════════════════════════════════════╗
║                         INSTALLATION COMPLETE!                             ║
╚════════════════════════════════════════════════════════════════════════════╝

Service Name:     $ServiceName
Display Name:     Jarvis Laptop Agent
Status:           $(Get-Service -Name $ServiceName | Select-Object -ExpandProperty Status)
Startup Type:     Automatic
Agent Path:       $AgentPath
Node.js Path:     $NodePath

Logs:
  • Stdout:  $stdoutLog
  • Stderr:  $stderrLog

Environment:
  • ORCH_WS: $OrchestratorWS

═══════════════════════════════════════════════════════════════════════════

NEXT STEPS:

1. Deploy your agent code to: $AgentPath
   - Copy index.js and node_modules to the agent directory
   - Ensure package.json and dependencies are present

2. Deploy certificates to: $certsPath
   - ca.crt (Certificate Authority)
   - client.crt (Client certificate)
   - client.key (Client private key)

3. Manage the service:
   • View status:   sc query $ServiceName
   • Start service: nssm start $ServiceName
   • Stop service:  nssm stop $ServiceName
   • Restart:       nssm restart $ServiceName
   • View logs:     Get-Content '$stdoutLog' -Tail 50 -Wait

4. Monitor logs in real-time:
   Get-Content '$stdoutLog' -Tail 50 -Wait

5. Check service health:
   Get-Service $ServiceName | Format-List *

═══════════════════════════════════════════════════════════════════════════

TO UNINSTALL:

1. Stop the service:
   nssm stop $ServiceName

2. Remove the service:
   nssm remove $ServiceName confirm

3. (Optional) Delete agent directory:
   Remove-Item -Path '$AgentPath' -Recurse -Force

4. (Optional) Remove NSSM:
   Remove-Item '$nssmPath'

═══════════════════════════════════════════════════════════════════════════

"@ -ForegroundColor Green

Write-Host "Installation completed successfully!" -ForegroundColor Cyan
Write-Host ""

# ============================================================================
#  OPTIONAL: CREATE UNINSTALL SCRIPT
# ============================================================================
$uninstallScript = Join-Path $AgentPath "uninstall-service.ps1"
$uninstallContent = @"
#Requires -RunAsAdministrator
# Jarvis Agent - Service Uninstaller

`$ServiceName = "$ServiceName"
`$nssmPath = "$nssmPath"
`$AgentPath = "$AgentPath"

Write-Host "Uninstalling Jarvis Agent Windows Service..." -ForegroundColor Yellow

# Stop service
Write-Host "→ Stopping service..."
& `$nssmPath stop `$ServiceName 2>`$null
Start-Sleep -Seconds 2

# Remove service
Write-Host "→ Removing service..."
& `$nssmPath remove `$ServiceName confirm

if (`$LASTEXITCODE -eq 0) {
    Write-Host "✓ Service removed successfully" -ForegroundColor Green
} else {
    Write-Host "✗ Failed to remove service" -ForegroundColor Red
    exit 1
}

# Optional: Remove agent directory
`$response = Read-Host "`nDelete agent directory? ($AgentPath) [y/N]"
if (`$response -eq 'y' -or `$response -eq 'Y') {
    Write-Host "→ Deleting agent directory..."
    Remove-Item -Path `$AgentPath -Recurse -Force -ErrorAction SilentlyContinue
    Write-Host "✓ Agent directory deleted" -ForegroundColor Green
}

Write-Host "`nUninstall complete!" -ForegroundColor Green
"@

Set-Content -Path $uninstallScript -Value $uninstallContent -Encoding UTF8
Write-Info "Created uninstall script: $uninstallScript"

exit 0
