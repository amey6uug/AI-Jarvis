package com.jarvisagent

import android.content.Context
import android.content.SharedPreferences
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import android.util.Log
import org.json.JSONArray
import java.io.ByteArrayInputStream
import java.net.Socket
import java.security.*
import java.security.cert.CertificateFactory
import java.security.cert.X509Certificate
import java.security.spec.X509EncodedKeySpec
import javax.net.ssl.*

/**
 * KeystoreManager - Secure key and certificate storage using Android Keystore
 * Handles mTLS certificates, server fingerprint pinning, and device credentials
 */
class KeystoreManager(private val ctx: Context) {
    private val prefs: SharedPreferences = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    private val keystore: KeyStore = KeyStore.getInstance(ANDROID_KEYSTORE).apply { load(null) }

    /**
     * Ensure device keypair exists in Android Keystore
     */
    fun ensureKeyPair() {
        if (!keystore.containsAlias(KEY_ALIAS)) {
            Log.i(TAG, "Generating new device keypair")
            generateKeyPair()
        } else {
            Log.d(TAG, "Device keypair already exists")
        }
    }

    /**
     * Generate RSA 2048-bit keypair in Android Keystore
     */
    private fun generateKeyPair() {
        val keyPairGenerator = KeyPairGenerator.getInstance(
            KeyProperties.KEY_ALGORITHM_RSA,
            ANDROID_KEYSTORE
        )
        
        val spec = KeyGenParameterSpec.Builder(
            KEY_ALIAS,
            KeyProperties.PURPOSE_SIGN or KeyProperties.PURPOSE_VERIFY
        )
            .setDigests(KeyProperties.DIGEST_SHA256, KeyProperties.DIGEST_SHA512)
            .setSignaturePaddings(KeyProperties.SIGNATURE_PADDING_RSA_PKCS1)
            .setKeySize(2048)
            .setUserAuthenticationRequired(false)
            .build()
        
        keyPairGenerator.initialize(spec)
        keyPairGenerator.generateKeyPair()
        
        Log.i(TAG, "Device keypair generated")
    }

    /**
     * Get device ID (Android ID)
     */
    fun deviceId(): String {
        val cached = prefs.getString(PREF_DEVICE_ID, null)
        if (cached != null) return cached
        
        val androidId = android.provider.Settings.Secure.getString(
            ctx.contentResolver,
            android.provider.Settings.Secure.ANDROID_ID
        ) ?: "android-${System.currentTimeMillis()}"
        
        prefs.edit().putString(PREF_DEVICE_ID, androidId).apply()
        return androidId
    }

    /**
     * Get device capabilities
     */
    fun capabilities(): List<String> {
        return listOf(
            "screenshot",
            "camera_stream",
            "location",
            "clipboard",
            "notification",
            "audio_record",
            "app_list",
            "app_launch",
            "open_url"
        )
    }

    /**
     * Get capabilities as JSON array
     */
    fun capabilitiesJson(): JSONArray {
        return JSONArray(capabilities())
    }

    /**
     * Get public key in PEM format
     */
    fun getPublicKeyPem(): String {
        val keyPair = keystore.getCertificate(KEY_ALIAS)?.publicKey
            ?: keystore.getEntry(KEY_ALIAS, null) as? KeyStore.PrivateKeyEntry
        
        val publicKey = (keyPair as? KeyStore.PrivateKeyEntry)?.certificate?.publicKey
            ?: keyPair as PublicKey
        
        val encoded = Base64.encodeToString(publicKey.encoded, Base64.NO_WRAP)
        return "-----BEGIN PUBLIC KEY-----\n$encoded\n-----END PUBLIC KEY-----"
    }

    /**
     * Store server information
     */
    fun storeServerInfo(host: String, port: Int, fingerprint: String) {
        prefs.edit().apply {
            putString(PREF_SERVER_HOST, host)
            putInt(PREF_SERVER_PORT, port)
            putString(PREF_SERVER_FINGERPRINT, fingerprint)
            apply()
        }
        Log.i(TAG, "Server info stored: $host:$port")
    }

    /**
     * Store device certificate from orchestrator
     */
    fun storeDeviceCertificate(certPem: String) {
        prefs.edit().putString(PREF_DEVICE_CERT, certPem).apply()
        Log.i(TAG, "Device certificate stored")
    }

    /**
     * Mark device as paired
     */
    fun markPaired() {
        prefs.edit().putBoolean(PREF_IS_PAIRED, true).apply()
    }

    /**
     * Check if device is paired
     */
    fun isPaired(): Boolean {
        return prefs.getBoolean(PREF_IS_PAIRED, false)
    }

    /**
     * Get configured WebSocket URL
     */
    fun getConfiguredUrl(): String {
        val host = prefs.getString(PREF_SERVER_HOST, "localhost") ?: "localhost"
        val port = prefs.getInt(PREF_SERVER_PORT, 8443)
        return "wss://$host:$port/ws"
    }

    /**
     * Load KeyManager for mTLS client authentication
     */
    fun loadKeyManager(): X509KeyManager {
        return object : X509KeyManager {
            override fun getClientAliases(keyType: String?, issuers: Array<out Principal>?): Array<String>? {
                return if (keyType == "RSA") arrayOf(KEY_ALIAS) else null
            }

            override fun chooseClientAlias(
                keyType: Array<out String>?,
                issuers: Array<out Principal>?,
                socket: Socket?
            ): String? {
                return if (keyType?.contains("RSA") == true) KEY_ALIAS else null
            }

            override fun getServerAliases(keyType: String?, issuers: Array<out Principal>?): Array<String>? = null

            override fun chooseServerAlias(
                keyType: String?,
                issuers: Array<out Principal>?,
                socket: Socket?
            ): String? = null

            override fun getCertificateChain(alias: String?): Array<X509Certificate>? {
                if (alias != KEY_ALIAS) return null
                
                // Load device certificate from preferences
                val certPem = prefs.getString(PREF_DEVICE_CERT, null) ?: return null
                
                return try {
                    val certFactory = CertificateFactory.getInstance("X.509")
                    val certBytes = certPem
                        .replace("-----BEGIN CERTIFICATE-----", "")
                        .replace("-----END CERTIFICATE-----", "")
                        .replace("\n", "")
                    val decoded = Base64.decode(certBytes, Base64.DEFAULT)
                    val cert = certFactory.generateCertificate(ByteArrayInputStream(decoded)) as X509Certificate
                    arrayOf(cert)
                } catch (e: Exception) {
                    Log.e(TAG, "Error loading device certificate", e)
                    null
                }
            }

            override fun getPrivateKey(alias: String?): PrivateKey? {
                if (alias != KEY_ALIAS) return null
                return try {
                    val entry = keystore.getEntry(alias, null) as? KeyStore.PrivateKeyEntry
                    entry?.privateKey
                } catch (e: Exception) {
                    Log.e(TAG, "Error loading private key", e)
                    null
                }
            }
        }
    }

    /**
     * Load TrustManager with server certificate pinning
     */
    fun loadTrustManager(): X509TrustManager {
        // Load system default trust manager
        val tmf = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm())
        tmf.init(null as KeyStore?)
        val defaultTm = tmf.trustManagers.firstOrNull { it is X509TrustManager } as? X509TrustManager
        
        return object : X509TrustManager {
            override fun checkClientTrusted(chain: Array<out X509Certificate>?, authType: String?) {
                // Not used for client
            }

            override fun checkServerTrusted(chain: Array<out X509Certificate>?, authType: String?) {
                if (chain == null || chain.isEmpty()) {
                    throw java.security.cert.CertificateException("Server certificate chain is empty")
                }
                
                // First validate with system trust store
                defaultTm?.checkServerTrusted(chain, authType)
                
                // Then verify pinned fingerprint
                val serverCert = chain[0]
                val fingerprint = getFingerprint(serverCert)
                val pinnedFingerprint = prefs.getString(PREF_SERVER_FINGERPRINT, null)
                
                if (pinnedFingerprint != null && fingerprint != pinnedFingerprint) {
                    throw java.security.cert.CertificateException(
                        "Certificate fingerprint mismatch! Expected: $pinnedFingerprint, Got: $fingerprint"
                    )
                }
                
                Log.d(TAG, "Server certificate verified: $fingerprint")
            }

            override fun getAcceptedIssuers(): Array<X509Certificate> {
                return defaultTm?.acceptedIssuers ?: emptyArray()
            }
        }
    }

    /**
     * Verify server fingerprint from SSL session
     */
    fun verifyServerFingerprint(session: SSLSession): Boolean {
        return try {
            val certs = session.peerCertificates
            if (certs.isEmpty()) {
                Log.e(TAG, "No peer certificates in session")
                return false
            }
            
            val serverCert = certs[0] as X509Certificate
            val fingerprint = getFingerprint(serverCert)
            val pinnedFingerprint = prefs.getString(PREF_SERVER_FINGERPRINT, null)
            
            if (pinnedFingerprint == null) {
                Log.w(TAG, "No pinned fingerprint - accepting connection (pairing mode)")
                return true
            }
            
            val matches = fingerprint == pinnedFingerprint
            if (!matches) {
                Log.e(TAG, "Fingerprint mismatch! Expected: $pinnedFingerprint, Got: $fingerprint")
            }
            matches
        } catch (e: Exception) {
            Log.e(TAG, "Error verifying server fingerprint", e)
            false
        }
    }

    /**
     * Calculate SHA-256 fingerprint of certificate
     */
    private fun getFingerprint(cert: X509Certificate): String {
        val md = MessageDigest.getInstance("SHA-256")
        val digest = md.digest(cert.encoded)
        val hex = digest.joinToString("") { "%02x".format(it) }
        return "sha256:$hex"
    }

    companion object {
        private const val TAG = "KeystoreManager"
        private const val PREFS_NAME = "jarvis_agent_prefs"
        private const val ANDROID_KEYSTORE = "AndroidKeyStore"
        private const val KEY_ALIAS = "jarvis_agent_key"
        
        private const val PREF_DEVICE_ID = "device_id"
        private const val PREF_IS_PAIRED = "is_paired"
        private const val PREF_SERVER_HOST = "server_host"
        private const val PREF_SERVER_PORT = "server_port"
        private const val PREF_SERVER_FINGERPRINT = "server_fingerprint"
        private const val PREF_DEVICE_CERT = "device_cert"
    }
}
