# Android Agent - Complete Build & Installation Guide

## 🚀 Quick Start (3 Methods)

### Method 1: Android Studio (Recommended)
**Best for:** First-time setup, full IDE features, debugging

1. **Install Android Studio**
   ```powershell
   # Via Chocolatey
   choco install androidstudio
   
   # Or download manually
   # https://developer.android.com/studio
   ```

2. **First Launch Setup**
   - Accept SDK license agreements
   - Install required SDK components:
     - Android SDK Platform 34 (Android 14)
     - Android SDK Build-Tools 34.0.0
     - Android SDK Platform-Tools
     - Android Emulator (if using virtual device)
   
3. **Open Project**
   - Launch Android Studio
   - File → Open → Select `android-agent` folder
   - Wait for Gradle sync (first sync downloads dependencies, ~2-5 minutes)

4. **Setup Device**
   
   **Option A: Physical Device (Recommended)**
   - Enable Developer Options:
     1. Settings → About Phone
     2. Tap "Build Number" 7 times
     3. Go back to Settings → Developer Options
   - Enable USB Debugging
   - Connect device via USB
   - Accept "Allow USB debugging?" prompt on device
   
   **Option B: Emulator**
   - Tools → Device Manager
   - Create Virtual Device
   - Select Pixel 5 or similar
   - System Image: Android 14 (API 34) x86_64
   - Click Play ▶ to start emulator

5. **Build & Run**
   - Select device from dropdown (top toolbar)
   - Click Run ▶ (green play button)
   - Android Studio builds APK and installs automatically
   - App launches on device

---

### Method 2: Command Line (Gradle Wrapper)
**Best for:** CI/CD, automation, lightweight builds

#### Prerequisites
```powershell
# Install Java JDK 17+ (required)
choco install openjdk17

# Verify Java
java -version
# Should show: openjdk version "17.x.x"

# Install Android SDK Platform Tools (for adb)
choco install adb
# Or download: https://developer.android.com/studio/releases/platform-tools
```

#### Build APK
```powershell
# Navigate to android-agent directory
cd "C:\Users\core3\OneDrive\Attachments\jarvis the next gen ai\android-agent"

# Option 1: Use build script (automated checks)
.\build-apk.ps1

# Option 2: Direct Gradle command
.\gradlew.bat clean assembleDebug

# Output: app\build\outputs\apk\debug\app-debug.apk
```

#### Install APK
```powershell
# Option 1: Use install script (automated)
.\adb-install.ps1 -Launch -Test

# Option 2: Manual adb commands
adb install -r app\build\outputs\apk\debug\app-debug.apk

# Grant permissions
adb shell pm grant com.jarvisagent android.permission.CAMERA
adb shell pm grant com.jarvisagent android.permission.RECORD_AUDIO
adb shell pm grant com.jarvisagent android.permission.ACCESS_FINE_LOCATION
adb shell pm grant com.jarvisagent android.permission.POST_NOTIFICATIONS

# Launch app
adb shell monkey -p com.jarvisagent -c android.intent.category.LAUNCHER 1
```

---

### Method 3: GitHub Actions CI (Cloud Build)
**Best for:** Team collaboration, automated builds, artifact distribution

1. **Setup GitHub Repository**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/yourusername/jarvis-agent.git
   git push -u origin main
   ```

2. **Enable GitHub Actions**
   - Go to repository → Actions tab
   - Workflow file already exists: `.github/workflows/android-build.yml`
   - Push triggers build automatically

3. **Download APK Artifact**
   - Go to Actions tab
   - Click on latest workflow run
   - Download `jarvis-agent-debug` artifact (ZIP file)
   - Extract `app-debug.apk`
   - Install: `adb install -r app-debug.apk`

---

## 📦 Build Scripts Reference

### build-apk.ps1 / build-apk.sh
Automated build script with environment checks

**Features:**
- ✅ Java version verification (requires JDK 17+)
- ✅ Gradle wrapper auto-download
- ✅ Build success/failure reporting
- ✅ APK size display
- ✅ Next steps guidance

**Usage:**
```powershell
# Debug build (default)
.\build-apk.ps1

# Release build (unsigned)
.\build-apk.ps1 release
```

```bash
# Linux/macOS
chmod +x build-apk.sh
./build-apk.sh debug
```

---

### adb-install.ps1 / adb-install.sh
Automated installation script with device checks

**Features:**
- ✅ ADB availability check
- ✅ Connected device detection
- ✅ APK installation with `-r` (replace)
- ✅ Auto-grant runtime permissions
- ✅ Optional app launch
- ✅ Optional smoke test

**Usage:**
```powershell
# Install only
.\adb-install.ps1

# Install + launch
.\adb-install.ps1 -Launch

# Install + launch + test
.\adb-install.ps1 -Launch -Test
```

```bash
# Linux/macOS
chmod +x adb-install.sh
./adb-install.sh --launch --test
```

---

## 🔧 Troubleshooting

### Build Errors

#### "Gradle wrapper not found"
**Solution:**
```powershell
# Download wrapper manually
curl -L -o gradle\wrapper\gradle-wrapper.jar https://raw.githubusercontent.com/gradle/gradle/master/gradle/wrapper/gradle-wrapper.jar
```

#### "Java not found" or "JAVA_HOME not set"
**Solution:**
```powershell
# Install JDK 17
choco install openjdk17

# Set JAVA_HOME (System Environment Variables)
$env:JAVA_HOME = "C:\Program Files\OpenJDK\jdk-17"
[System.Environment]::SetEnvironmentVariable("JAVA_HOME", $env:JAVA_HOME, "Machine")
```

#### "SDK location not found"
**Solution:**
Create `local.properties` in `android-agent` folder:
```properties
sdk.dir=C\:\\Users\\YourUsername\\AppData\\Local\\Android\\Sdk
```

Or set environment variable:
```powershell
$env:ANDROID_SDK_ROOT = "C:\Users\YourUsername\AppData\Local\Android\Sdk"
```

#### "Build failed with compileSdkVersion 34"
**Solution:**
Install Android SDK Platform 34:
```bash
# Via sdkmanager (if Android SDK installed)
sdkmanager "platforms;android-34"
sdkmanager "build-tools;34.0.0"
```

Or use Android Studio SDK Manager:
- Tools → SDK Manager
- SDK Platforms → Check "Android 14 (API 34)"
- SDK Tools → Check "Android SDK Build-Tools 34"
- Click Apply

---

### Installation Errors

#### "adb: device not found"
**Solutions:**
1. Enable USB Debugging on device
2. Reconnect USB cable
3. Check device drivers (Windows):
   ```powershell
   # Install Google USB Driver
   sdkmanager "extras;google;usb_driver"
   ```
4. Try different USB port
5. Use `adb devices` to verify connection

#### "adb: device unauthorized"
**Solution:**
- Disconnect device
- On device: Settings → Developer Options → Revoke USB Debugging authorizations
- Reconnect device
- Accept authorization prompt

#### "INSTALL_FAILED_UPDATE_INCOMPATIBLE"
**Solution:**
```bash
# Uninstall existing app
adb uninstall com.jarvisagent

# Reinstall
adb install -r app-debug.apk
```

---

### Runtime Errors

#### "WebSocket connection failed"
**Cause:** Orchestrator not running or network issues

**Solution:**
1. Start orchestrator (when environment ready)
2. Check device network connectivity
3. Verify orchestrator URL in pairing QR code
4. Check logs: `adb logcat -s WebSocketClient:*`

#### "Camera/Microphone permission denied"
**Solution:**
```bash
# Grant permissions manually
adb shell pm grant com.jarvisagent android.permission.CAMERA
adb shell pm grant com.jarvisagent android.permission.RECORD_AUDIO
```

Or in app:
- Settings → Apps → Jarvis Agent → Permissions
- Enable Camera, Microphone, Location

---

## 🧪 Testing

### View Logs
```bash
# All app logs
adb logcat -s JarvisAgent:* MainService:* WebSocketClient:* KeystoreManager:*

# Clear buffer first
adb logcat -c && adb logcat -s JarvisAgent:*

# Save to file
adb logcat -s JarvisAgent:* > jarvis-logs.txt
```

### Test Pairing Flow
1. Start orchestrator (when ready)
2. Open dashboard
3. Navigate to pairing section
4. Generate QR code
5. Open Jarvis Agent on device
6. Click "Pair Device"
7. Scan QR code
8. Verify "Paired" status

### Test Commands
```bash
# From orchestrator console or dashboard UI

# 1. Open URL
{
  "type": "open_url",
  "url": "https://example.com",
  "nonce": "unique-nonce-1",
  "timestamp": 1234567890
}

# 2. Send Notification
{
  "type": "send_notification",
  "title": "Test Notification",
  "message": "Hello from Jarvis!",
  "nonce": "unique-nonce-2",
  "timestamp": 1234567890
}

# 3. Get Clipboard
{
  "type": "clipboard_get",
  "nonce": "unique-nonce-3",
  "timestamp": 1234567890
}

# 4. List Apps
{
  "type": "app_list",
  "nonce": "unique-nonce-4",
  "timestamp": 1234567890
}
```

### Verify ACK Responses
Check orchestrator logs for ACK messages:
```json
{
  "type": "ack",
  "commandId": "unique-nonce-1",
  "success": true,
  "message": "URL opened successfully"
}
```

---

## 📊 Build Output

### APK Locations
```
android-agent/
├── app/build/outputs/apk/
│   ├── debug/
│   │   └── app-debug.apk          (~5-8 MB)
│   └── release/
│       └── app-release-unsigned.apk (~3-5 MB, requires signing)
```

### APK Signing (Production)
```bash
# Generate keystore (one-time)
keytool -genkey -v -keystore jarvis-release.keystore \
  -alias jarvis -keyalg RSA -keysize 2048 -validity 10000

# Sign APK
jarsigner -verbose -sigalg SHA256withRSA -digestalg SHA-256 \
  -keystore jarvis-release.keystore \
  app-release-unsigned.apk jarvis

# Verify signature
jarsigner -verify -verbose -certs app-release-unsigned.apk

# Optimize with zipalign
zipalign -v 4 app-release-unsigned.apk jarvis-agent-v1.0.0.apk
```

Or configure in `app/build.gradle`:
```groovy
android {
    signingConfigs {
        release {
            storeFile file("jarvis-release.keystore")
            storePassword "your-password"
            keyAlias "jarvis"
            keyPassword "your-password"
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
        }
    }
}
```

---

## 🔐 Security Checklist

- [ ] Use release build with ProGuard enabled
- [ ] Sign APK with production keystore
- [ ] Update `network_security_config.xml` with actual certificate fingerprints
- [ ] Remove debug logging in production
- [ ] Enable certificate pinning
- [ ] Implement proper certificate rotation strategy
- [ ] Test on Android 8-14 (API 26-34)
- [ ] Review permissions in AndroidManifest.xml
- [ ] Audit sensitive data storage
- [ ] Test network change handling
- [ ] Verify boot persistence

---

## 📱 Device Requirements

**Minimum:**
- Android 8.0 (API 26, Oreo)
- 100 MB free storage
- Internet connection (Wi-Fi or cellular)
- Camera (for QR code pairing)

**Recommended:**
- Android 11+ (API 30+) for best compatibility
- 200 MB free storage
- Stable Wi-Fi connection
- Device with hardware-backed keystore

**Tested Devices:**
- Pixel 5, 6, 7 (Android 11-14)
- Samsung Galaxy S21, S22 (Android 11-13)
- OnePlus 9, 10 (Android 11-13)
- Emulator: Pixel 5 API 34

---

## 🆘 Support

**Documentation:**
- Main README: `README-ANDROID.md`
- Phase 3 Plan: `PHASE3-PLAN.md`
- Architecture: View Kotlin source files

**Logs:**
```bash
adb logcat -s JarvisAgent:* > logs.txt
```

**Common Issues:**
1. Build fails → Check Java 17+, ANDROID_HOME set
2. Install fails → Check device connected, USB debugging enabled
3. App crashes → Check logs, verify permissions granted
4. WebSocket fails → Start orchestrator, check network
5. Pairing fails → Verify QR code data, check certificate fingerprint

---

## ✅ Next Steps After Installation

1. **Pair Device**
   - Open app → Pair Device
   - Scan QR from dashboard
   - Verify "Paired" status

2. **Test Commands**
   - open_url → Browser opens
   - send_notification → Notification appears
   - clipboard_get → Returns clipboard content
   - app_list → Returns installed apps

3. **Monitor Service**
   - Check notification: "Jarvis Agent - Connected"
   - Verify WebSocket stays connected
   - Test network change (Wi-Fi ↔ Mobile Data)
   - Test app restart (service persists)
   - Reboot device (auto-start on boot)

4. **Implement Remaining Handlers** (Optional)
   - ScreenshotHandler → MediaProjection API
   - CameraHandler → WebRTC or MJPEG
   - LocationHandler → FusedLocationProvider
   - AudioHandler → MediaRecorder

5. **Production Deployment**
   - Sign APK with release keystore
   - Enable ProGuard obfuscation
   - Update certificate pinning
   - Distribute via MDM or internal app store
