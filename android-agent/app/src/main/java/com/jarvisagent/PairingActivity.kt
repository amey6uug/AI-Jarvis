package com.jarvisagent

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.util.Log
import android.widget.Button
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import com.google.zxing.integration.android.IntentIntegrator
import kotlinx.coroutines.*
import org.json.JSONObject

/**
 * PairingActivity - QR code scanner for device pairing
 * Scans orchestrator QR code and completes pairing flow
 */
class PairingActivity : AppCompatActivity() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private lateinit var statusText: TextView
    private lateinit var scanButton: Button
    private lateinit var keystoreMgr: KeystoreManager
    
    private val cameraPerm = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            startScanner()
        } else {
            showError("Camera permission required for QR scanning")
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_pairing)
        
        keystoreMgr = KeystoreManager(applicationContext)
        
        statusText = findViewById(R.id.status_text)
        scanButton = findViewById(R.id.btn_scan_qr)
        
        // Check if already paired
        if (keystoreMgr.isPaired()) {
            statusText.text = "Already paired!\nDevice ID: ${keystoreMgr.deviceId()}"
            scanButton.text = "Re-pair"
        } else {
            statusText.text = "Not paired\nScan QR code from orchestrator dashboard"
        }
        
        scanButton.setOnClickListener {
            checkCameraPermissionAndScan()
        }
        
        // Auto-start scanner if coming from fresh install
        if (!keystoreMgr.isPaired() && intent.getBooleanExtra("auto_scan", false)) {
            checkCameraPermissionAndScan()
        }
    }

    private fun checkCameraPermissionAndScan() {
        when {
            ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.CAMERA
            ) == PackageManager.PERMISSION_GRANTED -> {
                startScanner()
            }
            shouldShowRequestPermissionRationale(Manifest.permission.CAMERA) -> {
                Toast.makeText(
                    this,
                    "Camera permission needed to scan QR code",
                    Toast.LENGTH_LONG
                ).show()
                cameraPerm.launch(Manifest.permission.CAMERA)
            }
            else -> {
                cameraPerm.launch(Manifest.permission.CAMERA)
            }
        }
    }

    private fun startScanner() {
        val integrator = IntentIntegrator(this)
        integrator.setDesiredBarcodeFormats(IntentIntegrator.QR_CODE)
        integrator.setPrompt("Scan the Jarvis Orchestrator QR code")
        integrator.setBeepEnabled(true)
        integrator.setOrientationLocked(false)
        integrator.setBarcodeImageEnabled(false)
        integrator.initiateScan()
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        val result = IntentIntegrator.parseActivityResult(requestCode, resultCode, data)
        if (result != null) {
            if (result.contents == null) {
                Log.d(TAG, "QR scan cancelled")
                Toast.makeText(this, "Scan cancelled", Toast.LENGTH_SHORT).show()
            } else {
                handleQrPayload(result.contents)
            }
        } else {
            super.onActivityResult(requestCode, resultCode, data)
        }
    }

    /**
     * Handle scanned QR code payload
     * Expected format: {"host":"192.168.1.10","port":"8443","token":"abc123","serverFingerprint":"sha256:..."}
     */
    private fun handleQrPayload(payload: String) {
        Log.d(TAG, "QR payload received")
        statusText.text = "Pairing in progress..."
        scanButton.isEnabled = false
        
        scope.launch {
            try {
                // Parse QR code JSON
                val qrData = JSONObject(payload)
                val host = qrData.getString("host")
                val port = qrData.getInt("port")
                val token = qrData.getString("token")
                val serverFingerprint = qrData.getString("serverFingerprint")
                
                Log.i(TAG, "Pairing with: $host:$port")
                
                // Perform pairing
                withContext(Dispatchers.IO) {
                    performPairing(host, port, token, serverFingerprint)
                }
                
                // Success
                statusText.text = "Pairing successful!\nDevice ID: ${keystoreMgr.deviceId()}"
                Toast.makeText(this@PairingActivity, "Pairing successful!", Toast.LENGTH_LONG).show()
                
                // Start service
                startMainService()
                
                // Close activity after delay
                delay(2000)
                finish()
                
            } catch (e: Exception) {
                Log.e(TAG, "Pairing error", e)
                showError("Pairing failed: ${e.message}")
                scanButton.isEnabled = true
            }
        }
    }

    /**
     * Perform pairing with orchestrator
     */
    private suspend fun performPairing(
        host: String,
        port: Int,
        token: String,
        serverFingerprint: String
    ) {
        // 1. Store server info
        keystoreMgr.storeServerInfo(host, port, serverFingerprint)
        
        // 2. Generate device keypair if not exists
        keystoreMgr.ensureKeyPair()
        
        // 3. Get public key for pairing
        val publicKeyPem = keystoreMgr.getPublicKeyPem()
        
        // 4. Call pairing API
        val pairingUrl = "https://$host:$port/api/pairing/pair"
        val pairingClient = PairingClient(keystoreMgr)
        val response = pairingClient.performPairing(
            url = pairingUrl,
            token = token,
            deviceId = keystoreMgr.deviceId(),
            publicKey = publicKeyPem,
            capabilities = keystoreMgr.capabilitiesJson().toString()
        )
        
        // 5. Store device certificate from server
        keystoreMgr.storeDeviceCertificate(response.deviceCert)
        
        // 6. Mark as paired
        keystoreMgr.markPaired()
        
        Log.i(TAG, "Pairing completed successfully")
    }

    private fun startMainService() {
        val intent = Intent(this, MainService::class.java)
        ContextCompat.startForegroundService(this, intent)
    }

    private fun showError(message: String) {
        statusText.text = "Error: $message"
        Toast.makeText(this, message, Toast.LENGTH_LONG).show()
        Log.e(TAG, message)
    }

    override fun onDestroy() {
        scope.cancel()
        super.onDestroy()
    }

    companion object {
        private const val TAG = "PairingActivity"
    }
}
