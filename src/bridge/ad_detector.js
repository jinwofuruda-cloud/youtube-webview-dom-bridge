'use strict';

class AdDetector {
  constructor(doc, config, logger, onAdEvent) {
    this.doc = doc;
    this.config = config;
    this.logger = logger;
    this.onAdEvent = typeof onAdEvent === 'function' ? onAdEvent : null;
    this.stats = {
      adsDetected: 0,
      adsSkipped: 0,
      adsFastForwarded: 0,
      bannersHidden: 0
    };
    this.lastAdState = false;
    this.savedPlaybackRate = 1;
    this.savedMuted = false;
  }

  _queryFirst(selectors) {
    if (!this.doc || typeof this.doc.querySelector !== 'function') {
      return null;
    }
    for (let i = 0; i < selectors.length; i++) {
      const el = this.doc.querySelector(selectors[i]);
      if (el) {
        return el;
      }
    }
    return null;
  }

  _queryAll(selectors) {
    if (!this.doc || typeof this.doc.querySelectorAll !== 'function') {
      return [];
    }
    const results = [];
    for (let i = 0; i < selectors.length; i++) {
      const list = this.doc.querySelectorAll(selectors[i]);
      if (list && list.length) {
        for (let j = 0; j < list.length; j++) {
          results.push(list[j]);
        }
      }
    }
    return results;
  }

  _emit(type, payload) {
    if (this.onAdEvent) {
      this.onAdEvent(Object.assign({ type: type, timestamp: Date.now() }, payload || {}));
    }
  }

  isAdPlaying() {
    const player = this._queryFirst(this.config.playerSelectors);
    if (player && player.classList && typeof player.classList.contains === 'function') {
      if (player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting')) {
        return true;
      }
    }
    return Boolean(this._queryFirst(this.config.adContainerSelectors));
  }

  findSkipButton() {
    const btn = this._queryFirst(this.config.skipButtonSelectors);
    if (!btn) {
      return null;
    }
    if (btn.disabled) {
      return null;
    }
    return btn;
  }

  hideBanners() {
    if (!this.config.enableBannerHiding) {
      return 0;
    }
    const banners = this._queryAll(this.config.bannerAdSelectors);
    let hiddenCount = 0;
    for (let i = 0; i < banners.length; i++) {
      const el = banners[i];
      if (!el.dataset || el.dataset.ytBridgeHidden !== '1') {
        if (el.style) {
          el.style.display = 'none';
        }
        if (el.dataset) {
          el.dataset.ytBridgeHidden = '1';
        }
        hiddenCount++;
      }
    }
    if (hiddenCount > 0) {
      this.stats.bannersHidden += hiddenCount;
      this.logger.info('Hidden banner ad elements', { count: hiddenCount });
      this._emit('AD_BANNERS_HIDDEN', { count: hiddenCount });
    }
    return hiddenCount;
  }

  process(videoElement) {
    this.hideBanners();
    const adActive = this.isAdPlaying();
    const result = {
      adPlaying: adActive,
      skipped: false,
      fastForwarded: false,
      muted: false
    };

    if (adActive) {
      if (!this.lastAdState) {
        this.stats.adsDetected++;
        if (videoElement) {
          this.savedPlaybackRate = typeof videoElement.playbackRate === 'number' ? videoElement.playbackRate : 1;
          this.savedMuted = Boolean(videoElement.muted);
        }
        this.logger.info('Ad playback detected', { totalDetected: this.stats.adsDetected });
        this._emit('AD_STARTED', { totalDetected: this.stats.adsDetected });
      }

      const skipBtn = this.findSkipButton();
      if (skipBtn && typeof skipBtn.click === 'function') {
        skipBtn.click();
        this.stats.adsSkipped++;
        result.skipped = true;
        this.logger.info('Ad skipped via button click', { totalSkipped: this.stats.adsSkipped });
        this._emit('AD_SKIPPED', { method: 'button', totalSkipped: this.stats.adsSkipped });
      } else if (videoElement) {
        if (this.config.enableAutoMuteAd && !videoElement.muted) {
          videoElement.muted = true;
          result.muted = true;
        }
        if (this.config.enableAutoFastForward) {
          if (typeof videoElement.playbackRate === 'number' && videoElement.playbackRate < this.config.adFastForwardRate) {
            videoElement.playbackRate = this.config.adFastForwardRate;
            this.stats.adsFastForwarded++;
            result.fastForwarded = true;
          }
          if (typeof videoElement.duration === 'number' && isFinite(videoElement.duration) && videoElement.duration > 0) {
            if (videoElement.currentTime < videoElement.duration - 0.1) {
              videoElement.currentTime = videoElement.duration;
              result.fastForwarded = true;
            }
          }
        }
        if (result.fastForwarded) {
          this._emit('AD_FAST_FORWARDED', { rate: videoElement.playbackRate, muted: Boolean(videoElement.muted) });
        }
      }
    } else if (this.lastAdState) {
      if (videoElement) {
        videoElement.playbackRate = this.savedPlaybackRate;
        videoElement.muted = this.savedMuted;
      }
      this.logger.info('Ad playback finished; restored video settings');
      this._emit('AD_ENDED', {
        restoredRate: this.savedPlaybackRate,
        restoredMuted: this.savedMuted
      });
    }

    this.lastAdState = adActive;
    return result;
  }

  getStats() {
    return Object.assign({}, this.stats);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { AdDetector };
}
