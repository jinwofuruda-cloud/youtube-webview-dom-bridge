package com.ytbridge.webview

import android.app.DownloadManager
import android.content.Context
import android.net.Uri
import android.os.Environment

sealed class DownloadResult {
    data class Queued(val downloadId: Long, val fileName: String) : DownloadResult()
    data class Rejected(val reason: String) : DownloadResult()
}

class MediaDownloadManager(private val context: Context) {

    fun sanitizeFileName(rawTitle: String, fallbackId: String): String {
        val base = rawTitle.trim().ifEmpty { fallbackId.ifEmpty { "youtube_media" } }
        val cleaned = base
            .replace(Regex("[^a-zA-Z0-9._-]+"), "_")
            .trim('_')
            .take(64)
        val safe = cleaned.ifEmpty { "youtube_media" }
        return if (safe.endsWith(".mp4", ignoreCase = true)) safe else "$safe.mp4"
    }

    fun enqueueDownload(mediaInfo: MediaInfo): DownloadResult {
        val url = mediaInfo.mediaUrl.trim()
        if (!mediaInfo.downloadable || !url.startsWith("https://", ignoreCase = true)) {
            return DownloadResult.Rejected("Stream URL is not a direct HTTPS file (blob/MSE)")
        }

        val fileName = sanitizeFileName(mediaInfo.title, mediaInfo.videoId)
        val manager = context.getSystemService(Context.DOWNLOAD_SERVICE) as? DownloadManager
            ?: return DownloadResult.Rejected("DownloadManager service unavailable")

        return runCatching {
            val request = DownloadManager.Request(Uri.parse(url))
                .setTitle(mediaInfo.title.ifBlank { fileName })
                .setDescription("Downloading media via YouTube Bridge")
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .setAllowedOverMetered(true)
                .setAllowedOverRoaming(true)
                .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName)
            val id = manager.enqueue(request)
            DownloadResult.Queued(id, fileName)
        }.getOrElse { err ->
            DownloadResult.Rejected(err.message ?: "Failed to queue download")
        }
    }
}
