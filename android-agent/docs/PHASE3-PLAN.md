# Phase 3: Android Agent - Complete Implementation Plan

## Overview

Build a production-ready Android agent in Kotlin that connects to the Phase 1 orchestrator, executes commands, streams camera via WebRTC, and maintains security through mTLS and certificate pinning.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Android Agent                           │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │ MainActivity │  │ PairingActivity│  │ MainService  │    │
│  │ (Dashboard)  │  │ (QR Scanner)  │  │ (Foreground) │    │
│  └──────────────┘  └──────────────┘  └──────────────┘    │
│         │                  │                   │           │
│         └──────────────────┴───────────────────┘           │
│                            │                               │
│         ┌──────────────────┴──────────────────┐           │
│         │                                      │           │
│  ┌──────▼──────┐                    ┌─────────▼────────┐  │
│  │ WebSocket   │◄───────────────────┤ CommandDispatcher│  │
│  │ Client      │                    │                  │  │
│  │ (mTLS)      │                    │ • Screenshot     │  │
│  └─────────────┘                    │ • Camera Stream  │  │
│         │                            │ • Location       │  │
│         │                            │ • Clipboard      │  │
│  ┌──────▼──────┐                    │ • Notification   │  │
│  │ WebRTC      │                    │ • Audio Record   │  │
│  │ Manager     │                    │ • App List       │  │
│  │             │                    │ • App Launch     │  │
│  └─────────────┘                    │ • Shell          │  │
│                                      └──────────────────┘  │
│  ┌─────────────────────────────────────────────────────┐  │
│  │              Storage Layer                          │  │
│  ├─────────────────────────────────────────────────────┤  │
│  │ • Keystore (Device ID, Private Key, Certificate)   │  │
│  │ • SharedPreferences (Orchestrator URL, Settings)    │  │
│  │ • Room DB (Offline Command Queue, Audit Cache)     │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐  │
│  │           Android System Integration                │  │
│  ├─────────────────────────────────────────────────────┤  │
│  │ • AccessibilityService (UI automation)             │  │
│  │ • MediaProjection (Screen recording)                │  │
│  │ • Camera2 API (Camera access)                       │  │
│  │ • LocationManager (GPS)                             │  │
│  │ • ClipboardManager (Clipboard access)               │  │
│  │ • NotificationManager (Send notifications)          │  │
│  │ • MediaRecorder (Audio recording)                   │  │
│  │ • PackageManager (App management)                   │  │
│  └─────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## Key Components

### 1. BootReceiver + Autostart
**Purpose**: Start agent on device boot  
**Implementation**:
- `BOOT_COMPLETED` receiver
- Start `MainService` as foreground service
- Persistent notification showing connection status

### 2. MainService (Foreground Service)
**Purpose**: Keep agent running 24/7  
**Features**:
- Foreground notification (cannot be killed by system)
- WebSocket connection management
- Heartbeat timer (every 30 seconds)
- Battery optimization exemption request
- Doze mode whitelist

### 3. PairingActivity
**Purpose**: Initial device pairing via QR code  
**Flow**:
1. Scan QR code from dashboard (contains orchestrator URL + pairing code)
2. Generate device ID (UUID) and RSA keypair in Keystore
3. Create CSR with device info (model, Android version, capabilities)
4. Send pairing request to orchestrator
5. Receive signed certificate
6. Store certificate in Keystore
7. Establish mTLS WebSocket connection
8. Complete pairing

### 4. WebSocketClient
**Purpose**: Secure bidirectional communication  
**Features**:
- mTLS with client certificate authentication
- Certificate pinning (orchestrator cert hash)
- Auto-reconnect with exponential backoff
- Message queue during offline
- Command acknowledgment
- Heartbeat/keepalive

**Message Types**:
```kotlin
// Outgoing
data class PairingRequest(val deviceId, val csr, val capabilities)
data class CommandAck(val commandId, val received)
data class CommandResult(val commandId, val success, val output)
data class Heartbeat(val deviceId, val battery, val location?)
data class WebRTCSignal(val type, val sdp, val candidate)

// Incoming
data class PairingResponse(val certificate, val caChain)
data class Command(val commandId, val type, val args, val nonce)
data class ConfirmationRequest(val commandId, val requiresApproval)
data class WebRTCOffer(val offer)
```

### 5. CommandDispatcher
**Purpose**: Execute commands securely  
**Security**:
- Permission checks before execution
- Nonce validation (prevent replay attacks)
- Rate limiting (max 10 commands/minute)
- Dangerous command confirmation flow

**Commands**:

| Command | Permission | Handler |
|---------|-----------|---------|
| `screenshot` | MediaProjection | ScreenshotHandler |
| `camera_stream` | CAMERA | WebRTCHandler |
| `location` | ACCESS_FINE_LOCATION | LocationHandler |
| `clipboard` | None | ClipboardHandler |
| `notification` | POST_NOTIFICATIONS | NotificationHandler |
| `audio_record` | RECORD_AUDIO | AudioHandler |
| `app_list` | None | AppListHandler |
| `app_launch` | None | AppLaunchHandler |
| `shell` | None (requires confirmation) | ShellHandler |

### 6. WebRTCManager
**Purpose**: Camera streaming to dashboard  
**Implementation**:
- Camera2 API for hardware access
- WebRTC peer connection
- H.264 hardware encoding
- STUN/TURN for NAT traversal
- Offer/answer SDP exchange via WebSocket
- ICE candidate exchange

**Flow**:
1. Dashboard requests camera stream
2. Agent requests camera permission (if needed)
3. Agent creates RTCPeerConnection
4. Agent adds camera track to connection
5. Agent creates offer and sends via WebSocket
6. Dashboard sends answer
7. ICE candidates exchanged
8. Stream established

### 7. Storage Layer

**Android Keystore**:
```kotlin
// Stored securely in hardware-backed keystore
- Device ID (UUID)
- Private Key (RSA 2048-bit)
- Client Certificate (X.509 PEM)
- CA Certificate Chain
```

**SharedPreferences** (encrypted with EncryptedSharedPreferences):
```kotlin
- Orchestrator URL
- Last connection timestamp
- Battery optimization status
- Permission grant status
```

**Room Database**:
```kotlin
@Entity
data class OfflineCommand(
    val commandId: String,
    val type: String,
    val args: String,
    val timestamp: Long,
    val retryCount: Int
)

@Entity
data class AuditCache(
    val id: String,
    val action: String,
    val timestamp: Long,
    val synced: Boolean
)
```

### 8. AccessibilityService (Optional)
**Purpose**: Advanced UI automation  
**Capabilities**:
- Read screen content
- Simulate taps/swipes
- Open apps programmatically
- Fill forms
- Accessibility tree traversal

**Security**: Requires user to manually enable in Settings → Accessibility

### 9. Permissions Required

**Manifest Permissions**:
```xml
<!-- Networking -->
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

<!-- Location -->
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />

<!-- Camera -->
<uses-permission android:name="android.permission.CAMERA" />

<!-- Audio -->
<uses-permission android:name="android.permission.RECORD_AUDIO" />

<!-- Storage -->
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />

<!-- Notifications -->
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

<!-- Boot -->
<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />

<!-- Foreground Service -->
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_CAMERA" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_LOCATION" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_MICROPHONE" />

<!-- Battery Optimization -->
<uses-permission android:name="android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" />

<!-- Clipboard (API 33+) -->
<uses-permission android:name="android.permission.READ_CLIPBOARD_IN_BACKGROUND" />
```

**Runtime Permissions** (Android 6.0+):
- Camera
- Location (Fine + Coarse)
- Microphone
- Notifications (Android 13+)
- MediaProjection (screenshot/screen record)

## Security Features

### 1. mTLS Authentication
- Client certificate issued by orchestrator CA
- Server certificate pinning (prevent MITM)
- Mutual authentication on every connection

### 2. Certificate Pinning
```kotlin
val certPinner = CertificatePinner.Builder()
    .add("your-orchestrator.com", "sha256/HASH_OF_CERT")
    .build()
```

### 3. Keystore Security
- Hardware-backed keystore (TEE/Secure Element on supported devices)
- Keys never leave secure storage
- Biometric authentication for sensitive operations (optional)

### 4. Nonce Validation
- Every command includes timestamp nonce
- Reject commands older than 5 minutes
- Prevent replay attacks

### 5. Rate Limiting
- Max 10 commands per minute
- Exponential backoff on failures
- Prevent command spam

### 6. Confirmation Flow
**Dangerous commands** (`shell`, `app_launch` with system apps):
1. Agent sends confirmation request to orchestrator
2. Orchestrator forwards to dashboard
3. User approves/denies in UI
4. Dashboard sends response
5. Agent executes only if approved

### 7. Offline Queue
- Commands queued if offline
- Executed when connection restored
- Max queue size: 100 commands
- Auto-purge after 24 hours

## Build Configuration

### Gradle Dependencies
```kotlin
dependencies {
    // Kotlin
    implementation("org.jetbrains.kotlin:kotlin-stdlib:1.9.20")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.7.3")
    
    // AndroidX
    implementation("androidx.core:core-ktx:1.12.0")
    implementation("androidx.appcompat:appcompat:1.6.1")
    implementation("androidx.constraintlayout:constraintlayout:2.1.4")
    implementation("androidx.lifecycle:lifecycle-service:2.6.2")
    implementation("androidx.work:work-runtime-ktx:2.9.0")
    
    // Networking
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("com.squareup.okhttp3:logging-interceptor:4.12.0")
    
    // WebRTC
    implementation("org.webrtc:google-webrtc:1.0.32006")
    
    // JSON
    implementation("com.squareup.moshi:moshi:1.15.0")
    implementation("com.squareup.moshi:moshi-kotlin:1.15.0")
    kapt("com.squareup.moshi:moshi-kotlin-codegen:1.15.0")
    
    // Database
    implementation("androidx.room:room-runtime:2.6.1")
    implementation("androidx.room:room-ktx:2.6.1")
    kapt("androidx.room:room-compiler:2.6.1")
    
    // Security
    implementation("androidx.security:security-crypto:1.1.0-alpha06")
    
    // QR Code
    implementation("com.google.zxing:core:3.5.2")
    implementation("com.journeyapps:zxing-android-embedded:4.3.0")
    
    // Camera
    implementation("androidx.camera:camera-core:1.3.1")
    implementation("androidx.camera:camera-camera2:1.3.1")
    implementation("androidx.camera:camera-lifecycle:1.3.1")
    
    // Location
    implementation("com.google.android.gms:play-services-location:21.0.1")
}
```

### ProGuard Rules
```proguard
# Keep WebRTC classes
-keep class org.webrtc.** { *; }

# Keep Moshi models
-keep class com.jarvis.agent.models.** { *; }

# Keep certificate pinning
-keep class okhttp3.CertificatePinner { *; }
```

## Testing Strategy

### Unit Tests
- Command handlers (mock permissions)
- WebSocket message parsing
- Nonce validation
- Queue management

### Integration Tests
- Pairing flow (with test orchestrator)
- Command execution (with permission grants)
- WebRTC connection (with test dashboard)
- Offline queue (simulate network loss)

### UI Tests (Espresso)
- Pairing QR scan
- Permission requests
- Notification interactions
- Settings UI

### E2E Tests
1. **Pairing**: QR scan → certificate → connection
2. **Screenshot**: Command → permission → capture → upload
3. **Camera**: Stream start → WebRTC → stream stop
4. **Location**: Command → permission → GPS → response
5. **Offline**: Disconnect → queue commands → reconnect → execute

## APK Build Pipeline

### Debug Build
```bash
./gradlew assembleDebug
# Output: app/build/outputs/apk/debug/app-debug.apk
```

### Release Build (Signed)
```bash
# Generate keystore
keytool -genkey -v -keystore jarvis-release.keystore \
  -alias jarvis -keyalg RSA -keysize 2048 -validity 10000

# Build
./gradlew assembleRelease

# Output: app/build/outputs/apk/release/app-release.apk
```

### Distribution
- **Sideload**: Direct APK install (USB/ADB)
- **F-Droid**: Open-source app store (future)
- **Self-hosted**: HTTPS download link (with checksum)

## Deployment Guide

### 1. Prerequisites
- Android device with Android 8.0+ (API 26+)
- USB debugging enabled
- ADB installed on laptop

### 2. Install APK
```bash
adb install app-release.apk
```

### 3. Grant Permissions
```bash
# Camera
adb shell pm grant com.jarvis.agent android.permission.CAMERA

# Location
adb shell pm grant com.jarvis.agent android.permission.ACCESS_FINE_LOCATION

# Microphone
adb shell pm grant com.jarvis.agent android.permission.RECORD_AUDIO

# Notifications (Android 13+)
adb shell pm grant com.jarvis.agent android.permission.POST_NOTIFICATIONS
```

### 4. Disable Battery Optimization
```bash
adb shell dumpsys deviceidle whitelist +com.jarvis.agent
```

### 5. Pair Device
1. Open JARVIS Agent app
2. Tap "Pair Device"
3. Scan QR code from dashboard
4. Wait for "Pairing Successful"
5. Verify device appears in dashboard

### 6. Test Commands
From dashboard:
- Send "Screenshot" → verify image appears
- Send "Location" → verify coordinates
- Send "Camera Stream" → verify video feed

## Performance Targets

| Metric | Target | Measurement |
|--------|--------|-------------|
| **Startup Time** | <2 seconds | App launch to service start |
| **Pairing Time** | <5 seconds | QR scan to connected |
| **Command Latency** | <500ms | Send to ACK |
| **Screenshot Capture** | <1 second | Command to result |
| **Camera Stream Latency** | <300ms | Glass-to-glass delay |
| **Battery Drain (Idle)** | <2%/hour | Screen off, connected |
| **Battery Drain (Active)** | <10%/hour | Camera streaming |
| **Memory Usage** | <100MB | Foreground service |
| **APK Size** | <15MB | Release build |

## Security Audit Checklist

✅ Certificate pinning enabled  
✅ Private keys in hardware keystore  
✅ No hardcoded secrets in code  
✅ TLS 1.3 minimum version  
✅ Nonce validation on commands  
✅ Rate limiting implemented  
✅ Dangerous commands require confirmation  
✅ ProGuard enabled for release  
✅ Code signing with release key  
✅ No logging of sensitive data  
✅ Encrypted local storage  
✅ Permission checks before execution  

## Phased Implementation

### Phase 3.1 (Day 1-3): Core Infrastructure
- ✅ Project setup (Gradle, dependencies)
- ✅ MainService (foreground service)
- ✅ WebSocketClient (mTLS)
- ✅ Keystore integration
- ✅ PairingActivity (QR scan)

### Phase 3.2 (Day 4-7): Command Handlers
- ✅ Screenshot (MediaProjection)
- ✅ Location (GPS)
- ✅ Clipboard
- ✅ Notification
- ✅ App List

### Phase 3.3 (Day 8-10): WebRTC Streaming
- ✅ Camera access (Camera2 API)
- ✅ WebRTC peer connection
- ✅ SDP exchange
- ✅ ICE candidates
- ✅ Stream start/stop

### Phase 3.4 (Day 11-12): Advanced Features
- ✅ Audio recording
- ✅ App launch
- ✅ Shell execution (with confirmation)
- ✅ Offline queue
- ✅ Battery optimization

### Phase 3.5 (Day 13-14): Testing & Polish
- ✅ Unit tests
- ✅ Integration tests
- ✅ E2E smoke tests
- ✅ UI polish
- ✅ Documentation

## Success Criteria

✅ Agent pairs successfully with dashboard  
✅ All 9 commands execute correctly  
✅ WebRTC camera stream works  
✅ Commands queued when offline  
✅ Agent survives device reboot  
✅ Battery drain acceptable (<2%/hour idle)  
✅ No crashes in 24-hour stress test  
✅ Audit log integrity maintained  
✅ Confirmation flow works for dangerous commands  
✅ Agent can be installed on Android 8.0-14  

## Next Steps After Phase 3

1. **iOS Agent** (Swift, Phase 4)
2. **Web Agent** (Progressive Web App, Phase 5)
3. **Desktop Agent** (Electron, Phase 6)
4. **Plugin System** (Custom commands, Phase 7)
5. **Cloud Sync** (Multi-orchestrator, Phase 8)

---

**Let's build the Android agent now!** 🚀
