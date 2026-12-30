package com.ytbridge.webview

import android.content.Context

class BridgeAssetLoader(
    private val context: Context,
    private val assetPath: String = "bridge.bundle.js"
) {
    @Volatile
    private var cachedScript: String? = null

    fun loadScript(): String {
        val current = cachedScript
        if (current != null) return current
        return synchronized(this) {
            cachedScript ?: runCatching {
                context.assets.open(assetPath).bufferedReader(Charsets.UTF_8).use { it.readText() }
            }.getOrDefault("").also { loaded ->
                if (loaded.isNotEmpty()) {
                    cachedScript = loaded
                }
            }
        }
    }
}
