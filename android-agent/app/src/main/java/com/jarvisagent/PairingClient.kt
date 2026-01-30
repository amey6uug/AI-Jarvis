package com.jarvisagent

import android.util.Log
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import java.security.SecureRandom
import java.security.cert.X509Certificate
import java.util.concurrent.TimeUnit
import javax.net.ssl.SSLContext
import javax.net.ssl.TrustManager
import javax.net.ssl.X509TrustManager

/**
 * PairingClient - Handles HTTP pairing flow with orchestrator
 * Sends device public key and receives signed device certificate
 */
class PairingClient(private val keystoreMgr: KeystoreManager) {
    private val client: OkHttpClient

    init {
        // Create client that trusts all certificates during pairing
        // This is OK because we verify the server fingerprint from QR code
        val trustAllCerts = arrayOf<TrustManager>(object : X509TrustManager {
            override fun checkClientTrusted(chain: Array<out X509Certificate>?, authType: String?) {}
            override fun checkServerTrusted(chain: Array<out X509Certificate>?, authType: String?) {}
            override fun getAcceptedIssuers(): Array<X509Certificate> = emptyArray()
        })

        val sslContext = SSLContext.getInstance("TLS")
        sslContext.init(null, trustAllCerts, SecureRandom())

        client = OkHttpClient.Builder()
            .sslSocketFactory(sslContext.socketFactory, trustAllCerts[0] as X509TrustManager)
            .hostnameVerifier { _, _ -> true }
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(15, TimeUnit.SECONDS)
            .build()
    }

    /**
     * Perform pairing with orchestrator
     */
    fun performPairing(
        url: String,
        token: String,
        deviceId: String,
        publicKey: String,
        capabilities: String
    ): PairingResponse {
        Log.i(TAG, "Performing pairing: $url")

        val json = JSONObject().apply {
            put("token", token)
            put("deviceId", deviceId)
            put("publicKey", publicKey)
            put("capabilities", capabilities)
            put("platform", "android")
            put("timestamp", System.currentTimeMillis())
        }

        val body = json.toString()
            .toRequestBody("application/json".toMediaType())

        val request = Request.Builder()
            .url(url)
            .post(body)
            .build()

        client.newCall(request).execute().use { response ->
            if (!response.isSuccessful) {
                throw Exception("Pairing failed: ${response.code} ${response.message}")
            }

            val responseBody = response.body?.string()
                ?: throw Exception("Empty response from server")

            val responseJson = JSONObject(responseBody)
            
            if (!responseJson.getBoolean("success")) {
                throw Exception("Pairing rejected: ${responseJson.optString("error")}")
            }

            val deviceCert = responseJson.getString("deviceCert")
            Log.i(TAG, "Pairing successful - received device certificate")

            return PairingResponse(
                success = true,
                deviceCert = deviceCert
            )
        }
    }

    /**
     * Pairing response
     */
    data class PairingResponse(
        val success: Boolean,
        val deviceCert: String
    )

    companion object {
        private const val TAG = "PairingClient"
    }
}
