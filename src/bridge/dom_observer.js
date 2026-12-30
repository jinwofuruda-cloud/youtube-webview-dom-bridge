'use strict';

const NAV_EVENTS = ['yt-navigate-finish', 'popstate', 'hashchange'];

class DomObserver {
  constructor(win, doc, logger, onMutation) {
    this.win = win;
    this.doc = doc;
    this.logger = logger;
    this.onMutation = typeof onMutation === 'function' ? onMutation : null;
    this.observer = null;
    this.navHandlers = [];
    this.active = false;
  }

  start() {
    if (this.active) {
      return true;
    }
    const MutationObserverCtor = (this.win && this.win.MutationObserver) || (typeof MutationObserver !== 'undefined' ? MutationObserver : null);
    if (MutationObserverCtor && this.doc && this.doc.documentElement) {
      this.observer = new MutationObserverCtor((mutations) => {
        if (this.onMutation) {
          this.onMutation({ reason: 'mutation', count: mutations ? mutations.length : 0 });
        }
      });
      this.observer.observe(this.doc.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'style', 'disabled', 'src']
      });
    }

    if (this.win && typeof this.win.addEventListener === 'function') {
      for (let i = 0; i < NAV_EVENTS.length; i++) {
        const eventName = NAV_EVENTS[i];
        const handler = () => {
          if (this.onMutation) {
            this.onMutation({ reason: 'navigation', event: eventName });
          }
        };
        this.win.addEventListener(eventName, handler);
        this.navHandlers.push({ eventName: eventName, handler: handler });
      }
    }

    this.active = true;
    this.logger.info('DOM observer started');
    return true;
  }

  stop() {
    if (this.observer && typeof this.observer.disconnect === 'function') {
      this.observer.disconnect();
      this.observer = null;
    }
    if (this.win && typeof this.win.removeEventListener === 'function') {
      for (let i = 0; i < this.navHandlers.length; i++) {
        const item = this.navHandlers[i];
        this.win.removeEventListener(item.eventName, item.handler);
      }
    }
    this.navHandlers = [];
    this.active = false;
    this.logger.info('DOM observer stopped');
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { DomObserver, NAV_EVENTS };
}
