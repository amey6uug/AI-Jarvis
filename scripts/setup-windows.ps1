# Jarvis Next Gen Orchestrator - Windows Setup Script
# Run this in PowerShell as Administrator

param(
    [switch]$SkipCerts,
    [switch]$SkipInstall,
    [switch]$Start
)

$ErrorActionPreference = "Stop"

Write-Host "🤖 Jarvis Next Gen - Phase 1 Orchestrator Setup" -ForegroundColor Cyan
Write-Host "=" * 60 -ForegroundColor Cyan
Write-Host ""

# Check prerequisites
Write-Host "📋 Checking prerequisites..." -ForegroundColor Yellow

# Check Node.js
try {
    $nodeVersion = node --version
    Write-Host "  ✅ Node.js: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "  ❌ Node.js not found! Please install from https://nodejs.org/" -ForegroundColor Red
    exit 1
}

# Check OpenSSL (for Git Bash)
try {
    $gitBash = Get-Command bash -ErrorAction SilentlyContinue
    if ($gitBash) {
        Write-Host "  ✅ Git Bash found: $($gitBash.Path)" -ForegroundColor Green
    } else {
        Write-Host "  ⚠️  Git Bash not found (needed for cert generation)" -ForegroundColor Yellow
        Write-Host "     Install Git for Windows: https://git-scm.com/download/win" -ForegroundColor Yellow
    }
} catch {
    Write-Host "  ⚠️  Git Bash not in PATH" -ForegroundColor Yellow
}

Write-Host ""

# Step 1: Generate Certificates
if (-not $SkipCerts) {
    Write-Host "🔐 Step 1: Generating Certificates..." -ForegroundColor Yellow
    
    $certsDir = Join-Path $PSScriptRoot "orchestrator-v2\config\keys"
    if (Test-Path $certsDir\server.crt) {
        Write-Host "  ℹ️  Certificates already exist. Skipping..." -ForegroundColor Cyan
    } else {
        if ($gitBash) {
            Write-Host "  Running certs-gen.sh in Git Bash..." -ForegroundColor Cyan
            $toolsDir = Join-Path $PSScriptRoot "tools"
            Set-Location $toolsDir
            bash certs-gen.sh
            Set-Location $PSScriptRoot
            Write-Host "  ✅ Certificates generated!" -ForegroundColor Green
        } else {
            Write-Host "  ❌ Cannot generate certificates without Git Bash" -ForegroundColor Red
            Write-Host "     Please install Git for Windows and run again" -ForegroundColor Red
            exit 1
        }
    }
    Write-Host ""
}

# Step 2: Install Dependencies
if (-not $SkipInstall) {
    Write-Host "📦 Step 2: Installing Dependencies..." -ForegroundColor Yellow
    
    $orchestratorDir = Join-Path $PSScriptRoot "orchestrator-v2"
    Set-Location $orchestratorDir
    
    Write-Host "  Running npm install..." -ForegroundColor Cyan
    npm install
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  ✅ Dependencies installed!" -ForegroundColor Green
    } else {
        Write-Host "  ❌ npm install failed!" -ForegroundColor Red
        exit 1
    }
    
    Write-Host ""
}

# Step 3: Build TypeScript
Write-Host "🔨 Step 3: Building TypeScript..." -ForegroundColor Yellow

$orchestratorDir = Join-Path $PSScriptRoot "orchestrator-v2"
Set-Location $orchestratorDir

Write-Host "  Running npm run build..." -ForegroundColor Cyan
npm run build

if ($LASTEXITCODE -eq 0) {
    Write-Host "  ✅ Build successful!" -ForegroundColor Green
} else {
    Write-Host "  ❌ Build failed!" -ForegroundColor Red
    exit 1
}

Write-Host ""

# Step 4: Configure
Write-Host "⚙️  Step 4: Configuring..." -ForegroundColor Yellow

$configExample = Join-Path $orchestratorDir "config\server.config.example.json"
$config = Join-Path $orchestratorDir "config\server.config.json"

if (-not (Test-Path $config)) {
    Write-Host "  Creating server.config.json..." -ForegroundColor Cyan
    Copy-Item $configExample $config
    Write-Host "  ✅ Configuration created!" -ForegroundColor Green
    Write-Host "  ⚠️  IMPORTANT: Update encryption keys in config\server.config.json for production!" -ForegroundColor Yellow
} else {
    Write-Host "  ℹ️  Configuration already exists" -ForegroundColor Cyan
}

Write-Host ""

# Step 5: Firewall Rule
Write-Host "🔥 Step 5: Configuring Firewall..." -ForegroundColor Yellow

try {
    $existingRule = Get-NetFirewallRule -DisplayName "Jarvis Orchestrator" -ErrorAction SilentlyContinue
    
    if ($existingRule) {
        Write-Host "  ℹ️  Firewall rule already exists" -ForegroundColor Cyan
    } else {
        Write-Host "  Creating firewall rule for port 8443..." -ForegroundColor Cyan
        New-NetFirewallRule -DisplayName "Jarvis Orchestrator" -Direction Inbound -LocalPort 8443 -Protocol TCP -Action Allow | Out-Null
        Write-Host "  ✅ Firewall rule created!" -ForegroundColor Green
    }
} catch {
    Write-Host "  ⚠️  Could not configure firewall (requires admin)" -ForegroundColor Yellow
    Write-Host "     Run this script as Administrator or manually allow port 8443" -ForegroundColor Yellow
}

Write-Host ""

# Setup Complete
Write-Host "=" * 60 -ForegroundColor Green
Write-Host "✨ Setup Complete!" -ForegroundColor Green
Write-Host "=" * 60 -ForegroundColor Green
Write-Host ""

# Display next steps
Write-Host "📋 Next Steps:" -ForegroundColor Cyan
Write-Host ""
Write-Host "1. Start Orchestrator:" -ForegroundColor White
Write-Host "   cd orchestrator-v2" -ForegroundColor Gray
Write-Host "   npm start" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Test with Simulator (in new PowerShell window):" -ForegroundColor White
Write-Host "   cd tools" -ForegroundColor Gray
Write-Host "   node pairing-sim.js https://localhost:8443" -ForegroundColor Gray
Write-Host ""
Write-Host "3. Verify Audit Chain:" -ForegroundColor White
Write-Host "   cd tools" -ForegroundColor Gray
Write-Host "   node audit-verify.js ..\orchestrator-v2\logs\audit.log" -ForegroundColor Gray
Write-Host ""
Write-Host "4. View Status:" -ForegroundColor White
Write-Host "   curl.exe -k https://localhost:8443" -ForegroundColor Gray
Write-Host ""

# Auto-start if requested
if ($Start) {
    Write-Host "🚀 Starting orchestrator..." -ForegroundColor Yellow
    Write-Host ""
    Set-Location $orchestratorDir
    npm start
}

Write-Host "📚 Documentation:" -ForegroundColor Cyan
Write-Host "   orchestrator-v2\README.md - Complete guide" -ForegroundColor Gray
Write-Host "   PHASE1-COMPLETE.md - Delivery summary" -ForegroundColor Gray
Write-Host ""
Write-Host "✅ Ready for use! 🤖" -ForegroundColor Green
