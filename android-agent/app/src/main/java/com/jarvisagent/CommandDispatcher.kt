package com.jarvisagent

import android.content.Context
import android.util.Log
import com.jarvisagent.handlers.*
import kotlinx.coroutines.*
import org.json.JSONObject

/**
 * CommandDispatcher - Routes and executes commands from orchestrator
 * Validates commands, checks permissions, and dispatches to appropriate handlers
 */
object CommandDispatcher {
    private const val TAG = "CommandDispatcher"
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    
    // Rate limiting
    private val commandTimestamps = mutableListOf<Long>()
    private const val MAX_COMMANDS_PER_MINUTE = 10
    private const val RATE_LIMIT_WINDOW_MS = 60000L
    
    // Nonce tracking (replay attack prevention)
    private val usedNonces = mutableSetOf<String>()
    private const val MAX_NONCE_AGE_MS = 300000L // 5 minutes

    /**
     * Handle incoming command from WebSocket
     */
    fun handle(ctx: Context, wsClient: WebSocketClient, payload: String) {
        scope.launch {
            try {
                val json = JSONObject(payload)
                val type = json.optString("type", "")
                
                // Ignore non-command messages
                if (type != "command") {
                    Log.d(TAG, "Ignoring non-command message: $type")
                    return@launch
                }
                
                // Extract command details
                val commandId = json.getString("commandId")
                val command = json.getString("command")
                val args = json.optJSONObject("args")
                val nonce = json.optString("nonce", null)
                val timestamp = json.optLong("timestamp", 0L)
                
                Log.i(TAG, "Received command: $command (id: $commandId)")
                
                // Validate command
                val validation = validateCommand(command, nonce, timestamp)
                if (!validation.isValid) {
                    Log.w(TAG, "Command validation failed: ${validation.reason}")
                    wsClient.sendAck(commandId, false, error = validation.reason)
                    return@launch
                }
                
                // Check rate limiting
                if (!checkRateLimit()) {
                    Log.w(TAG, "Rate limit exceeded")
                    wsClient.sendAck(commandId, false, error = "Rate limit exceeded")
                    return@launch
                }
                
                // Execute command
                val result = executeCommand(ctx, command, args)
                
                // Send ACK
                if (result.success) {
                    wsClient.sendAck(commandId, true, result = result.message)
                    Log.i(TAG, "Command $command executed successfully")
                } else {
                    wsClient.sendAck(commandId, false, error = result.message)
                    Log.w(TAG, "Command $command failed: ${result.message}")
                }
                
            } catch (e: Exception) {
                Log.e(TAG, "Error handling command", e)
            }
        }
    }

    /**
     * Validate command
     */
    private fun validateCommand(command: String, nonce: String?, timestamp: Long): ValidationResult {
        // Check if command is supported
        if (!isSupportedCommand(command)) {
            return ValidationResult(false, "Unsupported command: $command")
        }
        
        // Validate nonce (replay attack prevention)
        if (nonce != null) {
            if (usedNonces.contains(nonce)) {
                return ValidationResult(false, "Nonce already used (replay attack?)")
            }
            usedNonces.add(nonce)
            cleanupOldNonces()
        }
        
        // Validate timestamp (command not too old)
        if (timestamp > 0) {
            val age = System.currentTimeMillis() - timestamp
            if (age > MAX_NONCE_AGE_MS) {
                return ValidationResult(false, "Command too old: ${age}ms")
            }
            if (age < -30000) { // Allow 30s clock skew
                return ValidationResult(false, "Command timestamp in future")
            }
        }
        
        return ValidationResult(true, "Valid")
    }

    /**
     * Check if command is supported
     */
    private fun isSupportedCommand(command: String): Boolean {
        return when (command) {
            "open_url",
            "send_notification",
            "screenshot",
            "camera_stream",
            "location",
            "clipboard_get",
            "clipboard_set",
            "audio_record",
            "app_list",
            "app_launch" -> true
            else -> false
        }
    }

    /**
     * Check rate limiting
     */
    private fun checkRateLimit(): Boolean {
        val now = System.currentTimeMillis()
        
        // Remove old timestamps
        commandTimestamps.removeAll { now - it > RATE_LIMIT_WINDOW_MS }
        
        // Check if limit exceeded
        if (commandTimestamps.size >= MAX_COMMANDS_PER_MINUTE) {
            return false
        }
        
        // Add current timestamp
        commandTimestamps.add(now)
        return true
    }

    /**
     * Clean up old nonces
     */
    private fun cleanupOldNonces() {
        if (usedNonces.size > 1000) {
            usedNonces.clear()
        }
    }

    /**
     * Execute command by dispatching to appropriate handler
     */
    private suspend fun executeCommand(
        ctx: Context,
        command: String,
        args: JSONObject?
    ): CommandResult = withContext(Dispatchers.IO) {
        try {
            when (command) {
                "open_url" -> OpenUrlHandler.execute(ctx, args)
                "send_notification" -> NotificationHandler.execute(ctx, args)
                "screenshot" -> ScreenshotHandler.execute(ctx, args)
                "camera_stream" -> CameraHandler.execute(ctx, args)
                "location" -> LocationHandler.execute(ctx, args)
                "clipboard_get" -> ClipboardHandler.executeGet(ctx, args)
                "clipboard_set" -> ClipboardHandler.executeSet(ctx, args)
                "audio_record" -> AudioHandler.execute(ctx, args)
                "app_list" -> AppListHandler.execute(ctx, args)
                "app_launch" -> AppLaunchHandler.execute(ctx, args)
                else -> CommandResult(false, "Unknown command: $command")
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error executing command: $command", e)
            CommandResult(false, "Error: ${e.message}")
        }
    }

    /**
     * Validation result
     */
    private data class ValidationResult(
        val isValid: Boolean,
        val reason: String
    )
}

/**
 * Command execution result
 */
data class CommandResult(
    val success: Boolean,
    val message: String? = null,
    val data: Any? = null
)
