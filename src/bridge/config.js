'use strict';

const DEFAULT_CONFIG = Object.freeze({
  bridgeNamespace: '__YT_BRIDGE__',
  nativeInterfaceName: 'AndroidBridge',
  adContainerSelectors: [
    '.ad-showing',
    '.ad-interrupting',
    '#movie_player.ad-showing',
    '.ytp-ad-player-overlay',
    '.ytp-ad-player-overlay-layout',
    '.video-ads .ad-container'
  ],
  skipButtonSelectors: [
    '.ytp-skip-ad-button',
    '.ytp-ad-skip-button-modern',
    '.ytp-ad-skip-button',
    'button[class*="skip-button"]'
  ],
  bannerAdSelectors: [
    '.ytp-ad-overlay-container',
    '.ytp-ad-image-overlay',
    '.ytp-ad-text-overlay',
    'ytd-ad-slot-renderer',
    'ytd-banner-promo-renderer',
    'ytd-display-ad-renderer'
  ],
  playerSelectors: [
    '#movie_player',
    '.html5-video-player'
  ],
  videoSelector: 'video.html5-main-video, video',
  adSkipDelayMs: 50,
  stateThrottleMs: 500,
  maxLogEntries: 100,
  adFastForwardRate: 16,
  enableAutoMuteAd: true,
  enableAutoFastForward: true,
  enableBannerHiding: true
});

function createConfig(overrides) {
  const merged = Object.assign({}, DEFAULT_CONFIG, overrides || {});
  merged.adContainerSelectors = Array.isArray(merged.adContainerSelectors)
    ? merged.adContainerSelectors.slice()
    : DEFAULT_CONFIG.adContainerSelectors.slice();
  merged.skipButtonSelectors = Array.isArray(merged.skipButtonSelectors)
    ? merged.skipButtonSelectors.slice()
    : DEFAULT_CONFIG.skipButtonSelectors.slice();
  merged.bannerAdSelectors = Array.isArray(merged.bannerAdSelectors)
    ? merged.bannerAdSelectors.slice()
    : DEFAULT_CONFIG.bannerAdSelectors.slice();
  merged.playerSelectors = Array.isArray(merged.playerSelectors)
    ? merged.playerSelectors.slice()
    : DEFAULT_CONFIG.playerSelectors.slice();
  return merged;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { DEFAULT_CONFIG, createConfig };
}
