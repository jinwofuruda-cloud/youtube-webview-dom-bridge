'use strict';

class BridgeLogger {
  constructor(options) {
    const opts = options || {};
    this.maxEntries = typeof opts.maxEntries === 'number' ? opts.maxEntries : 100;
    this.onNativeLog = typeof opts.onNativeLog === 'function' ? opts.onNativeLog : null;
    this.entries = [];
  }

  _record(level, message, meta) {
    const entry = {
      timestamp: Date.now(),
      level: level,
      message: String(message),
      meta: meta !== undefined ? meta : null
    };
    this.entries.push(entry);
    if (this.entries.length > this.maxEntries) {
      this.entries.shift();
    }
    if (this.onNativeLog) {
      try {
        this.onNativeLog(entry);
      } catch (_err) {
        // Never let a native logging callback break WebView execution
      }
    }
    return entry;
  }

  info(message, meta) {
    return this._record('INFO', message, meta);
  }

  warn(message, meta) {
    return this._record('WARN', message, meta);
  }

  error(message, meta) {
    return this._record('ERROR', message, meta);
  }

  getEntries() {
    return this.entries.slice();
  }

  clear() {
    this.entries.length = 0;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { BridgeLogger };
}
