package com.ytbridge.webview

import android.net.Uri
import android.util.Log
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient

class YouTubeWebViewClient(
    private val bridgeScriptProvider: () -> String
) : WebViewClient() {

    private val allowedHosts = setOf(
        "youtube.com",
        "m.youtube.com",
        "www.youtube.com",
        "music.youtube.com"
    )

    override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
        val host = request?.url?.host?.lowercase() ?: return true
        return !allowedHosts.contains(host)
    }

    override fun onPageFinished(view: WebView?, url: String?) {
        super.onPageFinished(view, url)
        if (view == null || url == null) return
        val host = Uri.parse(url).host?.lowercase() ?: return
        if (allowedHosts.contains(host)) {
            val script = bridgeScriptProvider()
            if (script.isNotBlank()) {
                view.evaluateJavascript(script, null)
            }
        }
    }

    override fun onReceivedError(
        view: WebView?,
        request: WebResourceRequest?,
        error: WebResourceError?
    ) {
        super.onReceivedError(view, request, error)
        if (request?.isForMainFrame == true) {
            Log.w(TAG, "Main frame error: ${error?.description}")
        }
    }

    companion object {
        private const val TAG = "YouTubeWebViewClient"
    }
}
