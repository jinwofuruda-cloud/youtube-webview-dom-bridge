package com.ytbridge.webview

import android.annotation.SuppressLint
import android.os.Bundle
import android.webkit.WebSettings
import android.webkit.WebView
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import org.json.JSONObject

class MainActivity : AppCompatActivity(), BridgeListener {

    private lateinit var webView: WebView
    private lateinit var statusText: TextView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        webView = findViewById(R.id.youtube_webview)
        statusText = findViewById(R.id.bridge_status)

        with(webView.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            cacheMode = WebSettings.LOAD_DEFAULT
        }

        webView.addJavascriptInterface(YouTubeJsBridge(this), "AndroidBridge")
        webView.webViewClient = YouTubeWebViewClient {
            assets.open("bridge.bundle.js").bufferedReader().use { it.readText() }
        }
        webView.loadUrl("https://m.youtube.com")
    }

    fun sendCommand(command: String, args: JSONObject = JSONObject()) {
        val payload = JSONObject()
            .put("command", command)
            .put("args", args)
            .toString()
        val escaped = JSONObject.quote(payload)
        webView.evaluateJavascript(
            "window.__YT_BRIDGE__ && window.__YT_BRIDGE__.handleNativeCommand($escaped);",
            null
        )
    }

    override fun onBridgeReady(stateJson: String) {
        statusText.text = "Bridge ready"
    }

    override fun onAdEvent(eventJson: String) {
        val type = runCatching { JSONObject(eventJson).optString("type") }.getOrDefault("AD_EVENT")
        statusText.text = "Ad hook: $type"
    }

    override fun onVideoEvent(eventJson: String) {
        val type = runCatching { JSONObject(eventJson).optString("type") }.getOrDefault("VIDEO_EVENT")
        statusText.text = "Video hook: $type"
    }

    override fun onLog(logJson: String) {
        // Forward to app logging sink if needed
    }

    override fun onDestroy() {
        webView.removeJavascriptInterface("AndroidBridge")
        webView.destroy()
        super.onDestroy()
    }
}
