#!/usr/bin/env pwsh
# PowerShell ADB Install & Test Script for Jarvis Android Agent
# Usage: .\adb-install.ps1 [-Launch] [-Test]

param(
    [switch]$Launch,
    [switch]$Test
)

$ErrorActionPreference = 'Stop'

Write-Host "=== Jarvis Android Agent - ADB Install ===" -ForegroundColor Cyan
Write-Host ""

# Check for adb
Write-Host "🔍 Checking for ADB..." -ForegroundColor Yellow
try {
    $adbVersion = & adb version 2>&1 | Select-Object -First 1
    Write-Host "✅ ADB found: $adbVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Error: ADB not found in PATH" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please install Android SDK Platform Tools:" -ForegroundColor Yellow
    Write-Host "  • Download: https://developer.android.com/studio/releases/platform-tools" -ForegroundColor Gray
    Write-Host "  • Or install Android Studio which includes ADB" -ForegroundColor Gray
    exit 1
}

# Check for connected devices
Write-Host ""
Write-Host "🔍 Checking for connected devices..." -ForegroundColor Yellow
$devices = & adb devices | Select-Object -Skip 1 | Where-Object { $_ -match '\s+device$' }

if ($devices.Count -eq 0) {
    Write-Host "❌ No devices found!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please connect a device and enable USB debugging:" -ForegroundColor Yellow
    Write-Host "  1. Enable Developer Options: Settings → About Phone → Tap 'Build Number' 7 times" -ForegroundColor Gray
    Write-Host "  2. Enable USB Debugging: Settings → Developer Options → USB Debugging" -ForegroundColor Gray
    Write-Host "  3. Connect device via USB and accept the debugging prompt" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Or start an emulator:" -ForegroundColor Yellow
    Write-Host "  • Android Studio: AVD Manager → Run emulator" -ForegroundColor Gray
    exit 1
}

$deviceId = ($devices[0] -split '\s+')[0]
Write-Host "✅ Device found: $deviceId" -ForegroundColor Green

# Find APK
Write-Host ""
Write-Host "📦 Looking for APK..." -ForegroundColor Yellow
$apkPath = ".\app\build\outputs\apk\debug\app-debug.apk"

if (-not (Test-Path $apkPath)) {
    Write-Host "❌ APK not found at: $apkPath" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please build the APK first:" -ForegroundColor Yellow
    Write-Host "  .\build-apk.ps1" -ForegroundColor Gray
    exit 1
}

$apkSize = (Get-Item $apkPath).Length / 1MB
Write-Host "✅ APK found: $apkPath ($([math]::Round($apkSize, 2)) MB)" -ForegroundColor Green

# Install APK
Write-Host ""
Write-Host "📲 Installing APK to device..." -ForegroundColor Cyan
try {
    & adb install -r $apkPath
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Installation successful!" -ForegroundColor Green
    } else {
        Write-Host "❌ Installation failed!" -ForegroundColor Red
        exit $LASTEXITCODE
    }
} catch {
    Write-Host "❌ Installation error: $_" -ForegroundColor Red
    exit 1
}

# Grant permissions
Write-Host ""
Write-Host "🔐 Granting runtime permissions..." -ForegroundColor Yellow

$permissions = @(
    "android.permission.CAMERA",
    "android.permission.RECORD_AUDIO",
    "android.permission.ACCESS_FINE_LOCATION",
    "android.permission.ACCESS_COARSE_LOCATION",
    "android.permission.POST_NOTIFICATIONS"
)

foreach ($perm in $permissions) {
    & adb shell pm grant com.jarvisagent $perm 2>$null
}

Write-Host "✅ Permissions granted" -ForegroundColor Green

# Launch app if requested
if ($Launch) {
    Write-Host ""
    Write-Host "🚀 Launching app..." -ForegroundColor Cyan
    & adb shell monkey -p com.jarvisagent -c android.intent.category.LAUNCHER 1
    Write-Host "✅ App launched!" -ForegroundColor Green
}

# Run smoke test if requested
if ($Test) {
    Write-Host ""
    Write-Host "🧪 Running smoke test..." -ForegroundColor Cyan
    Write-Host ""
    
    # Check if app is installed
    $packageInfo = & adb shell pm list packages | Select-String "com.jarvisagent"
    if ($packageInfo) {
        Write-Host "✅ Package installed: com.jarvisagent" -ForegroundColor Green
    } else {
        Write-Host "❌ Package not found!" -ForegroundColor Red
    }
    
    # Check permissions
    Write-Host ""
    Write-Host "Checking permissions:" -ForegroundColor Yellow
    & adb shell dumpsys package com.jarvisagent | Select-String "granted=true" | ForEach-Object {
        Write-Host "  ✅ $_" -ForegroundColor Gray
    }
    
    # Get app info
    Write-Host ""
    Write-Host "App info:" -ForegroundColor Yellow
    $versionInfo = & adb shell dumpsys package com.jarvisagent | Select-String "versionName"
    Write-Host "  $versionInfo" -ForegroundColor Gray
}

Write-Host ""
Write-Host "=== Installation Complete ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. Open the app on your device" -ForegroundColor Gray
Write-Host "  2. Click 'Pair Device' button" -ForegroundColor Gray
Write-Host "  3. Scan QR code from dashboard (when orchestrator is running)" -ForegroundColor Gray
Write-Host "  4. Test commands: open_url, notification, clipboard" -ForegroundColor Gray
Write-Host ""
Write-Host "To view logs:" -ForegroundColor Yellow
Write-Host "  adb logcat -s JarvisAgent:* MainService:* WebSocketClient:*" -ForegroundColor Gray
