package com.jarvisagent.handlers

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.util.Log
import com.jarvisagent.CommandResult
import org.json.JSONObject

/**
 * OpenUrlHandler - Opens URLs in default browser
 */
object OpenUrlHandler {
    private const val TAG = "OpenUrlHandler"

    fun execute(ctx: Context, args: JSONObject?): CommandResult {
        return try {
            val url = args?.getString("url")
                ?: return CommandResult(false, "Missing 'url' argument")

            // Validate URL
            if (!isValidUrl(url)) {
                return CommandResult(false, "Invalid URL: $url")
            }

            // Open URL in browser
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            
            ctx.startActivity(intent)
            Log.i(TAG, "Opened URL: $url")
            
            CommandResult(true, "URL opened: $url")
        } catch (e: Exception) {
            Log.e(TAG, "Error opening URL", e)
            CommandResult(false, "Error: ${e.message}")
        }
    }

    private fun isValidUrl(url: String): Boolean {
        return url.startsWith("http://") || url.startsWith("https://")
    }
}
