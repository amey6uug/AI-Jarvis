package com.jarvisagent

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import androidx.core.content.ContextCompat

/**
 * BootReceiver - Starts MainService on device boot
 * Ensures Jarvis Agent runs persistently
 */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) {
            Log.i(TAG, "Device booted - checking if paired")
            
            val keystoreMgr = KeystoreManager(context)
            if (keystoreMgr.isPaired()) {
                Log.i(TAG, "Device is paired - starting MainService")
                val serviceIntent = Intent(context, MainService::class.java)
                ContextCompat.startForegroundService(context, serviceIntent)
            } else {
                Log.w(TAG, "Device not paired - not starting service")
            }
        }
    }

    companion object {
        private const val TAG = "BootReceiver"
    }
}
