'use strict';
const assert = require('assert/strict');
const { isCertified, countUncertified } = require('../scripts/check-tournament-summaries-v2');

const valid = { competitorsCountVersion: 2, competitorsCount: 120, teamsCount: 60,
  waitlistCount: 0, categoryCount: 7 };
assert.equal(isCertified(valid), true);
assert.equal(isCertified({ ...valid, requiresFullRead: true }), false);
assert.equal(isCertified({ ...valid, competitorsCountVersion: 1 }), false);
assert.equal(isCertified({ ...valid, categoryCount: null }), false);
assert.deepEqual(countUncertified([
  { ...valid, id: 'visible' }, {}, { ...valid, isSandbox: true }, { ...valid, testModeEnabled: true },
  { ...valid, id: 'root-test-mode' }
], new Set(['root-test-mode'])), { total: 2, uncertified: 1 });
console.log('✅ gate de publicação exige contagem v2 completa');
