package com.ytbridge.webview

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class BridgeModelsTest {

    @Test
    fun parsesBridgeStateFromJson() {
        val json = """
            {
              "initialized": true,
              "url": "https://m.youtube.com/watch?v=abc",
              "adPlaying": false,
              "video": {
                "attached": true,
                "paused": false,
                "muted": true,
                "currentTime": 12.5,
                "duration": 120.0,
                "playbackRate": 1.25,
                "volume": 0.8
              },
              "ads": {
                "adsDetected": 3,
                "adsSkipped": 2,
                "adsFastForwarded": 1,
                "bannersHidden": 4
              }
            }
        """.trimIndent()

        val state = BridgeState.fromJsonString(json)
        assertTrue(state.initialized)
        assertFalse(state.adPlaying)
        assertTrue(state.video.attached)
        assertFalse(state.video.paused)
        assertTrue(state.video.muted)
        assertEquals(12.5, state.video.currentTime, 0.001)
        assertEquals(1.25, state.video.playbackRate, 0.001)
        assertEquals(3, state.ads.adsDetected)
        assertEquals(2, state.ads.adsSkipped)
        assertEquals(4, state.ads.bannersHidden)
    }

    @Test
    fun parsesAdEventAndHandlesInvalidJson() {
        val adEvent = AdEvent.fromJsonString("{\"type\":\"AD_SKIPPED\",\"totalSkipped\":5}")
        assertEquals("AD_SKIPPED", adEvent.type)
        assertEquals(5, adEvent.totalSkipped)

        val fallback = BridgeState.fromJsonString("{invalid")
        assertFalse(fallback.initialized)
        assertEquals(0, fallback.ads.adsSkipped)
    }
}
