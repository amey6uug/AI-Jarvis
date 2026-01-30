#!/usr/bin/env pwsh
# Simple PowerShell build script (ASCII-only) to assemble the APK using the Gradle wrapper.
# Usage: .\build-apk.ps1 [debug|release]

param(
    [ValidateSet('debug','release')]
    [string]$BuildType = 'debug'
)

$ErrorActionPreference = 'Stop'

Write-Host 'Jarvis Android Agent - Build Script'

# Ensure we are in project root
if (-not (Test-Path '.\app\build.gradle')) {
    Write-Host 'Error: must run from android-agent root directory' -ForegroundColor Red
    Write-Host "Current dir: $PWD"
    exit 1
}

# Check Java (simplified check)
$javaCmd = Get-Command java -ErrorAction SilentlyContinue
if ($null -eq $javaCmd) {
    Write-Host 'Error: Java not found in PATH. Install JDK 17+' -ForegroundColor Red
    exit 1
}
$ErrorActionPreference = 'Continue'
$jav = (& java -version 2>&1)[0]
$ErrorActionPreference = 'Stop'
Write-Host ('Java found: {0}' -f $jav) -ForegroundColor Green

# Determine gradle task
$gradleTask = if ($BuildType -eq 'release') { 'assembleRelease' } else { 'assembleDebug' }

# Ensure gradle wrapper jar exists; try to download if missing
if (-not (Test-Path '.\gradle\wrapper\gradle-wrapper.jar')) {
    Write-Host 'Gradle wrapper jar missing; attempting to download...'
    New-Item -ItemType Directory -Path '.\gradle\wrapper' -Force | Out-Null
    $wrapperUrl = 'https://services.gradle.org/distributions/gradle-8.1.1-bin.zip'
    # We will not attempt to download the distribution ZIP here; rely on gradlew to download. Ensure gradlew exists.
    if (-not (Test-Path '.\gradlew.bat')) {
        Write-Host 'Warning: gradlew.bat not found. Creating a minimal wrapper script to call installed Gradle if available.' -ForegroundColor Yellow
        New-Item -ItemType File -Path '.\gradlew.bat' -Force -Value '@echo off`ngradle %*' | Out-Null
    }
}

Write-Host ('Building task: {0}' -f $gradleTask)

# Run gradlew
try {
    & .\gradlew.bat clean $gradleTask --stacktrace
    if ($LASTEXITCODE -ne 0) { throw 'Gradle build failed' }
} catch {
    Write-Host 'Build failed:' -ForegroundColor Red
    Write-Host "$_"
    exit 1
}

# Show APK path
$apkPath = if ($BuildType -eq 'release') { '.\app\build\outputs\apk\release\app-release-unsigned.apk' } else { '.\app\build\outputs\apk\debug\app-debug.apk' }
if (Test-Path $apkPath) {
    $sizeMB = (Get-Item $apkPath).Length / 1MB
    Write-Host ('APK produced: {0} ({1:N2} MB)' -f $apkPath, $sizeMB)
} else {
    Write-Host 'Warning: APK not found at expected location' -ForegroundColor Yellow
}

Write-Host 'Build complete.' -ForegroundColor Green
