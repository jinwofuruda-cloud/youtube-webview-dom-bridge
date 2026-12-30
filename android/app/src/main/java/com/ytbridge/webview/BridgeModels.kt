package com.ytbridge.webview

import org.json.JSONObject

data class VideoState(
    val attached: Boolean = false,
    val paused: Boolean = true,
    val ended: Boolean = false,
    val muted: Boolean = false,
    val currentTime: Double = 0.0,
    val duration: Double = 0.0,
    val playbackRate: Double = 1.0,
    val volume: Double = 1.0,
    val src: String = ""
) {
    companion object {
        fun fromJson(obj: JSONObject?): VideoState {
            if (obj == null) return VideoState()
            return VideoState(
                attached = obj.optBoolean("attached", false),
                paused = obj.optBoolean("paused", true),
                ended = obj.optBoolean("ended", false),
                muted = obj.optBoolean("muted", false),
                currentTime = obj.optDouble("currentTime", 0.0),
                duration = obj.optDouble("duration", 0.0),
                playbackRate = obj.optDouble("playbackRate", 1.0),
                volume = obj.optDouble("volume", 1.0),
                src = obj.optString("src", "")
            )
        }
    }
}

data class AdStats(
    val adsDetected: Int = 0,
    val adsSkipped: Int = 0,
    val adsFastForwarded: Int = 0,
    val bannersHidden: Int = 0
) {
    companion object {
        fun fromJson(obj: JSONObject?): AdStats {
            if (obj == null) return AdStats()
            return AdStats(
                adsDetected = obj.optInt("adsDetected", 0),
                adsSkipped = obj.optInt("adsSkipped", 0),
                adsFastForwarded = obj.optInt("adsFastForwarded", 0),
                bannersHidden = obj.optInt("bannersHidden", 0)
            )
        }
    }
}

data class BridgeState(
    val initialized: Boolean = false,
    val url: String = "",
    val video: VideoState = VideoState(),
    val ads: AdStats = AdStats(),
    val adPlaying: Boolean = false
) {
    companion object {
        fun fromJsonString(json: String): BridgeState {
            val obj = runCatching { JSONObject(json) }.getOrNull() ?: return BridgeState()
            return BridgeState(
                initialized = obj.optBoolean("initialized", false),
                url = obj.optString("url", ""),
                video = VideoState.fromJson(obj.optJSONObject("video")),
                ads = AdStats.fromJson(obj.optJSONObject("ads")),
                adPlaying = obj.optBoolean("adPlaying", false)
            )
        }
    }
}

data class AdEvent(
    val type: String,
    val totalSkipped: Int,
    val totalDetected: Int,
    val count: Int
) {
    companion object {
        fun fromJsonString(json: String): AdEvent {
            val obj = runCatching { JSONObject(json) }.getOrNull() ?: JSONObject()
            return AdEvent(
                type = obj.optString("type", "UNKNOWN"),
                totalSkipped = obj.optInt("totalSkipped", -1),
                totalDetected = obj.optInt("totalDetected", -1),
                count = obj.optInt("count", 0)
            )
        }
    }
}

data class VideoEvent(
    val type: String,
    val video: VideoState
) {
    companion object {
        fun fromJsonString(json: String): VideoEvent {
            val obj = runCatching { JSONObject(json) }.getOrNull() ?: JSONObject()
            return VideoEvent(
                type = obj.optString("type", "UNKNOWN"),
                video = VideoState.fromJson(obj)
            )
        }
    }
}

data class MediaInfo(
    val videoId: String = "",
    val title: String = "youtube_video",
    val pageUrl: String = "",
    val mediaUrl: String = "",
    val duration: Double = 0.0,
    val downloadable: Boolean = false
) {
    companion object {
        fun fromJsonString(json: String): MediaInfo {
            val obj = runCatching { JSONObject(json) }.getOrNull() ?: return MediaInfo()
            return MediaInfo(
                videoId = obj.optString("videoId", ""),
                title = obj.optString("title", "youtube_video"),
                pageUrl = obj.optString("pageUrl", ""),
                mediaUrl = obj.optString("mediaUrl", ""),
                duration = obj.optDouble("duration", 0.0),
                downloadable = obj.optBoolean("downloadable", false)
            )
        }
    }
}

interface BridgeListener {
    fun onBridgeReady(state: BridgeState)
    fun onAdEvent(event: AdEvent)
    fun onVideoEvent(event: VideoEvent)
    fun onMediaInfo(mediaInfo: MediaInfo)
    fun onLog(logJson: String)
}
