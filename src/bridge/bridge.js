'use strict';

let _configMod = null;
let _loggerMod = null;
let _adMod = null;
let _videoMod = null;
let _observerMod = null;

if (typeof require === 'function' && typeof module !== 'undefined' && module.exports) {
  _configMod = require('./config');
  _loggerMod = require('./logger');
  _adMod = require('./ad_detector');
  _videoMod = require('./video_hooks');
  _observerMod = require('./dom_observer');
}

class YouTubeDOMBridge {
  constructor(options) {
    const opts = options || {};
    this.win = opts.window || (typeof window !== 'undefined' ? window : null);
    this.doc = opts.document || (typeof document !== 'undefined' ? document : null);

    const createConfig = opts.createConfig || (_configMod && _configMod.createConfig);
    const BridgeLogger = opts.BridgeLogger || (_loggerMod && _loggerMod.BridgeLogger);
    const AdDetector = opts.AdDetector || (_adMod && _adMod.AdDetector);
    const VideoHooks = opts.VideoHooks || (_videoMod && _videoMod.VideoHooks);
    const DomObserver = opts.DomObserver || (_observerMod && _observerMod.DomObserver);

    this.config = createConfig(opts.config);
    this.logger = new BridgeLogger({
      maxEntries: this.config.maxLogEntries,
      onNativeLog: (entry) => this._postToNative('onLog', entry)
    });
    this.adDetector = new AdDetector(this.doc, this.config, this.logger, (event) => {
      this._postToNative('onAdEvent', event);
    });
    this.videoHooks = new VideoHooks(this.doc, this.config, this.logger, (event) => {
      this._postToNative('onVideoEvent', event);
    });
    this.domObserver = new DomObserver(this.win, this.doc, this.logger, (info) => {
      this.scan(info);
    });
    this.initialized = false;
  }

  _getNativeBridge() {
    if (!this.win) return null;
    return this.win[this.config.nativeInterfaceName] || null;
  }

  _postToNative(method, payload) {
    const native = this._getNativeBridge();
    if (native && typeof native[method] === 'function') {
      try {
        native[method](JSON.stringify(payload));
        return true;
      } catch (_err) {
        return false;
      }
    }
    return false;
  }

  _extractVideoId(url) {
    if (!url) return '';
    const vMatch = /[?&]v=([a-zA-Z0-9_-]{6,20})/.exec(url);
    if (vMatch) return vMatch[1];
    const shortsMatch = /\/shorts\/([a-zA-Z0-9_-]{6,20})/.exec(url);
    if (shortsMatch) return shortsMatch[1];
    const youtuMatch = /youtu\.be\/([a-zA-Z0-9_-]{6,20})/.exec(url);
    if (youtuMatch) return youtuMatch[1];
    return '';
  }

  getMediaInfo() {
    const url = this.win && this.win.location ? String(this.win.location.href || '') : '';
    const title = this.doc && this.doc.title ? String(this.doc.title).replace(/\s*-\s*YouTube$/i, '').trim() : 'youtube_video';
    const videoState = this.videoHooks.getState();
    const src = videoState.src || '';
    const isDirectHttp = /^https:\/\//i.test(src) && !/^blob:/i.test(src);
    return {
      videoId: this._extractVideoId(url),
      title: title || 'youtube_video',
      pageUrl: url,
      mediaUrl: src,
      duration: videoState.duration,
      downloadable: isDirectHttp
    };
  }

  init() {
    if (this.initialized) {
      return this.getState();
    }
    this.initialized = true;
    this.domObserver.start();
    this.scan({ reason: 'init' });
    if (this.win) {
      this.win[this.config.bridgeNamespace] = this;
    }
    this.logger.info('YouTubeDOMBridge initialized');
    this._postToNative('onBridgeReady', this.getState());
    return this.getState();
  }

  scan(info) {
    const video = this.videoHooks.findVideo();
    if (video) {
      this.videoHooks.attach(video);
    }
    const adResult = this.adDetector.process(video);
    return {
      reason: info ? info.reason : 'manual',
      videoAttached: Boolean(video),
      ad: adResult
    };
  }

  handleNativeCommand(rawCommand) {
    let parsed = rawCommand;
    if (typeof rawCommand === 'string') {
      try {
        parsed = JSON.parse(rawCommand);
      } catch (_err) {
        return { ok: false, error: 'INVALID_JSON' };
      }
    }
    if (!parsed || typeof parsed.command !== 'string') {
      return { ok: false, error: 'MISSING_COMMAND' };
    }
    if (parsed.command === 'getState') {
      return { ok: true, state: this.getState() };
    }
    if (parsed.command === 'getMediaInfo') {
      const info = this.getMediaInfo();
      this._postToNative('onMediaInfo', info);
      return { ok: true, media: info };
    }
    if (parsed.command === 'scan') {
      return { ok: true, scan: this.scan({ reason: 'native_command' }) };
    }
    return this.videoHooks.executeCommand(parsed.command, parsed.args);
  }

  getState() {
    return {
      initialized: this.initialized,
      url: this.win && this.win.location ? String(this.win.location.href || '') : '',
      video: this.videoHooks.getState(),
      ads: this.adDetector.getStats(),
      adPlaying: this.adDetector.isAdPlaying()
    };
  }

  destroy() {
    this.domObserver.stop();
    this.videoHooks.detach();
    this.initialized = false;
    if (this.win && this.win[this.config.bridgeNamespace] === this) {
      delete this.win[this.config.bridgeNamespace];
    }
    this.logger.info('YouTubeDOMBridge destroyed');
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { YouTubeDOMBridge };
}
