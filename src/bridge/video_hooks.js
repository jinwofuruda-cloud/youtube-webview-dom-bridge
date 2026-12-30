'use strict';

const VIDEO_EVENTS = ['play', 'pause', 'ended', 'timeupdate', 'ratechange', 'loadedmetadata', 'volumechange'];

class VideoHooks {
  constructor(doc, config, logger, onVideoEvent) {
    this.doc = doc;
    this.config = config;
    this.logger = logger;
    this.onVideoEvent = typeof onVideoEvent === 'function' ? onVideoEvent : null;
    this.video = null;
    this.listeners = [];
    this.lastTimeUpdateEmit = 0;
  }

  findVideo() {
    if (!this.doc || typeof this.doc.querySelector !== 'function') {
      return null;
    }
    return this.doc.querySelector(this.config.videoSelector);
  }

  attach(videoEl) {
    const target = videoEl || this.findVideo();
    if (!target) {
      return false;
    }
    if (this.video === target) {
      return true;
    }
    this.detach();
    this.video = target;

    for (let i = 0; i < VIDEO_EVENTS.length; i++) {
      const eventName = VIDEO_EVENTS[i];
      const handler = () => this._handleEvent(eventName);
      target.addEventListener(eventName, handler);
      this.listeners.push({ eventName: eventName, handler: handler });
    }

    this.logger.info('Attached video hooks', { src: target.currentSrc || target.src || '' });
    this._emit('VIDEO_ATTACHED', this.getState());
    return true;
  }

  detach() {
    if (this.video && typeof this.video.removeEventListener === 'function') {
      for (let i = 0; i < this.listeners.length; i++) {
        const item = this.listeners[i];
        this.video.removeEventListener(item.eventName, item.handler);
      }
    }
    this.listeners = [];
    this.video = null;
  }

  _handleEvent(eventName) {
    if (eventName === 'timeupdate') {
      const now = Date.now();
      if (now - this.lastTimeUpdateEmit < this.config.stateThrottleMs) {
        return;
      }
      this.lastTimeUpdateEmit = now;
    }
    this._emit('VIDEO_' + eventName.toUpperCase(), this.getState());
  }

  _emit(type, payload) {
    if (this.onVideoEvent) {
      this.onVideoEvent(Object.assign({ type: type, timestamp: Date.now() }, payload || {}));
    }
  }

  getState() {
    const v = this.video || this.findVideo();
    if (!v) {
      return {
        attached: false,
        paused: true,
        ended: false,
        muted: false,
        currentTime: 0,
        duration: 0,
        playbackRate: 1,
        volume: 1,
        src: ''
      };
    }
    return {
      attached: true,
      paused: Boolean(v.paused),
      ended: Boolean(v.ended),
      muted: Boolean(v.muted),
      currentTime: typeof v.currentTime === 'number' ? v.currentTime : 0,
      duration: typeof v.duration === 'number' && isFinite(v.duration) ? v.duration : 0,
      playbackRate: typeof v.playbackRate === 'number' ? v.playbackRate : 1,
      volume: typeof v.volume === 'number' ? v.volume : 1,
      src: v.currentSrc || v.src || ''
    };
  }

  executeCommand(command, args) {
    const v = this.video || this.findVideo();
    if (!v) {
      return { ok: false, error: 'NO_VIDEO_ELEMENT' };
    }
    const params = args || {};
    switch (command) {
      case 'play':
        if (typeof v.play === 'function') v.play();
        return { ok: true, state: this.getState() };
      case 'pause':
        if (typeof v.pause === 'function') v.pause();
        return { ok: true, state: this.getState() };
      case 'seek': {
        const target = Number(params.time);
        if (!isFinite(target) || target < 0) {
          return { ok: false, error: 'INVALID_SEEK_TIME' };
        }
        const max = typeof v.duration === 'number' && isFinite(v.duration) && v.duration > 0
          ? v.duration
          : target;
        v.currentTime = Math.min(target, max);
        return { ok: true, state: this.getState() };
      }
      case 'setPlaybackRate': {
        const rate = Number(params.rate);
        if (!isFinite(rate) || rate <= 0 || rate > 16) {
          return { ok: false, error: 'INVALID_PLAYBACK_RATE' };
        }
        v.playbackRate = rate;
        return { ok: true, state: this.getState() };
      }
      case 'setMuted':
        v.muted = Boolean(params.muted);
        return { ok: true, state: this.getState() };
      case 'setVolume': {
        const vol = Number(params.volume);
        if (!isFinite(vol) || vol < 0 || vol > 1) {
          return { ok: false, error: 'INVALID_VOLUME' };
        }
        v.volume = vol;
        return { ok: true, state: this.getState() };
      }
      default:
        return { ok: false, error: 'UNKNOWN_COMMAND' };
    }
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { VideoHooks, VIDEO_EVENTS };
}
