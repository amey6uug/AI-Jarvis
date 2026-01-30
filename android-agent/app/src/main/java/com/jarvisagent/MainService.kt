package com.jarvisagent

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.os.Build
import android.os.IBinder
import android.util.Log
import androidx.core.app.NotificationCompat
import kotlinx.coroutines.*

/**
 * MainService - Foreground service that maintains WebSocket connection
 * Survives app closure, network changes, and device reboots
 */
class MainService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private lateinit var wsClient: WebSocketClient
    private lateinit var keystore: KeystoreManager
    private var isConnected = false

    override fun onCreate() {
        super.onCreate()
        Log.d(TAG, "MainService onCreate")
        
        createNotificationChannel()
        startForeground(NOTIF_ID, buildNotification("Starting Jarvis Agent..."))

        // Initialize managers
        keystore = KeystoreManager(applicationContext)
        keystore.ensureKeyPair()

        // Check if paired
        if (!keystore.isPaired()) {
            Log.w(TAG, "Device not paired yet - waiting for pairing")
            updateNotification("Not paired - scan QR code to pair")
            return
        }

        // Initialize WebSocket client
        wsClient = WebSocketClient(
            ctx = applicationContext,
            keystoreMgr = keystore,
            onMessage = ::onMessageReceived,
            onConnectionState = ::onConnectionState
        )

        // Connect
        scope.launch {
            try {
                wsClient.connect()
                // Start heartbeat loop
                wsClient.heartbeatLoop()
            } catch (e: Exception) {
                Log.e(TAG, "Error connecting", e)
                updateNotification("Connection error: ${e.message}")
            }
        }
    }

    private fun onMessageReceived(payload: String) {
        Log.d(TAG, "Message received: $payload")
        scope.launch {
            try {
                CommandDispatcher.handle(applicationContext, wsClient, payload)
            } catch (e: Exception) {
                Log.e(TAG, "Error handling command", e)
            }
        }
    }

    private fun onConnectionState(connected: Boolean) {
        isConnected = connected
        val msg = if (connected) {
            "Connected to orchestrator"
        } else {
            "Disconnected - reconnecting..."
        }
        Log.i(TAG, "Connection state: $msg")
        updateNotification(msg)
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Jarvis Agent Service",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Keeps Jarvis Agent running in background"
                setShowBadge(false)
            }
            
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(text: String): Notification {
        // Intent to open app when notification clicked
        val intent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
        }
        val pendingIntent = PendingIntent.getActivity(
            this, 0, intent,
            PendingIntent.FLAG_IMMUTABLE
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Jarvis Agent")
            .setContentText(text)
            .setSmallIcon(R.drawable.ic_agent)
            .setOngoing(true)
            .setContentIntent(pendingIntent)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .build()
    }

    private fun updateNotification(text: String) {
        val notification = buildNotification(text)
        val manager = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
        manager.notify(NOTIF_ID, notification)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        Log.d(TAG, "MainService onStartCommand")
        return START_STICKY // Restart if killed by system
    }

    override fun onDestroy() {
        Log.d(TAG, "MainService onDestroy")
        scope.cancel()
        if (::wsClient.isInitialized) {
            wsClient.close()
        }
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    companion object {
        private const val TAG = "MainService"
        const val CHANNEL_ID = "jarvis_agent_channel"
        const val NOTIF_ID = 0xB33F
    }
}
