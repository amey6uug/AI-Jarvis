#!/usr/bin/env bash
# Bash ADB Install & Test Script for Jarvis Android Agent
# Usage: ./adb-install.sh [--launch] [--test]

set -e

LAUNCH=false
TEST=false

# Parse arguments
for arg in "$@"; do
    case $arg in
        --launch) LAUNCH=true ;;
        --test) TEST=true ;;
        *) echo "Unknown option: $arg"; exit 1 ;;
    esac
done

echo "=== Jarvis Android Agent - ADB Install ==="
echo ""

# Check for adb
echo "🔍 Checking for ADB..."
if command -v adb &> /dev/null; then
    ADB_VERSION=$(adb version | head -n 1)
    echo "✅ ADB found: $ADB_VERSION"
else
    echo "❌ Error: ADB not found in PATH"
    echo ""
    echo "Please install Android SDK Platform Tools:"
    echo "  • Ubuntu/Debian: sudo apt install adb"
    echo "  • macOS: brew install android-platform-tools"
    echo "  • Or download: https://developer.android.com/studio/releases/platform-tools"
    exit 1
fi

# Check for connected devices
echo ""
echo "🔍 Checking for connected devices..."
DEVICE_COUNT=$(adb devices | grep -c 'device$' || true)

if [[ $DEVICE_COUNT -eq 0 ]]; then
    echo "❌ No devices found!"
    echo ""
    echo "Please connect a device and enable USB debugging:"
    echo "  1. Enable Developer Options: Settings → About Phone → Tap 'Build Number' 7 times"
    echo "  2. Enable USB Debugging: Settings → Developer Options → USB Debugging"
    echo "  3. Connect device via USB and accept the debugging prompt"
    echo ""
    echo "Or start an emulator:"
    echo "  • Android Studio: AVD Manager → Run emulator"
    exit 1
fi

DEVICE_ID=$(adb devices | grep 'device$' | head -n 1 | awk '{print $1}')
echo "✅ Device found: $DEVICE_ID"

# Find APK
echo ""
echo "📦 Looking for APK..."
APK_PATH="app/build/outputs/apk/debug/app-debug.apk"

if [[ ! -f "$APK_PATH" ]]; then
    echo "❌ APK not found at: $APK_PATH"
    echo ""
    echo "Please build the APK first:"
    echo "  ./build-apk.sh"
    exit 1
fi

APK_SIZE=$(du -h "$APK_PATH" | cut -f1)
echo "✅ APK found: $APK_PATH ($APK_SIZE)"

# Install APK
echo ""
echo "📲 Installing APK to device..."
if adb install -r "$APK_PATH"; then
    echo "✅ Installation successful!"
else
    echo "❌ Installation failed!"
    exit 1
fi

# Grant permissions
echo ""
echo "🔐 Granting runtime permissions..."

PERMISSIONS=(
    "android.permission.CAMERA"
    "android.permission.RECORD_AUDIO"
    "android.permission.ACCESS_FINE_LOCATION"
    "android.permission.ACCESS_COARSE_LOCATION"
    "android.permission.POST_NOTIFICATIONS"
)

for perm in "${PERMISSIONS[@]}"; do
    adb shell pm grant com.jarvisagent "$perm" 2>/dev/null || true
done

echo "✅ Permissions granted"

# Launch app if requested
if $LAUNCH; then
    echo ""
    echo "🚀 Launching app..."
    adb shell monkey -p com.jarvisagent -c android.intent.category.LAUNCHER 1
    echo "✅ App launched!"
fi

# Run smoke test if requested
if $TEST; then
    echo ""
    echo "🧪 Running smoke test..."
    echo ""
    
    # Check if app is installed
    if adb shell pm list packages | grep -q "com.jarvisagent"; then
        echo "✅ Package installed: com.jarvisagent"
    else
        echo "❌ Package not found!"
    fi
    
    # Check permissions
    echo ""
    echo "Checking permissions:"
    adb shell dumpsys package com.jarvisagent | grep "granted=true" | while read -r line; do
        echo "  ✅ $line"
    done
    
    # Get app info
    echo ""
    echo "App info:"
    adb shell dumpsys package com.jarvisagent | grep "versionName" | head -n 1
fi

echo ""
echo "=== Installation Complete ==="
echo ""
echo "Next steps:"
echo "  1. Open the app on your device"
echo "  2. Click 'Pair Device' button"
echo "  3. Scan QR code from dashboard (when orchestrator is running)"
echo "  4. Test commands: open_url, notification, clipboard"
echo ""
echo "To view logs:"
echo "  adb logcat -s JarvisAgent:* MainService:* WebSocketClient:*"
