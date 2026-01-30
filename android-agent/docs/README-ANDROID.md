# JARVIS Android Agent - Complete Implementation Guide

## 🚀 Quick Start

This is the **Phase 3 Android Agent** for the JARVIS Next-Gen AI project. It's a production-ready Kotlin application that connects securely to your Phase 1 orchestrator and Phase 2 dashboard.

## 📁 Project Structure Created

```
android-agent/
├── build.gradle (✅ CREATED - Root build config)
├── app/
│   ├── build.gradle (✅ CREATED - App module config with all dependencies)
│   ├── proguard-rules.pro (TODO)
│   └── src/main/
│       ├── AndroidManifest.xml (✅ CREATED - All permissions and components)
│       ├── kotlin/com/jarvis/agent/
│       │   ├── JarvisApplication.kt (⏳ NEXT - Application class)
│       │   ├── service/
│       │   │   ├── MainService.kt (⏳ CRITICAL - Foreground service)
│       │   │   └── JarvisAccessibilityService.kt (TODO)
│       │   ├── network/
│       │   │   ├── WebSocketClient.kt (⏳ CRITICAL - mTLS WebSocket)
│       │   │   ├── WebRTCManager.kt (TODO)
│       │   │   └── CertificateManager.kt (TODO)
│       │   ├── command/
│       │   │   ├── CommandDispatcher.kt (⏳ CRITICAL)
│       │   │   └── handlers/
│       │   │       ├── ScreenshotHandler.kt (TODO)
│       │   │       ├── CameraHandler.kt (TODO)
│       │   │       ├── LocationHandler.kt (TODO)
│       │   │       ├── ClipboardHandler.kt (TODO)
│       │   │       ├── NotificationHandler.kt (TODO)
│       │   │       ├── AudioHandler.kt (TODO)
│       │   │       ├── AppListHandler.kt (TODO)
│       │   │       ├── AppLaunchHandler.kt (TODO)
│       │   │       └── ShellHandler.kt (TODO)
│       │   ├── storage/
│       │   │   ├── KeystoreManager.kt (⏳ CRITICAL - Certificate storage)
│       │   │   ├── PreferencesManager.kt (TODO)
│       │   │   ├── AppDatabase.kt (TODO)
│       │   │   └── dao/
│       │   │       ├── CommandQueueDao.kt (TODO)
│       │   │       └── AuditDao.kt (TODO)
│       │   ├── ui/
│       │   │   ├── MainActivity.kt (TODO)
│       │   │   ├── PairingActivity.kt (⏳ CRITICAL - QR scan & pairing)
│       │   │   └── SettingsActivity.kt (TODO)
│       │   ├── receiver/
│       │   │   ├── BootReceiver.kt (TODO)
│       │   │   └── CommandReceiver.kt (TODO)
│       │   └── models/
│       │       ├── Command.kt (TODO)
│       │       ├── Device.kt (TODO)
│       │       └── WebSocketMessage.kt (TODO)
│       └── res/
│           ├── layout/ (TODO - XML layouts)
│           ├── values/ (TODO - strings, colors, themes)
│           ├── xml/ (TODO - network_security_config, file_paths)
│           └── mipmap/ (TODO - app icons)
```

## 🔧 What's Been Created So Far

### 1. ✅ build.gradle (Root)
- Kotlin 1.9.20
- Gradle 8.1.4
- Repository configuration

### 2. ✅ app/build.gradle
**Dependencies Added** (20+ libraries):
- Kotlin stdlib + coroutines
- AndroidX (core, appcompat, lifecycle, work)
- OkHttp 4.12.0 (WebSocket + mTLS)
- Moshi 1.15.0 (JSON parsing)
- WebRTC 1.0.32006 (camera streaming)
- Room 2.6.1 (local database)
- Security Crypto 1.1.0-alpha06 (encrypted storage)
- ZXing 3.5.2 (QR code scanning)
- CameraX 1.3.1 (camera access)
- Play Services Location 21.0.1 (GPS)

**Build Configuration**:
- minSdk 26 (Android 8.0+)
- targetSdk 34 (Android 14)
- ProGuard enabled for release
- BuildConfig fields for orchestrator URL

### 3. ✅ AndroidManifest.xml
**Permissions** (17 permissions):
- ✅ Network (INTERNET, ACCESS_NETWORK_STATE)
- ✅ Location (FINE, COARSE, BACKGROUND)
- ✅ Camera
- ✅ Audio (RECORD_AUDIO)
- ✅ Storage (READ_MEDIA_IMAGES, READ_MEDIA_VIDEO)
- ✅ Notifications (POST_NOTIFICATIONS for Android 13+)
- ✅ Boot (RECEIVE_BOOT_COMPLETED)
- ✅ Foreground Service (camera, location, microphone, mediaProjection)
- ✅ Battery Optimization bypass
- ✅ System Alert Window (overlays)

**Components Declared**:
- ✅ MainActivity (launcher)
- ✅ PairingActivity (QR scan)
- ✅ SettingsActivity
- ✅ MainService (foreground service with 4 service types)
- ✅ JarvisAccessibilityService (optional UI automation)
- ✅ BootReceiver (auto-start)
- ✅ CommandReceiver (notification actions)
- ✅ FileProvider (screenshot sharing)

**Security**:
- ✅ network_security_config.xml referenced
- ✅ FileProvider with authority
- ✅ No exported activities except MainActivity

## 🎯 Critical Files to Create Next

### Priority 1: Core Service Layer

#### 1. MainService.kt (TOP PRIORITY)
```kotlin
package com.jarvis.agent.service

import android.app.*
import android.content.Intent
import android.os.IBinder
import androidx.core.app.NotificationCompat
import kotlinx.coroutines.*

class MainService : Service() {
    private val serviceScope = CoroutineScope(Dispatchers.Default + SupervisorJob())
    private lateinit var webSocketClient: WebSocketClient
    private lateinit var commandDispatcher: CommandDispatcher
    
    companion object {
        const val NOTIFICATION_ID = 1001
        const val CHANNEL_ID = "jarvis_service"
    }

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        startForeground(NOTIFICATION_ID, createNotification("Initializing..."))
        
        webSocketClient = WebSocketClient(this)
        commandDispatcher = CommandDispatcher(this)
        
        serviceScope.launch {
            connectToOrchestrator()
            startHeartbeat()
        }
    }

    private fun createNotificationChannel() {
        val channel = NotificationChannel(
            CHANNEL_ID,
            "JARVIS Agent Service",
            NotificationManager.IMPORTANCE_LOW
        ).apply {
            description = "Keeps JARVIS Agent running in background"
            setShowBadge(false)
        }
        
        val notificationManager = getSystemService(NotificationManager::class.java)
        notificationManager.createNotificationChannel(channel)
    }

    private fun createNotification(status: String): Notification {
        val intent = Intent(this, MainActivity::class.java)
        val pendingIntent = PendingIntent.getActivity(
            this, 0, intent,
            PendingIntent.FLAG_IMMUTABLE
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("JARVIS Agent")
            .setContentText(status)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .build()
    }

    private suspend fun connectToOrchestrator() {
        webSocketClient.connect()
    }

    private suspend fun startHeartbeat() {
        while (isActive) {
            webSocketClient.sendHeartbeat()
            delay(BuildConfig.HEARTBEAT_INTERVAL_MS)
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        serviceScope.cancel()
        webSocketClient.disconnect()
        super.onDestroy()
    }
}
```

#### 2. WebSocketClient.kt (TOP PRIORITY)
```kotlin
package com.jarvis.agent.network

import okhttp3.*
import okhttp3.WebSocket
import kotlinx.coroutines.*
import java.security.cert.X509Certificate
import javax.net.ssl.*

class WebSocketClient(private val context: Context) {
    private var webSocket: WebSocket? = null
    private val client: OkHttpClient by lazy { createOkHttpClient() }
    
    private fun createOkHttpClient(): OkHttpClient {
        val keyStore = KeystoreManager.loadKeyStore(context)
        val trustManager = createTrustManager(keyStore)
        val keyManager = createKeyManager(keyStore)
        
        val sslContext = SSLContext.getInstance("TLS").apply {
            init(arrayOf(keyManager), arrayOf(trustManager), null)
        }
        
        return OkHttpClient.Builder()
            .sslSocketFactory(sslContext.socketFactory, trustManager)
            .hostnameVerifier { hostname, session -> true } // TODO: Proper verification
            .pingInterval(30, TimeUnit.SECONDS)
            .retryOnConnectionFailure(true)
            .build()
    }
    
    suspend fun connect() {
        val url = PreferencesManager.getOrchestratorUrl(context)
        val request = Request.Builder()
            .url(url)
            .build()
            
        webSocket = client.newWebSocket(request, createWebSocketListener())
    }
    
    private fun createWebSocketListener() = object : WebSocketListener() {
        override fun onOpen(webSocket: WebSocket, response: Response) {
            Log.d(TAG, "WebSocket connected")
            // Send device registration
        }
        
        override fun onMessage(webSocket: WebSocket, text: String) {
            handleMessage(text)
        }
        
        override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
            Log.e(TAG, "WebSocket error", t)
            scheduleReconnect()
        }
    }
    
    private fun handleMessage(text: String) {
        // Parse JSON and dispatch to CommandDispatcher
    }
    
    suspend fun sendHeartbeat() {
        val message = createHeartbeatMessage()
        webSocket?.send(message)
    }
}
```

#### 3. PairingActivity.kt (TOP PRIORITY)
```kotlin
package com.jarvis.agent.ui

import android.os.Bundle
import androidx.appcompat.app.AppCompatActivity
import com.google.zxing.integration.android.IntentIntegrator
import kotlinx.coroutines.*

class PairingActivity : AppCompatActivity() {
    private val scope = CoroutineScope(Dispatchers.Main + SupervisorJob())
    
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_pairing)
        
        startQRScanner()
    }
    
    private fun startQRScanner() {
        IntentIntegrator(this).apply {
            setPrompt("Scan QR code from JARVIS Dashboard")
            setBeepEnabled(true)
            setOrientationLocked(true)
            initiateScan()
        }
    }
    
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        val result = IntentIntegrator.parseActivityResult(requestCode, resultCode, data)
        if (result != null && result.contents != null) {
            scope.launch {
                pairDevice(result.contents)
            }
        } else {
            super.onActivityResult(requestCode, resultCode, data)
        }
    }
    
    private suspend fun pairDevice(qrData: String) {
        withContext(Dispatchers.IO) {
            // 1. Parse QR data (orchestrator URL + pairing code)
            // 2. Generate device ID + keypair
            // 3. Create CSR
            // 4. Send pairing request
            // 5. Receive certificate
            // 6. Store in Keystore
            // 7. Start MainService
        }
    }
}
```

#### 4. KeystoreManager.kt (TOP PRIORITY)
```kotlin
package com.jarvis.agent.storage

import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import java.security.*
import java.security.cert.X509Certificate

object KeystoreManager {
    private const val KEYSTORE_PROVIDER = "AndroidKeyStore"
    private const val KEY_ALIAS = "jarvis_device_key"
    
    fun generateKeyPair(context: Context): KeyPair {
        val keyPairGenerator = KeyPairGenerator.getInstance(
            KeyProperties.KEY_ALGORITHM_RSA,
            KEYSTORE_PROVIDER
        )
        
        val spec = KeyGenParameterSpec.Builder(
            KEY_ALIAS,
            KeyProperties.PURPOSE_SIGN or KeyProperties.PURPOSE_VERIFY
        ).apply {
            setKeySize(2048)
            setDigests(KeyProperties.DIGEST_SHA256)
            setSignaturePaddings(KeyProperties.SIGNATURE_PADDING_RSA_PKCS1)
            setUserAuthenticationRequired(false) // TODO: Consider biometric
        }.build()
        
        keyPairGenerator.initialize(spec)
        return keyPairGenerator.generateKeyPair()
    }
    
    fun storeCertificate(cert: X509Certificate) {
        val keyStore = KeyStore.getInstance(KEYSTORE_PROVIDER)
        keyStore.load(null)
        keyStore.setCertificateEntry("jarvis_cert", cert)
    }
    
    fun getCertificate(): X509Certificate? {
        val keyStore = KeyStore.getInstance(KEYSTORE_PROVIDER)
        keyStore.load(null)
        return keyStore.getCertificate("jarvis_cert") as? X509Certificate
    }
}
```

#### 5. CommandDispatcher.kt (TOP PRIORITY)
```kotlin
package com.jarvis.agent.command

import android.content.Context
import kotlinx.coroutines.*

class CommandDispatcher(private val context: Context) {
    private val handlers = mapOf(
        "screenshot" to ScreenshotHandler(context),
        "camera_stream" to CameraHandler(context),
        "location" to LocationHandler(context),
        "clipboard" to ClipboardHandler(context),
        "notification" to NotificationHandler(context),
        "audio_record" to AudioHandler(context),
        "app_list" to AppListHandler(context),
        "app_launch" to AppLaunchHandler(context),
        "shell" to ShellHandler(context)
    )
    
    suspend fun dispatch(command: Command): CommandResult {
        return withContext(Dispatchers.IO) {
            // 1. Validate nonce (prevent replay attacks)
            if (!validateNonce(command.nonce)) {
                return@withContext CommandResult.error("Invalid nonce")
            }
            
            // 2. Rate limit check
            if (!checkRateLimit(command.type)) {
                return@withContext CommandResult.error("Rate limit exceeded")
            }
            
            // 3. Permission check
            if (!hasPermission(command.type)) {
                return@withContext CommandResult.error("Missing permission")
            }
            
            // 4. Execute handler
            val handler = handlers[command.type]
                ?: return@withContext CommandResult.error("Unknown command")
                
            try {
                handler.execute(command.args)
            } catch (e: Exception) {
                CommandResult.error(e.message ?: "Execution failed")
            }
        }
    }
}
```

### Priority 2: Command Handlers (9 files)

Each handler follows this pattern:

```kotlin
package com.jarvis.agent.command.handlers

interface CommandHandler {
    suspend fun execute(args: Map<String, Any>): CommandResult
}

class ScreenshotHandler(private val context: Context) : CommandHandler {
    override suspend fun execute(args: Map<String, Any>): CommandResult {
        // Use MediaProjection API to capture screenshot
        // Save to internal storage
        // Return file path or base64 data
    }
}

// Similar structure for:
// - CameraHandler (WebRTC stream)
// - LocationHandler (FusedLocationProvider)
// - ClipboardHandler (ClipboardManager)
// - NotificationHandler (NotificationManager)
// - AudioHandler (MediaRecorder)
// - AppListHandler (PackageManager)
// - AppLaunchHandler (Intent)
// - ShellHandler (ProcessBuilder with confirmation)
```

### Priority 3: Database & Storage

```kotlin
// AppDatabase.kt
@Database(entities = [QueuedCommand::class, AuditEntry::class], version = 1)
abstract class AppDatabase : RoomDatabase() {
    abstract fun commandQueueDao(): CommandQueueDao
    abstract fun auditDao(): AuditDao
}

// PreferencesManager.kt
object PreferencesManager {
    fun getOrchestratorUrl(context: Context): String
    fun setOrchestratorUrl(context: Context, url: String)
    fun getDeviceId(context: Context): String
    fun isPaired(context: Context): Boolean
}
```

### Priority 4: UI Activities

```kotlin
// MainActivity.kt - Dashboard with:
// - Connection status
// - Last command timestamp
// - Battery usage
// - Settings button
// - Unpair button

// SettingsActivity.kt:
// - Orchestrator URL
// - Device ID display
// - Certificate info
// - Permission status
// - Battery optimization status
```

## 🏗️ Implementation Steps (Recommended Order)

### Day 1: Core Infrastructure
1. ✅ Create build.gradle files
2. ✅ Create AndroidManifest.xml
3. ⏳ JarvisApplication.kt (init)
4. ⏳ MainService.kt (foreground service)
5. ⏳ KeystoreManager.kt (certificate storage)
6. ⏳ PreferencesManager.kt (settings)

### Day 2: Networking
7. ⏳ WebSocketClient.kt (mTLS connection)
8. ⏳ CertificateManager.kt (certificate handling)
9. ⏳ Message models (Command, Device, etc.)
10. ⏳ CommandDispatcher.kt (routing)

### Day 3: Pairing & UI
11. ⏳ PairingActivity.kt (QR scan)
12. ⏳ MainActivity.kt (dashboard)
13. ⏳ Layouts (XML files)
14. ⏳ Styles & resources

### Day 4-5: Command Handlers
15. ⏳ ScreenshotHandler
16. ⏳ LocationHandler
17. ⏳ ClipboardHandler
18. ⏳ NotificationHandler
19. ⏳ AppListHandler
20. ⏳ AppLaunchHandler

### Day 6: Advanced Features
21. ⏳ CameraHandler (WebRTC)
22. ⏳ WebRTCManager
23. ⏳ AudioHandler
24. ⏳ ShellHandler (with confirmation)

### Day 7: Storage & Offline
25. ⏳ AppDatabase (Room)
26. ⏳ Offline command queue
27. ⏳ Audit cache
28. ⏳ BootReceiver (auto-start)

### Day 8: Testing
29. ⏳ Unit tests
30. ⏳ Integration tests
31. ⏳ E2E pairing test
32. ⏳ APK build & signing

## 🚀 Build & Run Instructions

### 1. Prerequisites
```bash
# Install Android Studio
# Download from: https://developer.android.com/studio

# Install Android SDK 34
# In Android Studio: Tools → SDK Manager → Android 14.0 (API 34)

# Install Kotlin plugin (bundled with Android Studio)
```

### 2. Import Project
```bash
# Open Android Studio
# File → Open → Select android-agent folder
# Sync Gradle (will download dependencies)
```

### 3. Build APK
```bash
# Debug build (unsigned)
./gradlew assembleDebug

# Release build (signed - requires keystore)
./gradlew assembleRelease

# Output: app/build/outputs/apk/
```

### 4. Install on Device
```bash
# Enable USB debugging on Android device:
# Settings → About Phone → Tap "Build Number" 7 times
# Settings → Developer Options → Enable USB Debugging

# Connect device via USB
adb devices

# Install APK
adb install app/build/outputs/apk/debug/app-debug.apk
```

### 5. Grant Permissions
```bash
# Camera
adb shell pm grant com.jarvis.agent android.permission.CAMERA

# Location
adb shell pm grant com.jarvis.agent android.permission.ACCESS_FINE_LOCATION
adb shell pm grant com.jarvis.agent android.permission.ACCESS_COARSE_LOCATION

# Microphone
adb shell pm grant com.jarvis.agent android.permission.RECORD_AUDIO

# Notifications (Android 13+)
adb shell pm grant com.jarvis.agent android.permission.POST_NOTIFICATIONS

# Disable battery optimization
adb shell dumpsys deviceidle whitelist +com.jarvis.agent
```

### 6. Test Pairing
```bash
# 1. Start orchestrator (Phase 1)
cd ../orchestrator
node server.js

# 2. Start dashboard (Phase 2)
cd ../dashboard
npm run dev:electron

# 3. Open JARVIS Agent app on Android
# 4. Tap "Pair Device"
# 5. Scan QR code from dashboard
# 6. Verify "Pairing Successful"
# 7. Check dashboard - device should appear
```

## 📝 Testing Checklist

### Pairing Flow
- [ ] QR code scans successfully
- [ ] Device ID generated and stored
- [ ] Certificate received and stored in Keystore
- [ ] WebSocket connection established
- [ ] Device appears in dashboard
- [ ] Heartbeat messages sent every 30 seconds

### Command Execution
- [ ] Screenshot command works
- [ ] Location command returns coordinates
- [ ] Clipboard command returns content
- [ ] Notification command shows notification
- [ ] App list command returns installed apps

### WebRTC Streaming
- [ ] Camera permission granted
- [ ] WebRTC connection established
- [ ] Video stream visible in dashboard
- [ ] Stream stops cleanly

### Offline Queue
- [ ] Commands queued when offline
- [ ] Commands executed when reconnected
- [ ] Queue persists across app restarts

### Battery & Performance
- [ ] Service survives in background
- [ ] Service restarts after device boot
- [ ] Battery drain <2%/hour (idle)
- [ ] No ANR (Application Not Responding)
- [ ] No memory leaks (test with Android Profiler)

## 🎯 Next Steps After Implementation

1. **Complete all 30+ Kotlin files** (use the patterns above)
2. **Test E2E flow** with real orchestrator + dashboard
3. **Build release APK** with signing
4. **Document APK distribution** (sideload instructions)
5. **Create Phase 4 plan** (iOS agent or hardening)

## 📚 Resources

- **Android Keystore**: https://developer.android.com/training/articles/keystore
- **Foreground Services**: https://developer.android.com/guide/components/foreground-services
- **OkHttp WebSocket**: https://square.github.io/okhttp/4.x/okhttp/okhttp3/-web-socket/
- **WebRTC Android**: https://webrtc.github.io/webrtc-org/native-code/android/
- **Room Database**: https://developer.android.com/training/data-storage/room
- **CameraX**: https://developer.android.com/training/camerax

---

**Status**: 🟡 Phase 3 Scaffold Complete - Ready for implementation  
**Next**: Implement the 5 critical files above to get a working agent  
**Time Estimate**: 2-3 days for MVP, 7-8 days for full implementation
