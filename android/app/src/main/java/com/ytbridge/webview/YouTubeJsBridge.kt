package com.ytbridge.webview

import android.os.Handler
import android.os.Looper
import android.webkit.JavascriptInterface

class YouTubeJsBridge(
    private val listener: BridgeListener
) {
    private val mainHandler = Handler(Looper.getMainLooper())

    @JavascriptInterface
    fun onBridgeReady(stateJson: String) {
        mainHandler.post { listener.onBridgeReady(stateJson) }
    }

    @JavascriptInterface
    fun onAdEvent(eventJson: String) {
        mainHandler.post { listener.onAdEvent(eventJson) }
    }

    @JavascriptInterface
    fun onVideoEvent(eventJson: String) {
        mainHandler.post { listener.onVideoEvent(eventJson) }
    }

    @JavascriptInterface
    fun onLog(logJson: String) {
        mainHandler.post { listener.onLog(logJson) }
    }
}
