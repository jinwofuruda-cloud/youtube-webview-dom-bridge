'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { YouTubeDOMBridge } = require('../src/bridge/bridge');
const { MockElement, createMockEnvironment } = require('./mock_dom');

function run() {
  // 1. Full bridge lifecycle: init, mutation trigger, native commands, destroy
  {
    const env = createMockEnvironment();
    env.doc.title = 'Sample Video - YouTube';
    const video = new MockElement('VIDEO', { src: 'https://cdn.example.com/sample.mp4', duration: 60 });
    const player = new MockElement('DIV', { id: 'movie_player', classes: [] });
    const skipBtn = new MockElement('BUTTON', { classes: ['ytp-skip-ad-button'] });
    env.doc._setSelector('video.html5-main-video, video', video);
    env.doc._setSelector('#movie_player', player);

    const bridge = new YouTubeDOMBridge({ window: env.win, document: env.doc });
    const state = bridge.init();

    assert.strictEqual(state.initialized, true);
    assert.strictEqual(state.video.attached, true);
    assert.strictEqual(env.win.__YT_BRIDGE__, bridge);
    assert.ok(env.nativeCalls.some((c) => c.method === 'onBridgeReady'));

    // Simulate ad appearing via MutationObserver
    player.classList.add('ad-showing');
    env.doc._setSelector('.ytp-skip-ad-button', skipBtn);
    env.MockMutationObserver.instances[0].trigger([{}]);
    assert.strictEqual(skipBtn.clickCount, 1);

    // Native JSON commands
    const seekRes = bridge.handleNativeCommand(JSON.stringify({ command: 'seek', args: { time: 20 } }));
    assert.strictEqual(seekRes.ok, true);
    assert.strictEqual(seekRes.state.currentTime, 20);
    assert.strictEqual(bridge.handleNativeCommand('{bad-json').error, 'INVALID_JSON');
    assert.strictEqual(bridge.handleNativeCommand({}).error, 'MISSING_COMMAND');

    // Media info extraction for Android downloader
    const mediaRes = bridge.handleNativeCommand({ command: 'getMediaInfo' });
    assert.strictEqual(mediaRes.ok, true);
    assert.strictEqual(mediaRes.media.videoId, 'dQw4w9WgXcQ');
    assert.strictEqual(mediaRes.media.title, 'Sample Video');
    assert.strictEqual(mediaRes.media.downloadable, true);

    // SPA navigation event triggers scan
    env.win.dispatchEvent('yt-navigate-finish');
    assert.strictEqual(bridge.handleNativeCommand({ command: 'getState' }).ok, true);

    // Cleanup
    bridge.destroy();
    assert.strictEqual(bridge.initialized, false);
    assert.strictEqual(env.win.__YT_BRIDGE__, undefined);
    assert.strictEqual(env.MockMutationObserver.instances[0].disconnected, true);
  }

  // 2. Smoke-test built dist/bridge.bundle.js in isolated VM context
  {
    const bundlePath = path.resolve(__dirname, '..', 'dist', 'bridge.bundle.js');
    assert.ok(fs.existsSync(bundlePath), 'dist/bridge.bundle.js must exist before running tests');
    const code = fs.readFileSync(bundlePath, 'utf8');
    const env = createMockEnvironment();
    const video = new MockElement('VIDEO', { duration: 45 });
    env.doc._setSelector('video.html5-main-video, video', video);

    const context = vm.createContext({
      window: env.win,
      document: env.doc,
      console: console,
      Date: Date,
      Object: Object,
      Array: Array,
      Number: Number,
      Boolean: Boolean,
      String: String,
      JSON: JSON,
      Math: Math,
      isFinite: isFinite
    });
    vm.runInContext(code, context, { filename: 'bridge.bundle.js' });
    assert.ok(env.win.__YT_BRIDGE__, 'Bundle must initialize window.__YT_BRIDGE__');
    assert.strictEqual(env.win.__YT_BRIDGE__.getState().initialized, true);
    assert.strictEqual(env.win.__YT_BRIDGE__.getState().video.attached, true);
  }

  console.log('PASS: test_bridge (2 cases)');
}

module.exports = { run };
