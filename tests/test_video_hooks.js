'use strict';

const assert = require('assert');
const { createConfig } = require('../src/bridge/config');
const { BridgeLogger } = require('../src/bridge/logger');
const { VideoHooks } = require('../src/bridge/video_hooks');
const { MockElement, createMockEnvironment } = require('./mock_dom');

function run() {
  // 1. Attaches listeners and emits VIDEO_PLAY / VIDEO_PAUSE
  {
    const { doc } = createMockEnvironment();
    const video = new MockElement('VIDEO', { src: 'https://example.com/v.mp4', duration: 120 });
    doc._setSelector('video.html5-main-video, video', video);

    const events = [];
    const hooks = new VideoHooks(doc, createConfig({ stateThrottleMs: 0 }), new BridgeLogger(), (e) => events.push(e));
    assert.strictEqual(hooks.attach(), true);
    video.play();
    video.pause();

    assert.ok(events.some((e) => e.type === 'VIDEO_ATTACHED'));
    assert.ok(events.some((e) => e.type === 'VIDEO_PLAY'));
    assert.ok(events.some((e) => e.type === 'VIDEO_PAUSE'));
  }

  // 2. Executes valid playback commands and rejects invalid args
  {
    const { doc } = createMockEnvironment();
    const video = new MockElement('VIDEO', { duration: 100, currentTime: 0, playbackRate: 1, volume: 0.8 });
    doc._setSelector('video.html5-main-video, video', video);
    const hooks = new VideoHooks(doc, createConfig(), new BridgeLogger());
    hooks.attach(video);

    assert.strictEqual(hooks.executeCommand('play').ok, true);
    assert.strictEqual(video.paused, false);

    assert.strictEqual(hooks.executeCommand('seek', { time: 45 }).state.currentTime, 45);
    assert.strictEqual(hooks.executeCommand('seek', { time: 999 }).state.currentTime, 100);
    assert.strictEqual(hooks.executeCommand('seek', { time: -5 }).ok, false);

    assert.strictEqual(hooks.executeCommand('setPlaybackRate', { rate: 1.5 }).state.playbackRate, 1.5);
    assert.strictEqual(hooks.executeCommand('setPlaybackRate', { rate: 25 }).ok, false);

    assert.strictEqual(hooks.executeCommand('setMuted', { muted: true }).state.muted, true);
    assert.strictEqual(hooks.executeCommand('setVolume', { volume: 0.5 }).state.volume, 0.5);
    assert.strictEqual(hooks.executeCommand('setVolume', { volume: 2 }).ok, false);

    assert.strictEqual(hooks.executeCommand('unknownCmd').error, 'UNKNOWN_COMMAND');
  }

  // 3. Returns clean default state when no video exists
  {
    const { doc } = createMockEnvironment();
    const hooks = new VideoHooks(doc, createConfig(), new BridgeLogger());
    assert.strictEqual(hooks.getState().attached, false);
    assert.strictEqual(hooks.executeCommand('play').error, 'NO_VIDEO_ELEMENT');
  }

  console.log('PASS: test_video_hooks (3 cases)');
}

module.exports = { run };
