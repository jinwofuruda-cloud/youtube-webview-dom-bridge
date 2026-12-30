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
        val state = BridgeState.fromJsonString(stateJson)
        mainHandler.post { listener.onBridgeReady(state) }
    }

    @JavascriptInterface
    fun onAdEvent(eventJson: String) {
        val event = AdEvent.fromJsonString(eventJson)
        mainHandler.post { listener.onAdEvent(event) }
    }

    @JavascriptInterface
    fun onVideoEvent(eventJson: String) {
        val event = VideoEvent.fromJsonString(eventJson)
        mainHandler.post { listener.onVideoEvent(event) }
    }

    @JavascriptInterface
    fun onMediaInfo(mediaJson: String) {
        val info = MediaInfo.fromJsonString(mediaJson)
        mainHandler.post { listener.onMediaInfo(info) }
    }

    @JavascriptInterface
    fun onLog(logJson: String) {
        mainHandler.post { listener.onLog(logJson) }
    }
}
