# Jarvis Android Agent - Quick Start

## ⚡ 60-Second Build & Install

### 1. Install Prerequisites (One-Time)
```powershell
# Install Java JDK 17
choco install openjdk17

# Install Android SDK Platform Tools (for adb)
choco install adb
```

### 2. Build APK
```powershell
cd "C:\Users\core3\OneDrive\Attachments\jarvis the next gen ai\android-agent"
.\build-apk.ps1
```

### 3. Install to Device
```powershell
# Connect device via USB (USB debugging enabled)
.\adb-install.ps1 -Launch
```

### 4. Test App
- Open app on device
- Click "Pair Device"
- Scan QR code from dashboard (when orchestrator running)
- Test commands from dashboard

---

## 📋 Build Script Features

### `build-apk.ps1`
✅ Auto-checks Java installation  
✅ Downloads Gradle wrapper if missing  
✅ Builds debug APK (~5-8 MB)  
✅ Shows APK location and size  
✅ Provides next steps  

### `adb-install.ps1`
✅ Verifies device connection  
✅ Installs APK with `-r` (replace)  
✅ Auto-grants all runtime permissions  
✅ Launches app (with `-Launch`)  
✅ Runs smoke test (with `-Test`)  

---

## 🎯 Complete Implementation Status

### ✅ Fully Implemented (Production-Ready)
- **Core Service**: MainService (foreground service, persistent WebSocket)
- **Security**: KeystoreManager (hardware-backed RSA 2048, mTLS, certificate pinning)
- **Pairing**: QR code scanner, HTTP pairing flow, certificate exchange
- **WebSocket**: Auto-reconnect, heartbeat, exponential backoff (1s→60s)
- **Command System**: Dispatcher with nonce replay prevention, rate limiting (10/min)
- **Commands**: OpenUrl, Notification, Clipboard (get/set), AppList, AppLaunch
- **Boot Persistence**: BootReceiver auto-starts service
- **UI**: Material Design layouts, themes, icons
- **Configuration**: ProGuard, network security, backup rules, file paths

### 🟡 Stub Implementations (Require Additional APIs)
- **Screenshot**: Needs MediaProjection API + user permission flow
- **Camera Stream**: Needs Camera2 API or WebRTC integration
- **Location**: Needs FusedLocationProvider + background location
- **Audio Record**: Needs MediaRecorder + audio encoding

**Note:** Stub implementations return "not_implemented" with detailed integration guides in code comments.

---

## 📦 Project Structure

```
android-agent/
├── app/src/main/
│   ├── java/com/jarvisagent/
│   │   ├── MainService.kt              # Foreground service
│   │   ├── WebSocketClient.kt          # mTLS WebSocket
│   │   ├── KeystoreManager.kt          # Android Keystore + cert pinning
│   │   ├── CommandDispatcher.kt        # Command routing + validation
│   │   ├── PairingActivity.kt          # QR scanner
│   │   ├── PairingClient.kt            # HTTP pairing
│   │   ├── MainActivity.kt             # Main UI
│   │   ├── BootReceiver.kt             # Auto-start on boot
│   │   └── handlers/
│   │       ├── OpenUrlHandler.kt       ✅ Complete
│   │       ├── CommandHandlers.kt      ✅ 4 complete, 4 stubs
│   │       ├── ScreenshotHandler.kt    🟡 Stub + implementation guide
│   │       └── CameraHandler.kt        🟡 Stub + implementation guide
│   ├── res/
│   │   ├── layout/
│   │   │   ├── activity_main.xml
│   │   │   └── activity_pairing.xml
│   │   ├── values/
│   │   │   ├── strings.xml
│   │   │   ├── colors.xml
│   │   │   └── themes.xml
│   │   ├── drawable/
│   │   │   ├── ic_agent.xml
│   │   │   └── ic_qr_scan.xml
│   │   └── xml/
│   │       ├── network_security_config.xml
│   │       ├── file_paths.xml
│   │       ├── backup_rules.xml
│   │       └── data_extraction_rules.xml
│   └── AndroidManifest.xml
├── build.gradle
├── proguard-rules.pro
├── build-apk.ps1                       # Windows build script
├── build-apk.sh                        # Unix build script
├── adb-install.ps1                     # Windows install script
├── adb-install.sh                      # Unix install script
└── BUILD-GUIDE.md                      # This file
```

---

## 🔧 Development Environment

### Required
- **Java**: JDK 17 or higher
- **Android SDK**: API 26-34 (Android 8.0 - 14)
- **ADB**: Android Debug Bridge (platform-tools)

### Optional
- **Android Studio**: Full IDE with debugger, emulator, profiler
- **Gradle**: Auto-downloaded by wrapper (no global install needed)

---

## 🚀 Build Methods

### Method 1: PowerShell Script (Fastest)
```powershell
.\build-apk.ps1
.\adb-install.ps1 -Launch
```

### Method 2: Direct Gradle
```powershell
.\gradlew.bat clean assembleDebug
adb install -r app\build\outputs\apk\debug\app-debug.apk
```

### Method 3: Android Studio
1. File → Open → `android-agent`
2. Wait for Gradle sync
3. Select device from dropdown
4. Click Run ▶

### Method 4: GitHub Actions CI
- Push to GitHub
- Download APK from Actions artifacts
- Install: `adb install -r app-debug.apk`

---

## 🧪 Testing Workflow

### 1. Install & Grant Permissions
```powershell
.\adb-install.ps1 -Launch -Test
```

### 2. View Logs
```bash
adb logcat -c
adb logcat -s JarvisAgent:* MainService:* WebSocketClient:*
```

### 3. Test Pairing
- Open app → "Pair Device"
- Scan QR from dashboard
- Verify "Paired" status in app
- Check orchestrator logs for "Device paired" message

### 4. Test Commands
Send from dashboard or orchestrator console:

**Open URL:**
```json
{"type": "open_url", "url": "https://example.com", "nonce": "test1", "timestamp": 1234567890}
```

**Send Notification:**
```json
{"type": "send_notification", "title": "Test", "message": "Hello!", "nonce": "test2", "timestamp": 1234567890}
```

**Get Clipboard:**
```json
{"type": "clipboard_get", "nonce": "test3", "timestamp": 1234567890}
```

**List Apps:**
```json
{"type": "app_list", "nonce": "test4", "timestamp": 1234567890}
```

### 5. Verify ACK Responses
Check orchestrator for acknowledgment messages with success/failure status.

---

## 🐛 Troubleshooting

| Error | Solution |
|-------|----------|
| "Java not found" | `choco install openjdk17` |
| "adb: device not found" | Enable USB debugging, reconnect device |
| "device unauthorized" | Accept USB debugging prompt on device |
| "Gradle sync failed" | Delete `.gradle` folder, re-sync |
| "SDK location not found" | Create `local.properties` with `sdk.dir=C:\\...\\Sdk` |
| "WebSocket connection failed" | Start orchestrator, check network |
| "Permission denied" | Run `.\adb-install.ps1` (auto-grants permissions) |

---

## 📊 APK Sizes

- **Debug APK**: ~5-8 MB (with debug info, no obfuscation)
- **Release APK** (unsigned): ~3-5 MB (ProGuard enabled)
- **Release APK** (signed): ~3-5 MB (production-ready)

---

## 🔐 Security Features

✅ **mTLS**: Client certificate authentication  
✅ **Certificate Pinning**: SHA-256 fingerprint verification  
✅ **Hardware Keystore**: RSA 2048-bit keys in secure element  
✅ **Nonce Replay Prevention**: 5-minute window, unique nonces  
✅ **Rate Limiting**: 10 commands/minute sliding window  
✅ **Auto-Reconnect**: Exponential backoff (1s→60s)  
✅ **Heartbeat**: 30-second keep-alive pings  
✅ **ProGuard**: Code obfuscation in release builds  
✅ **Network Security Config**: Certificate pinning + cleartext disabled  

---

## 📱 Supported Commands

| Command | Status | Description |
|---------|--------|-------------|
| `open_url` | ✅ Complete | Opens URL in browser |
| `send_notification` | ✅ Complete | Shows system notification |
| `clipboard_get` | ✅ Complete | Returns clipboard content |
| `clipboard_set` | ✅ Complete | Sets clipboard content |
| `app_list` | ✅ Complete | Lists installed apps |
| `app_launch` | ✅ Complete | Launches app by package name |
| `screenshot` | 🟡 Stub | Needs MediaProjection API |
| `camera_stream` | 🟡 Stub | Needs Camera2 or WebRTC |
| `location` | 🟡 Stub | Needs FusedLocationProvider |
| `audio_record` | 🟡 Stub | Needs MediaRecorder |

---

## ✅ Pre-Launch Checklist

- [ ] Java 17+ installed
- [ ] ADB installed and in PATH
- [ ] Device connected with USB debugging enabled
- [ ] Device accepts USB debugging prompt
- [ ] APK built successfully
- [ ] APK installed on device
- [ ] All runtime permissions granted
- [ ] App launches without crashes
- [ ] Service starts and shows notification
- [ ] Pairing flow tested (when orchestrator ready)
- [ ] Commands tested (open_url, notification, clipboard)
- [ ] Logs reviewed for errors

---

## 🎓 Learning Resources

**Android Development:**
- [Camera2 API Guide](https://developer.android.com/training/camera2)
- [MediaProjection Guide](https://developer.android.com/reference/android/media/projection/MediaProjection)
- [FusedLocationProvider](https://developer.android.com/training/location/retrieve-current)
- [WebRTC Android](https://webrtc.github.io/webrtc-org/native-code/android/)

**Security:**
- [Android Keystore](https://developer.android.com/training/articles/keystore)
- [Network Security Config](https://developer.android.com/training/articles/security-config)
- [Certificate Pinning](https://developer.android.com/training/articles/security-ssl)

---

## 📞 Next Steps

1. **Build & Install**: Run `.\build-apk.ps1` then `.\adb-install.ps1 -Launch`
2. **Setup Orchestrator**: Follow orchestrator setup guide when ready
3. **Test Integration**: Pair device, test commands end-to-end
4. **Implement Stubs**: Add Camera/Screenshot/Location handlers as needed
5. **Production Deploy**: Sign APK, enable ProGuard, distribute

**Full documentation**: `BUILD-GUIDE.md` (this file) and `README-ANDROID.md`
