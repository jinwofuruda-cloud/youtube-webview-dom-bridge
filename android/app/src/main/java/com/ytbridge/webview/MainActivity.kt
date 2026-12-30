package com.ytbridge.webview

import android.annotation.SuppressLint
import android.os.Bundle
import android.util.Log
import android.view.View
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.widget.FrameLayout
import android.widget.ImageButton
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import org.json.JSONObject

class MainActivity : AppCompatActivity(), BridgeListener {

    private lateinit var mainContainer: LinearLayout
    private lateinit var fullscreenContainer: FrameLayout
    private lateinit var webView: WebView
    private lateinit var statusText: TextView
    private lateinit var adsCounterText: TextView
    private lateinit var progressBar: ProgressBar
    private lateinit var btnBack: ImageButton
    private lateinit var btnReload: ImageButton
    private lateinit var btnPlayPause: ImageButton
    private lateinit var btnMute: ImageButton
    private lateinit var btnDownload: ImageButton
    private lateinit var btnScan: ImageButton

    private lateinit var assetLoader: BridgeAssetLoader
    private lateinit var downloader: MediaDownloadManager
    private var customView: View? = null
    private var customViewCallback: WebChromeClient.CustomViewCallback? = null
    private var isPaused: Boolean = true
    private var isMuted: Boolean = false
    private var skippedAdsTotal: Int = 0

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        assetLoader = BridgeAssetLoader(applicationContext)
        downloader = MediaDownloadManager(applicationContext)
        bindViews()
        setupWebView()
        setupControls()
        setupBackNavigation()

        webView.loadUrl(YOUTUBE_HOME_URL)
    }

    private fun bindViews() {
        mainContainer = findViewById(R.id.main_container)
        fullscreenContainer = findViewById(R.id.fullscreen_container)
        webView = findViewById(R.id.youtube_webview)
        statusText = findViewById(R.id.bridge_status)
        adsCounterText = findViewById(R.id.ads_counter)
        progressBar = findViewById(R.id.page_progress)
        btnBack = findViewById(R.id.btn_back)
        btnReload = findViewById(R.id.btn_reload)
        btnPlayPause = findViewById(R.id.btn_play_pause)
        btnMute = findViewById(R.id.btn_mute)
        btnDownload = findViewById(R.id.btn_download)
        btnScan = findViewById(R.id.btn_scan)
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupWebView() {
        with(webView.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            mediaPlaybackRequiresUserGesture = false
            cacheMode = WebSettings.LOAD_DEFAULT
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        }

        webView.addJavascriptInterface(YouTubeJsBridge(this), JS_INTERFACE_NAME)
        webView.webViewClient = YouTubeWebViewClient { assetLoader.loadScript() }
        webView.webChromeClient = YouTubeWebChromeClient(
            onProgressChangedCallback = { progress ->
                if (progress < 100) {
                    progressBar.visibility = View.VISIBLE
                    progressBar.progress = progress
                } else {
                    progressBar.visibility = View.GONE
                }
            },
            onEnterFullscreen = { view, callback -> showFullscreen(view, callback) },
            onExitFullscreen = { hideFullscreen() }
        )
    }

    private fun setupControls() {
        btnBack.setOnClickListener {
            if (webView.canGoBack()) webView.goBack()
        }
        btnReload.setOnClickListener {
            webView.reload()
        }
        btnPlayPause.setOnClickListener {
            sendCommand(if (isPaused) "play" else "pause")
        }
        btnMute.setOnClickListener {
            val nextMuted = !isMuted
            sendCommand("setMuted", JSONObject().put("muted", nextMuted))
        }
        btnDownload.setOnClickListener {
            sendCommand("getMediaInfo")
            statusText.text = "Inspecting media stream..."
        }
        btnScan.setOnClickListener {
            sendCommand("scan")
            statusText.text = "DOM scan triggered"
        }
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                when {
                    customView != null -> hideFullscreen()
                    webView.canGoBack() -> webView.goBack()
                    else -> {
                        isEnabled = false
                        onBackPressedDispatcher.onBackPressed()
                    }
                }
            }
        })
    }

    private fun showFullscreen(view: View, callback: WebChromeClient.CustomViewCallback) {
        if (customView != null) {
            callback.onCustomViewHidden()
            return
        }
        customView = view
        customViewCallback = callback
        mainContainer.visibility = View.GONE
        fullscreenContainer.addView(view)
        fullscreenContainer.visibility = View.VISIBLE
    }

    private fun hideFullscreen() {
        val current = customView ?: return
        fullscreenContainer.removeView(current)
        fullscreenContainer.visibility = View.GONE
        mainContainer.visibility = View.VISIBLE
        customViewCallback?.onCustomViewHidden()
        customView = null
        customViewCallback = null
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

    override fun onBridgeReady(state: BridgeState) {
        statusText.text = getString(R.string.status_ready)
        skippedAdsTotal = state.ads.adsSkipped
        updateAdsCounter()
        updatePlaybackUi(state.video)
    }

    override fun onAdEvent(event: AdEvent) {
        statusText.text = "Ad: ${event.type}"
        if (event.totalSkipped >= 0) {
            skippedAdsTotal = event.totalSkipped
            updateAdsCounter()
        }
    }

    override fun onVideoEvent(event: VideoEvent) {
        statusText.text = "Video: ${event.type}"
        updatePlaybackUi(event.video)
    }

    override fun onMediaInfo(mediaInfo: MediaInfo) {
        when (val result = downloader.enqueueDownload(mediaInfo)) {
            is DownloadResult.Queued -> {
                val msg = "${getString(R.string.download_started)}: ${result.fileName}"
                statusText.text = msg
                Toast.makeText(this, msg, Toast.LENGTH_SHORT).show()
            }
            is DownloadResult.Rejected -> {
                val msg = getString(R.string.download_unavailable)
                statusText.text = msg
                Toast.makeText(this, result.reason, Toast.LENGTH_SHORT).show()
            }
        }
    }

    override fun onLog(logJson: String) {
        Log.d(TAG, logJson)
    }

    private fun updateAdsCounter() {
        adsCounterText.text = getString(R.string.ads_count_format, skippedAdsTotal)
    }

    private fun updatePlaybackUi(video: VideoState) {
        isPaused = video.paused
        isMuted = video.muted
        btnPlayPause.setImageResource(if (isPaused) R.drawable.ic_play else R.drawable.ic_pause)
        btnPlayPause.contentDescription = getString(if (isPaused) R.string.btn_play else R.string.btn_pause)
        btnMute.alpha = if (isMuted) 0.45f else 1.0f
    }

    override fun onDestroy() {
        hideFullscreen()
        webView.removeJavascriptInterface(JS_INTERFACE_NAME)
        webView.destroy()
        super.onDestroy()
    }

    companion object {
        private const val TAG = "YouTubeWebViewBridge"
        private const val JS_INTERFACE_NAME = "AndroidBridge"
        private const val YOUTUBE_HOME_URL = "https://m.youtube.com"
    }
}
