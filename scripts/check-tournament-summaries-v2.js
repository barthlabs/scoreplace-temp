#!/usr/bin/env node
'use strict';

function isCertified(summary) {
  return !!summary && summary.requiresFullRead !== true && summary.competitorsCountVersion === 2 &&
    Number.isFinite(summary.competitorsCount) && summary.competitorsCount >= 0 &&
    Number.isFinite(summary.teamsCount) && summary.teamsCount >= 0 &&
    Number.isFinite(summary.waitlistCount) && summary.waitlistCount >= 0 &&
    Number.isFinite(summary.categoryCount) && summary.categoryCount >= 0;
}

function countUncertified(summaries, testModeIds) {
  const excluded = testModeIds instanceof Set ? testModeIds : new Set();
  let total = 0, uncertified = 0;
  for (const summary of summaries) {
    if (!summary || summary.isSandbox === true || summary.testModeEnabled === true || excluded.has(summary.id)) continue;
    total++;
    if (!isCertified(summary)) uncertified++;
  }
  return { total, uncertified };
}

module.exports = { isCertified, countUncertified };

if (require.main === module) {
  if (!process.env.SP_FIREBASE_COFRE) {
    const { spawnSync } = require('node:child_process');
    const root = require('node:path').resolve(__dirname, '..');
    const helper = require('node:path').join(root, 'scripts/firebase-credencial-persistente.sh');
    const command = 'set -e; source "$1"; sp_preparar_credencial_firebase "$2" "$3"; node "$4" --internal-persistent-credential';
    const child = spawnSync('bash', ['-c', command, 'summary-v2-gate', helper, root, 'scoreplace-app', __filename], {
      stdio: 'inherit', env: process.env
    });
    process.exit(child.status == null ? 1 : child.status);
  }

  const admin = require('../functions/node_modules/firebase-admin');
  admin.initializeApp({ projectId: 'scoreplace-app' });
  const db = admin.firestore();
  Promise.all([
    db.collection('tournaments_summary').get(),
    db.collection('tournaments').select('testModeEnabled').get()
  ]).then(([snapshot, roots]) => {
    const testModeIds = new Set(roots.docs.filter((doc) => doc.get('testModeEnabled') === true).map((doc) => doc.id));
    const result = countUncertified(snapshot.docs.map((doc) => Object.assign({ id: doc.id }, doc.data())), testModeIds);
    console.log(`Resumos visíveis verificados: ${result.total}; sem contagem v2 válida: ${result.uncertified}.`);
    if (result.uncertified) process.exitCode = 1;
  }).catch((error) => {
    console.error('Falha ao verificar os resumos v2 no Firestore:', error && error.code || 'erro de leitura');
    process.exitCode = 1;
  });
}
