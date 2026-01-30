#!/usr/bin/env bash
# Bash Build Script for Jarvis Android Agent
# Usage: ./build-apk.sh [debug|release]

set -e

BUILD_TYPE="${1:-debug}"

# Validate build type
if [[ "$BUILD_TYPE" != "debug" && "$BUILD_TYPE" != "release" ]]; then
    echo "❌ Error: Invalid build type '$BUILD_TYPE'"
    echo "Usage: $0 [debug|release]"
    exit 1
fi

echo "=== Jarvis Android Agent Build Script ==="
echo ""

# Check if running from correct directory
if [[ ! -f "app/build.gradle" ]]; then
    echo "❌ Error: Must run from android-agent root directory"
    echo "Current directory: $PWD"
    exit 1
fi

# Check for Java/JDK
echo "🔍 Checking Java installation..."
if command -v java &> /dev/null; then
    JAVA_VERSION=$(java -version 2>&1 | head -n 1)
    echo "✅ Java found: $JAVA_VERSION"
    
    if [[ -n "$JAVA_HOME" ]]; then
        echo "   JAVA_HOME: $JAVA_HOME"
    else
        echo "⚠️  Warning: JAVA_HOME not set (may cause issues)"
    fi
else
    echo "❌ Error: Java not found in PATH"
    echo ""
    echo "Please install JDK 17 or higher:"
    echo "  • Ubuntu/Debian: sudo apt install openjdk-17-jdk"
    echo "  • macOS: brew install openjdk@17"
    echo "  • Or download: https://adoptium.net/"
    exit 1
fi

# Check for Android SDK
if [[ -n "$ANDROID_HOME" ]] || [[ -n "$ANDROID_SDK_ROOT" ]]; then
    echo "✅ Android SDK found: ${ANDROID_HOME:-$ANDROID_SDK_ROOT}"
else
    echo "⚠️  Warning: ANDROID_HOME not set (SDK not detected)"
    echo "   Build will continue but some features may be limited"
fi

echo ""

# Download Gradle wrapper if missing
if [[ ! -f "gradle/wrapper/gradle-wrapper.jar" ]]; then
    echo "📦 Gradle wrapper missing, downloading..."
    
    mkdir -p gradle/wrapper
    curl -L -o gradle/wrapper/gradle-wrapper.jar \
        https://raw.githubusercontent.com/gradle/gradle/master/gradle/wrapper/gradle-wrapper.jar
    
    if [[ $? -eq 0 ]]; then
        echo "✅ Gradle wrapper downloaded"
    else
        echo "❌ Failed to download Gradle wrapper"
        exit 1
    fi
fi

# Make gradlew executable
chmod +x ./gradlew

echo ""
echo "🔨 Building $BUILD_TYPE APK..."
echo ""

# Determine Gradle task
if [[ "$BUILD_TYPE" == "release" ]]; then
    GRADLE_TASK="assembleRelease"
    APK_PATH="app/build/outputs/apk/release/app-release-unsigned.apk"
else
    GRADLE_TASK="assembleDebug"
    APK_PATH="app/build/outputs/apk/debug/app-debug.apk"
fi

# Run Gradle build
if ./gradlew clean $GRADLE_TASK --stacktrace; then
    echo ""
    echo "✅ Build successful!"
    echo ""
    
    # Check if APK exists
    if [[ -f "$APK_PATH" ]]; then
        APK_SIZE=$(du -h "$APK_PATH" | cut -f1)
        echo "📦 APK Location: $APK_PATH"
        echo "📊 APK Size: $APK_SIZE"
        echo ""
        echo "Next steps:"
        echo "  1. Install: adb install -r \"$APK_PATH\""
        echo "  2. Launch:  adb shell monkey -p com.jarvisagent -c android.intent.category.LAUNCHER 1"
        echo "  3. Or use:  ./adb-install.sh"
    else
        echo "⚠️  APK not found at expected location"
    fi
else
    echo ""
    echo "❌ Build failed!"
    exit 1
fi

echo ""
echo "=== Build Complete ==="
