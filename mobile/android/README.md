# Android Agent for Jarvis Next Gen AI

This is a basic Android agent that connects to the Jarvis orchestrator.

## Features

- WebSocket connection to orchestrator
- JWT authentication
- Heartbeat monitoring
- Basic command execution:
  - Open app by package name
  - Get battery status
  - Set volume
  - Show notifications

## Setup

### Prerequisites

- Android Studio
- Android SDK 24+ (Android 7.0+)
- Kotlin plugin

### Installation

1. Open this project in Android Studio
2. Update `local.properties` with your SDK path
3. Build the project: `Build > Make Project`
4. Install on device/emulator: `Run > Run 'app'`

### Configuration

Edit `app/src/main/assets/config.json`:

```json
{
  "orchestrator_url": "ws://YOUR_PC_IP:3000",
  "device_id": "my-android",
  "device_token": "YOUR_DEVICE_TOKEN_HERE"
}
```

**Important:** Use your computer's IP address, not `localhost` (e.g., `ws://192.168.1.100:3000`)

## Generating Device Token

On your computer:

```bash
cd orchestrator
node scripts/generate-token.js my-android app_launch,system_info,audio_control,notifications
```

Copy the token to the Android app config.

## Permissions

Add to `AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.BATTERY_STATS" />
<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
```

## Architecture

```
MainActivity
  ├─ WebSocketClient (connection management)
  ├─ CommandExecutor (execute commands)
  └─ HeartbeatService (background heartbeat)
```

## Supported Commands

- `open_app` - Open app by package name
- `get_battery` - Get battery status
- `set_volume` - Set device volume
- `send_notification` - Show notification

## Security

- All commands are validated
- Requires authentication token
- Runs in foreground service
- Limited capabilities by default

## Development Status

⚠️ **Basic Implementation** - This is a minimal Android agent. Production use requires:
- Better error handling
- Persistent connection management
- More commands
- UI for configuration
- Background service optimization
- Battery optimization handling

## Contributing

This is a personal project. Feel free to fork and extend.

## License

MIT License

---

**Note:** Full Android implementation is beyond the scope of this initial setup. This directory provides the structure and guidance for building the Android agent.

## Quick Build Commands

```bash
# Build debug APK
./gradlew assembleDebug

# Install on connected device
./gradlew installDebug

# Run tests
./gradlew test

# Generate signed APK
./gradlew assembleRelease
```

## Debugging

Enable USB debugging on your Android device:
1. Settings > About Phone
2. Tap "Build Number" 7 times
3. Settings > Developer Options
4. Enable "USB Debugging"

Connect device and check:
```bash
adb devices
```

View logs:
```bash
adb logcat | grep Jarvis
```

---

For the complete implementation, you would need to create:
- `app/src/main/java/com/jarvis/agent/MainActivity.kt`
- `app/src/main/java/com/jarvis/agent/WebSocketClient.kt`
- `app/src/main/java/com/jarvis/agent/CommandExecutor.kt`
- `app/src/main/java/com/jarvis/agent/HeartbeatService.kt`
- `app/src/main/AndroidManifest.xml`
- `app/build.gradle`
- `build.gradle`

This is left as an exercise for Android developers or can be implemented in a follow-up phase.
