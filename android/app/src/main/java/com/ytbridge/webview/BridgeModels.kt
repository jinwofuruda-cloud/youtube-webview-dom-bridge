package com.ytbridge.webview

data class BridgeEvent(
    val channel: String,
    val payloadJson: String
)

interface BridgeListener {
    fun onBridgeReady(stateJson: String)
    fun onAdEvent(eventJson: String)
    fun onVideoEvent(eventJson: String)
    fun onLog(logJson: String)
}
