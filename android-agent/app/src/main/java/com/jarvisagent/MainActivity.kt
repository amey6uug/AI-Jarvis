package com.jarvisagent

import android.content.Intent
import android.os.Bundle
import android.widget.Button
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat

/**
 * MainActivity - Main entry point for the app
 * Shows pairing status and provides access to settings
 */
class MainActivity : AppCompatActivity() {
    private lateinit var keystoreMgr: KeystoreManager
    private lateinit var statusText: TextView
    private lateinit var deviceIdText: TextView
    private lateinit var pairButton: Button
    private lateinit var settingsButton: Button

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)
        
        keystoreMgr = KeystoreManager(applicationContext)
        
        statusText = findViewById(R.id.status_text)
        deviceIdText = findViewById(R.id.device_id_text)
        pairButton = findViewById(R.id.btn_pair)
        settingsButton = findViewById(R.id.btn_settings)
        
        updateUI()
        
        pairButton.setOnClickListener {
            startActivity(Intent(this, PairingActivity::class.java))
        }
        
        settingsButton.setOnClickListener {
            // TODO: Open settings activity
        }
    }

    override fun onResume() {
        super.onResume()
        updateUI()
        
        // Start service if paired
        if (keystoreMgr.isPaired()) {
            val intent = Intent(this, MainService::class.java)
            ContextCompat.startForegroundService(this, intent)
        }
    }

    private fun updateUI() {
        deviceIdText.text = "Device ID: ${keystoreMgr.deviceId()}"
        
        if (keystoreMgr.isPaired()) {
            statusText.text = "✅ Paired and Connected"
            statusText.setTextColor(getColor(android.R.color.holo_green_dark))
            pairButton.text = "Re-pair"
        } else {
            statusText.text = "❌ Not Paired"
            statusText.setTextColor(getColor(android.R.color.holo_red_dark))
            pairButton.text = "Pair Device"
        }
    }
}
