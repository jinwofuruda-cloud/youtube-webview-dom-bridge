'use strict';

const suites = [
  { name: 'ad_detector', mod: require('./test_ad_detector') },
  { name: 'video_hooks', mod: require('./test_video_hooks') },
  { name: 'bridge', mod: require('./test_bridge') }
];

let failed = 0;
for (let i = 0; i < suites.length; i++) {
  const suite = suites[i];
  try {
    suite.mod.run();
  } catch (err) {
    failed++;
    console.error('FAIL: ' + suite.name + ' -> ' + (err && err.stack ? err.stack : err));
  }
}

if (failed > 0) {
  console.error('Test suite failed with ' + failed + ' failing suite(s).');
  process.exit(1);
}

console.log('ALL ' + suites.length + ' TEST SUITES PASSED.');
process.exit(0);
