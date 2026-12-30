'use strict';

const assert = require('assert');
const { createConfig } = require('../src/bridge/config');
const { BridgeLogger } = require('../src/bridge/logger');
const { AdDetector } = require('../src/bridge/ad_detector');
const { MockElement, createMockEnvironment } = require('./mock_dom');

function run() {
  // 1. Detects ad via player .ad-showing class and clicks skip button
  {
    const { doc } = createMockEnvironment();
    const player = new MockElement('DIV', { id: 'movie_player', classes: ['ad-showing'] });
    const skipBtn = new MockElement('BUTTON', { classes: ['ytp-skip-ad-button'] });
    const video = new MockElement('VIDEO', { duration: 30, currentTime: 2, playbackRate: 1, muted: false });
    doc._setSelector('#movie_player', player);
    doc._setSelector('.ytp-skip-ad-button', skipBtn);

    const events = [];
    const detector = new AdDetector(doc, createConfig(), new BridgeLogger(), (e) => events.push(e));
    const res = detector.process(video);

    assert.strictEqual(res.adPlaying, true);
    assert.strictEqual(res.skipped, true);
    assert.strictEqual(skipBtn.clickCount, 1);
    assert.strictEqual(detector.getStats().adsDetected, 1);
    assert.strictEqual(detector.getStats().adsSkipped, 1);
    assert.ok(events.some((e) => e.type === 'AD_STARTED'));
    assert.ok(events.some((e) => e.type === 'AD_SKIPPED'));
  }

  // 2. Falls back to mute and fast-forward when skip button is absent
  {
    const { doc } = createMockEnvironment();
    const overlay = new MockElement('DIV', { classes: ['ytp-ad-player-overlay'] });
    const video = new MockElement('VIDEO', { duration: 15, currentTime: 1, playbackRate: 1, muted: false });
    doc._setSelector('.ytp-ad-player-overlay', overlay);

    const detector = new AdDetector(doc, createConfig(), new BridgeLogger());
    const res = detector.process(video);

    assert.strictEqual(res.adPlaying, true);
    assert.strictEqual(res.skipped, false);
    assert.strictEqual(res.muted, true);
    assert.strictEqual(res.fastForwarded, true);
    assert.strictEqual(video.muted, true);
    assert.strictEqual(video.playbackRate, 16);
    assert.strictEqual(video.currentTime, 15);

    // Ad finishes -> restores original playbackRate and muted state
    doc._setSelector('.ytp-ad-player-overlay', null);
    const after = detector.process(video);
    assert.strictEqual(after.adPlaying, false);
    assert.strictEqual(video.playbackRate, 1);
    assert.strictEqual(video.muted, false);
  }

  // 3. Hides banner ad elements only once
  {
    const { doc } = createMockEnvironment();
    const banner1 = new MockElement('DIV', { style: { display: 'block' } });
    const banner2 = new MockElement('DIV', { style: { display: 'block' } });
    doc._setSelectorAll('.ytp-ad-overlay-container', [banner1, banner2]);

    const detector = new AdDetector(doc, createConfig(), new BridgeLogger());
    const firstCount = detector.hideBanners();
    const secondCount = detector.hideBanners();

    assert.strictEqual(firstCount, 2);
    assert.strictEqual(secondCount, 0);
    assert.strictEqual(banner1.style.display, 'none');
    assert.strictEqual(banner2.style.display, 'none');
    assert.strictEqual(detector.getStats().bannersHidden, 2);
  }

  // 4. Ignores disabled skip button
  {
    const { doc } = createMockEnvironment();
    const disabledBtn = new MockElement('BUTTON', { disabled: true });
    doc._setSelector('.ytp-ad-skip-button', disabledBtn);
    const detector = new AdDetector(doc, createConfig(), new BridgeLogger());
    assert.strictEqual(detector.findSkipButton(), null);
  }

  console.log('PASS: test_ad_detector (4 cases)');
}

module.exports = { run };
