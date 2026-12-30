'use strict';

class MockClassList {
  constructor(initial) {
    this._set = new Set(initial || []);
  }
  add(name) { this._set.add(name); }
  remove(name) { this._set.delete(name); }
  contains(name) { return this._set.has(name); }
}

class MockElement {
  constructor(tagName, attrs) {
    this.tagName = String(tagName || 'DIV').toUpperCase();
    this.id = (attrs && attrs.id) || '';
    this.classList = new MockClassList((attrs && attrs.classes) || []);
    this.style = Object.assign({}, (attrs && attrs.style) || {});
    this.dataset = Object.assign({}, (attrs && attrs.dataset) || {});
    this.disabled = Boolean(attrs && attrs.disabled);
    this._listeners = new Map();
    this.clickCount = 0;
    this.paused = true;
    this.ended = false;
    this.muted = false;
    this.currentTime = 0;
    this.duration = 0;
    this.playbackRate = 1;
    this.volume = 1;
    this.src = (attrs && attrs.src) || '';
    this.currentSrc = this.src;
    Object.assign(this, attrs || {});
    if (attrs && attrs.classes) {
      this.classList = new MockClassList(attrs.classes);
    }
  }

  addEventListener(eventName, handler) {
    if (!this._listeners.has(eventName)) {
      this._listeners.set(eventName, []);
    }
    this._listeners.get(eventName).push(handler);
  }

  removeEventListener(eventName, handler) {
    const list = this._listeners.get(eventName);
    if (!list) return;
    const idx = list.indexOf(handler);
    if (idx !== -1) list.splice(idx, 1);
  }

  dispatchEvent(eventName) {
    const list = this._listeners.get(eventName) || [];
    for (let i = 0; i < list.length; i++) {
      list[i]({ type: eventName, target: this });
    }
  }

  click() {
    if (!this.disabled) {
      this.clickCount++;
      this.dispatchEvent('click');
    }
  }

  play() {
    this.paused = false;
    this.dispatchEvent('play');
  }

  pause() {
    this.paused = true;
    this.dispatchEvent('pause');
  }
}

class MockMutationObserver {
  constructor(callback) {
    this.callback = callback;
    this.observedTarget = null;
    this.observedOptions = null;
    this.disconnected = false;
    MockMutationObserver.instances.push(this);
  }
  observe(target, options) {
    this.observedTarget = target;
    this.observedOptions = options;
  }
  disconnect() {
    this.disconnected = true;
  }
  trigger(mutations) {
    if (!this.disconnected && typeof this.callback === 'function') {
      this.callback(mutations || [{}]);
    }
  }
}
MockMutationObserver.instances = [];

function createMockEnvironment() {
  MockMutationObserver.instances = [];
  const selectorMap = new Map();
  const selectorAllMap = new Map();
  const winListeners = new Map();
  const nativeCalls = [];

  const doc = {
    documentElement: new MockElement('HTML'),
    querySelector(selector) {
      return selectorMap.get(selector) || null;
    },
    querySelectorAll(selector) {
      return selectorAllMap.get(selector) || [];
    },
    _setSelector(selector, el) {
      if (el === null) selectorMap.delete(selector);
      else selectorMap.set(selector, el);
    },
    _setSelectorAll(selector, list) {
      selectorAllMap.set(selector, list || []);
    }
  };

  const nativeBridge = {
    onBridgeReady(json) { nativeCalls.push({ method: 'onBridgeReady', data: JSON.parse(json) }); },
    onAdEvent(json) { nativeCalls.push({ method: 'onAdEvent', data: JSON.parse(json) }); },
    onVideoEvent(json) { nativeCalls.push({ method: 'onVideoEvent', data: JSON.parse(json) }); },
    onLog(json) { nativeCalls.push({ method: 'onLog', data: JSON.parse(json) }); }
  };

  const win = {
    location: { href: 'https://m.youtube.com/watch?v=dQw4w9WgXcQ' },
    MutationObserver: MockMutationObserver,
    AndroidBridge: nativeBridge,
    addEventListener(eventName, handler) {
      if (!winListeners.has(eventName)) winListeners.set(eventName, []);
      winListeners.get(eventName).push(handler);
    },
    removeEventListener(eventName, handler) {
      const list = winListeners.get(eventName);
      if (!list) return;
      const idx = list.indexOf(handler);
      if (idx !== -1) list.splice(idx, 1);
    },
    dispatchEvent(eventName) {
      const list = winListeners.get(eventName) || [];
      for (let i = 0; i < list.length; i++) {
        list[i]({ type: eventName });
      }
    }
  };

  return { win, doc, nativeCalls, MockMutationObserver };
}

module.exports = { MockElement, MockMutationObserver, createMockEnvironment };
