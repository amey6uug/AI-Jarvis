package com.jarvisagent.handlers

import android.app.*
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.media.MediaRecorder
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.util.Log
import androidx.core.app.NotificationCompat
import com.jarvisagent.CommandResult
import com.jarvisagent.R
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import android.util.Base64

/**
 * NotificationHandler - Send system notifications
 */
object NotificationHandler {
    private const val TAG = "NotificationHandler"
    private const val CHANNEL_ID = "jarvis_commands"
    private var notificationId = 1000

    fun execute(ctx: Context, args: JSONObject?): CommandResult {
        return try {
            val title = args?.getString("title") ?: "Jarvis"
            val message = args?.getString("message") 
                ?: return CommandResult(false, "Missing 'message' argument")
            
            createNotificationChannel(ctx)
            
            val notification = NotificationCompat.Builder(ctx, CHANNEL_ID)
                .setContentTitle(title)
                .setContentText(message)
                .setSmallIcon(R.drawable.ic_agent)
                .setPriority(NotificationCompat.PRIORITY_DEFAULT)
                .setAutoCancel(true)
                .build()
            
            val manager = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            manager.notify(notificationId++, notification)
            
            Log.i(TAG, "Notification sent: $title - $message")
            CommandResult(true, "Notification sent")
        } catch (e: Exception) {
            Log.e(TAG, "Error sending notification", e)
            CommandResult(false, "Error: ${e.message}")
        }
    }

    private fun createNotificationChannel(ctx: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Jarvis Commands",
                NotificationManager.IMPORTANCE_DEFAULT
            )
            val manager = ctx.getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
    }
}

/**
 * ScreenshotHandler - Capture device screenshot
 * Note: Requires MediaProjection permission from user
 */
object ScreenshotHandler {
    private const val TAG = "ScreenshotHandler"

    fun execute(ctx: Context, args: JSONObject?): CommandResult {
        return try {
            // TODO: Implement screenshot using MediaProjection API
            // This requires:
            // 1. Request MEDIA_PROJECTION permission
            // 2. Create MediaProjection
            // 3. Create VirtualDisplay
            // 4. Capture to Bitmap
            // 5. Encode to Base64 or save to file
            
            // For now, return placeholder
            CommandResult(false, "Screenshot requires MediaProjection setup - not implemented yet")
        } catch (e: Exception) {
            Log.e(TAG, "Error taking screenshot", e)
            CommandResult(false, "Error: ${e.message}")
        }
    }
}

/**
 * CameraHandler - Stream camera feed via WebRTC
 */
object CameraHandler {
    private const val TAG = "CameraHandler"

    fun execute(ctx: Context, args: JSONObject?): CommandResult {
        return try {
            val action = args?.getString("action") ?: "start"
            
            when (action) {
                "start" -> {
                    // TODO: Implement WebRTC camera streaming
                    // This requires:
                    // 1. Initialize WebRTC PeerConnection
                    // 2. Create camera capture
                    // 3. Add video track
                    // 4. Send offer/answer via WebSocket
                    CommandResult(false, "Camera streaming not implemented yet")
                }
                "stop" -> {
                    CommandResult(true, "Camera stopped")
                }
                else -> CommandResult(false, "Unknown camera action: $action")
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error with camera", e)
            CommandResult(false, "Error: ${e.message}")
        }
    }
}

/**
 * LocationHandler - Get device GPS location
 */
object LocationHandler {
    private const val TAG = "LocationHandler"

    fun execute(ctx: Context, args: JSONObject?): CommandResult {
        return try {
            // TODO: Implement location using FusedLocationProviderClient
            // This requires:
            // 1. Check ACCESS_FINE_LOCATION permission
            // 2. Request last known location
            // 3. Return lat/lng coordinates
            
            CommandResult(false, "Location not implemented yet - needs permission handling")
        } catch (e: Exception) {
            Log.e(TAG, "Error getting location", e)
            CommandResult(false, "Error: ${e.message}")
        }
    }
}

/**
 * ClipboardHandler - Get/set clipboard content
 */
object ClipboardHandler {
    private const val TAG = "ClipboardHandler"

    fun executeGet(ctx: Context, args: JSONObject?): CommandResult {
        return try {
            val clipboard = ctx.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            val clip = clipboard.primaryClip
            
            if (clip == null || clip.itemCount == 0) {
                return CommandResult(true, "", data = "")
            }
            
            val text = clip.getItemAt(0).text?.toString() ?: ""
            Log.i(TAG, "Clipboard content retrieved: ${text.take(50)}...")
            
            CommandResult(true, "Clipboard retrieved", data = text)
        } catch (e: Exception) {
            Log.e(TAG, "Error getting clipboard", e)
            CommandResult(false, "Error: ${e.message}")
        }
    }

    fun executeSet(ctx: Context, args: JSONObject?): CommandResult {
        return try {
            val text = args?.getString("text")
                ?: return CommandResult(false, "Missing 'text' argument")
            
            val clipboard = ctx.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            val clip = ClipData.newPlainText("jarvis", text)
            clipboard.setPrimaryClip(clip)
            
            Log.i(TAG, "Clipboard content set: ${text.take(50)}...")
            CommandResult(true, "Clipboard updated")
        } catch (e: Exception) {
            Log.e(TAG, "Error setting clipboard", e)
            CommandResult(false, "Error: ${e.message}")
        }
    }
}

/**
 * AudioHandler - Record audio
 */
object AudioHandler {
    private const val TAG = "AudioHandler"

    fun execute(ctx: Context, args: JSONObject?): CommandResult {
        return try {
            // TODO: Implement audio recording using MediaRecorder
            // This requires:
            // 1. Check RECORD_AUDIO permission
            // 2. Create MediaRecorder
            // 3. Record to file
            // 4. Return audio file or Base64
            
            CommandResult(false, "Audio recording not implemented yet")
        } catch (e: Exception) {
            Log.e(TAG, "Error recording audio", e)
            CommandResult(false, "Error: ${e.message}")
        }
    }
}

/**
 * AppListHandler - List installed applications
 */
object AppListHandler {
    private const val TAG = "AppListHandler"

    fun execute(ctx: Context, args: JSONObject?): CommandResult {
        return try {
            val pm = ctx.packageManager
            val apps = pm.getInstalledApplications(PackageManager.GET_META_DATA)
            
            val appList = JSONArray()
            for (app in apps) {
                val appInfo = JSONObject().apply {
                    put("packageName", app.packageName)
                    put("name", app.loadLabel(pm).toString())
                    put("enabled", app.enabled)
                    put("system", (app.flags and android.content.pm.ApplicationInfo.FLAG_SYSTEM) != 0)
                }
                appList.put(appInfo)
            }
            
            Log.i(TAG, "App list retrieved: ${appList.length()} apps")
            CommandResult(true, "App list retrieved", data = appList.toString())
        } catch (e: Exception) {
            Log.e(TAG, "Error listing apps", e)
            CommandResult(false, "Error: ${e.message}")
        }
    }
}

/**
 * AppLaunchHandler - Launch application by package name
 */
object AppLaunchHandler {
    private const val TAG = "AppLaunchHandler"

    fun execute(ctx: Context, args: JSONObject?): CommandResult {
        return try {
            val packageName = args?.getString("packageName")
                ?: return CommandResult(false, "Missing 'packageName' argument")
            
            val pm = ctx.packageManager
            val intent = pm.getLaunchIntentForPackage(packageName)
            
            if (intent == null) {
                return CommandResult(false, "App not found or not launchable: $packageName")
            }
            
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            ctx.startActivity(intent)
            
            Log.i(TAG, "App launched: $packageName")
            CommandResult(true, "App launched: $packageName")
        } catch (e: Exception) {
            Log.e(TAG, "Error launching app", e)
            CommandResult(false, "Error: ${e.message}")
        }
    }
}
