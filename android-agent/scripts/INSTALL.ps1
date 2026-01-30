#!/usr/bin/env pwsh
# Master Build & Install Script for Jarvis Android Agent
# Usage: .\INSTALL.ps1 [-SkipBuild] [-SkipInstall] [-Launch] [-Test]

param(
    [switch]$SkipBuild,
    [switch]$SkipInstall,
    [switch]$Launch,
    [switch]$Test
)

$ErrorActionPreference = 'Stop'

Write-Host ""
Write-Host "╔═══════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║   JARVIS ANDROID AGENT - ONE-CLICK BUILD & INSTALL   ║" -ForegroundColor Cyan
Write-Host "╚═══════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# Check if we're in the right directory
if (-not (Test-Path ".\app\build.gradle")) {
    Write-Host "❌ Error: Must run from android-agent directory" -ForegroundColor Red
    Write-Host "Current directory: $PWD" -ForegroundColor Yellow
    exit 1
}

# Step 1: Check Prerequisites
Write-Host "═══ Step 1: Checking Prerequisites ═══" -ForegroundColor Cyan
Write-Host ""

# Check Java
Write-Host "Checking Java..." -ForegroundColor Yellow
try {
    $javaVersion = & java -version 2>&1 | Select-Object -First 1
    Write-Host "✅ Java installed: $javaVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Java not found!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Install Java 17:" -ForegroundColor Yellow
    Write-Host "  choco install openjdk17" -ForegroundColor Gray
    Write-Host "  or download from: https://adoptium.net/" -ForegroundColor Gray
    exit 1
}

# Check ADB (if not skipping install)
if (-not $SkipInstall) {
    Write-Host "Checking ADB..." -ForegroundColor Yellow
    try {
        $adbVersion = & adb version 2>&1 | Select-Object -First 1
        Write-Host "✅ ADB installed: $adbVersion" -ForegroundColor Green
    } catch {
        Write-Host "⚠️  ADB not found (required for installation)" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "Install ADB:" -ForegroundColor Yellow
        Write-Host "  choco install adb" -ForegroundColor Gray
        Write-Host "  or install Android Studio" -ForegroundColor Gray
        Write-Host ""
        $response = Read-Host "Continue anyway? (APK will be built but not installed) [y/N]"
        if ($response -ne 'y') {
            exit 1
        }
        $SkipInstall = $true
    }
}

Write-Host ""

# Step 2: Build APK
if (-not $SkipBuild) {
    Write-Host "═══ Step 2: Building APK ═══" -ForegroundColor Cyan
    Write-Host ""
    
    & .\build-apk.ps1
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host ""
        Write-Host "❌ Build failed!" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "═══ Step 2: Build Skipped ═══" -ForegroundColor Gray
    Write-Host ""
}

# Step 3: Install APK
if (-not $SkipInstall) {
    Write-Host ""
    Write-Host "═══ Step 3: Installing APK ═══" -ForegroundColor Cyan
    Write-Host ""
    
    $installArgs = @()
    if ($Launch) { $installArgs += "-Launch" }
    if ($Test) { $installArgs += "-Test" }
    
    & .\adb-install.ps1 @installArgs
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host ""
        Write-Host "❌ Installation failed!" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host ""
    Write-Host "═══ Step 3: Installation Skipped ═══" -ForegroundColor Gray
    Write-Host ""
    
    $apkPath = ".\app\build\outputs\apk\debug\app-debug.apk"
    if (Test-Path $apkPath) {
        Write-Host "📦 APK ready at: $apkPath" -ForegroundColor Green
        Write-Host ""
        Write-Host "To install manually:" -ForegroundColor Yellow
        Write-Host "  adb install -r `"$apkPath`"" -ForegroundColor Gray
    }
}

# Final Summary
Write-Host ""
Write-Host "╔═══════════════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║              INSTALLATION COMPLETE! 🎉                ║" -ForegroundColor Green
Write-Host "╚═══════════════════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""

if (-not $SkipInstall) {
    Write-Host "✅ APK built and installed successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor Yellow
    Write-Host "  1. Open Jarvis Agent on your device" -ForegroundColor Gray
    Write-Host "  2. Click 'Pair Device' button" -ForegroundColor Gray
    Write-Host "  3. Scan QR code from dashboard" -ForegroundColor Gray
    Write-Host "  4. Test commands: open_url, notification, clipboard" -ForegroundColor Gray
    Write-Host ""
    Write-Host "View logs:" -ForegroundColor Yellow
    Write-Host "  adb logcat -s JarvisAgent:* MainService:* WebSocketClient:*" -ForegroundColor Gray
} else {
    Write-Host "✅ APK built successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "To install:" -ForegroundColor Yellow
    Write-Host "  .\adb-install.ps1 -Launch" -ForegroundColor Gray
}

Write-Host ""
Write-Host "Documentation:" -ForegroundColor Yellow
Write-Host "  • Quick Start: QUICKSTART.md" -ForegroundColor Gray
Write-Host "  • Full Guide:  BUILD-GUIDE.md" -ForegroundColor Gray
Write-Host "  • Ready Check: READY-TO-BUILD.md" -ForegroundColor Gray
Write-Host ""
