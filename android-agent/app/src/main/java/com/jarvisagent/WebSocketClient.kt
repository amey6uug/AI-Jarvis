package com.jarvisagent

import android.content.Context
import android.util.Log
import kotlinx.coroutines.delay
import okhttp3.*
import okio.ByteString
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.security.KeyStore
import java.security.cert.CertificateFactory
import java.security.cert.X509Certificate
import java.util.concurrent.TimeUnit
import javax.net.ssl.*

/**
 * WebSocketClient - mTLS WebSocket with auto-reconnect and certificate pinning
 * Handles connection lifecycle, heartbeat, and message routing
 */
class WebSocketClient(
    private val ctx: Context,
    private val keystoreMgr: KeystoreManager,
    private val onMessage: (String) -> Unit,
    private val onConnectionState: (Boolean) -> Unit
) {
    private val client: OkHttpClient
    private var ws: WebSocket? = null
    
    @Volatile 
    private var closed = false
    
    @Volatile
    private var reconnecting = false
    
    private var backoffMs = INITIAL_BACKOFF_MS

    init {
        client = buildClient()
    }

    /**
     * Build OkHttp client with mTLS and certificate pinning
     */
    private fun buildClient(): OkHttpClient {
        try {
            val sslContext = SSLContext.getInstance("TLS")
            
            // Load client certificate for mTLS
            val keyManager = keystoreMgr.loadKeyManager()
            
            // Load trusted CA and pin server certificate
            val trustManager = keystoreMgr.loadTrustManager()
            
            sslContext.init(arrayOf(keyManager), arrayOf<TrustManager>(trustManager), null)
            
            return OkHttpClient.Builder()
                .sslSocketFactory(sslContext.socketFactory, trustManager)
                .hostnameVerifier { hostname, session -> 
                    keystoreMgr.verifyServerFingerprint(session)
                }
                .connectTimeout(15, TimeUnit.SECONDS)
                .readTimeout(30, TimeUnit.SECONDS)
                .writeTimeout(30, TimeUnit.SECONDS)
                .pingInterval(25, TimeUnit.SECONDS) // Keep-alive
                .retryOnConnectionFailure(true)
                .build()
        } catch (e: Exception) {
            Log.e(TAG, "Error building OkHttp client", e)
            throw e
        }
    }

    /**
     * Connect to WebSocket server
     */
    fun connect(url: String = keystoreMgr.getConfiguredUrl()) {
        if (closed) return
        
        Log.i(TAG, "Connecting to: $url")
        
        val request = Request.Builder()
            .url(url)
            .build()
        
        ws = client.newWebSocket(request, object : WebSocketListener() {
            override fun onOpen(webSocket: WebSocket, response: Response) {
                Log.i(TAG, "WebSocket connected")
                reconnecting = false
                backoffMs = INITIAL_BACKOFF_MS
                onConnectionState(true)
                
                // Send hello message
                sendHello(webSocket)
            }
            
            override fun onMessage(webSocket: WebSocket, text: String) {
                Log.d(TAG, "Message received: ${text.take(100)}")
                onMessage(text)
            }
            
            override fun onMessage(webSocket: WebSocket, bytes: ByteString) {
                onMessage(bytes.utf8())
            }
            
            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                Log.e(TAG, "WebSocket failure: ${t.message}", t)
                onConnectionState(false)
                scheduleReconnect()
            }
            
            override fun onClosed(webSocket: WebSocket, code: Int, reason: String) {
                Log.i(TAG, "WebSocket closed: $code - $reason")
                onConnectionState(false)
                if (!closed) {
                    scheduleReconnect()
                }
            }
            
            override fun onClosing(webSocket: WebSocket, code: Int, reason: String) {
                Log.i(TAG, "WebSocket closing: $code - $reason")
                webSocket.close(1000, null)
            }
        })
    }

    /**
     * Send hello message with device info
     */
    private fun sendHello(webSocket: WebSocket) {
        try {
            val hello = JSONObject().apply {
                put("type", "hello")
                put("deviceId", keystoreMgr.deviceId())
                put("capabilities", keystoreMgr.capabilitiesJson())
                put("timestamp", System.currentTimeMillis())
                put("platform", "android")
                put("version", "1.0.0")
            }
            
            webSocket.send(hello.toString())
            Log.d(TAG, "Hello message sent")
        } catch (e: Exception) {
            Log.e(TAG, "Error sending hello", e)
        }
    }

    /**
     * Heartbeat loop - keeps connection alive
     */
    suspend fun heartbeatLoop() {
        Log.d(TAG, "Starting heartbeat loop")
        while (!closed) {
            try {
                val currentWs = ws
                if (currentWs != null) {
                    val heartbeat = JSONObject().apply {
                        put("type", "heartbeat")
                        put("timestamp", System.currentTimeMillis())
                    }
                    currentWs.send(heartbeat.toString())
                    Log.v(TAG, "Heartbeat sent")
                }
            } catch (e: Exception) {
                Log.e(TAG, "Error sending heartbeat", e)
            }
            delay(HEARTBEAT_INTERVAL_MS)
        }
    }

    /**
     * Send message to server
     */
    fun send(message: String): Boolean {
        return try {
            val currentWs = ws
            if (currentWs != null) {
                currentWs.send(message)
                true
            } else {
                Log.w(TAG, "Cannot send - not connected")
                false
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error sending message", e)
            false
        }
    }

    /**
     * Send ACK response
     */
    fun sendAck(commandId: String, success: Boolean, result: String? = null, error: String? = null) {
        try {
            val ack = JSONObject().apply {
                put("type", "ack")
                put("commandId", commandId)
                put("success", success)
                put("timestamp", System.currentTimeMillis())
                if (result != null) put("result", result)
                if (error != null) put("error", error)
            }
            send(ack.toString())
        } catch (e: Exception) {
            Log.e(TAG, "Error sending ACK", e)
        }
    }

    /**
     * Schedule reconnection with exponential backoff
     */
    private fun scheduleReconnect() {
        if (closed || reconnecting) return
        
        reconnecting = true
        Log.i(TAG, "Scheduling reconnect in ${backoffMs}ms")
        
        Thread {
            try {
                Thread.sleep(backoffMs)
                if (!closed && reconnecting) {
                    connect()
                    // Increase backoff for next retry
                    backoffMs = (backoffMs * 2).coerceAtMost(MAX_BACKOFF_MS)
                }
            } catch (e: InterruptedException) {
                Log.d(TAG, "Reconnect cancelled")
            }
        }.start()
    }

    /**
     * Close WebSocket connection
     */
    fun close() {
        Log.i(TAG, "Closing WebSocket")
        closed = true
        reconnecting = false
        ws?.close(1000, "Client shutdown")
        client.dispatcher.executorService.shutdown()
        client.connectionPool.evictAll()
    }

    companion object {
        private const val TAG = "WebSocketClient"
        private const val INITIAL_BACKOFF_MS = 1000L
        private const val MAX_BACKOFF_MS = 60000L
        private const val HEARTBEAT_INTERVAL_MS = 30000L
    }
}
