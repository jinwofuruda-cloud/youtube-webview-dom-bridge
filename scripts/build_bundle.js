'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'src', 'bridge');
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_FILE = path.join(DIST_DIR, 'bridge.bundle.js');

const ORDER = [
  'config.js',
  'logger.js',
  'ad_detector.js',
  'video_hooks.js',
  'dom_observer.js',
  'bridge.js'
];

function stripModuleBoilerplate(source) {
  return source
    .replace(/^'use strict';\s*/m, '')
    .replace(/if\s*\(typeof require === 'function'[\s\S]*?\n\}\s*/m, '')
    .replace(/if\s*\(typeof module !== 'undefined' && module\.exports\)\s*\{[\s\S]*?\}\s*$/m, '')
    .trim();
}

function build() {
  const parts = [];
  parts.push('(function (window, document) {');
  parts.push('  "use strict";');
  parts.push('  if (window.__YT_BRIDGE__ && window.__YT_BRIDGE__.initialized) { return; }');
  parts.push('');

  for (let i = 0; i < ORDER.length; i++) {
    const fileName = ORDER[i];
    const fullPath = path.join(SRC_DIR, fileName);
    const raw = fs.readFileSync(fullPath, 'utf8');
    const cleaned = stripModuleBoilerplate(raw);
    parts.push('  // --- ' + fileName + ' ---');
    parts.push(cleaned.split('\n').map((line) => (line ? '  ' + line : '')).join('\n'));
    parts.push('');
  }

  parts.push('  var bridge = new YouTubeDOMBridge({');
  parts.push('    window: window,');
  parts.push('    document: document,');
  parts.push('    createConfig: createConfig,');
  parts.push('    BridgeLogger: BridgeLogger,');
  parts.push('    AdDetector: AdDetector,');
  parts.push('    VideoHooks: VideoHooks,');
  parts.push('    DomObserver: DomObserver');
  parts.push('  });');
  parts.push('  bridge.init();');
  parts.push('})(window, document);');
  parts.push('');

  const bundle = parts.join('\n');
  fs.mkdirSync(DIST_DIR, { recursive: true });
  fs.writeFileSync(OUT_FILE, bundle, 'utf8');
  console.log('Built ' + OUT_FILE + ' (' + Buffer.byteLength(bundle, 'utf8') + ' bytes)');
}

build();
