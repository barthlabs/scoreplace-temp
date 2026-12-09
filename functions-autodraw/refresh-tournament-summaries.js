#!/usr/bin/env node
'use strict';

/* Refresh seguro dos resumos derivados. A prévia não grava. Apply exige o digest
 * exato da prévia, salva backup local restrito e usa a transação do reconciliador. */
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const v8 = require('node:v8');
const admin = require('firebase-admin');
const Split = require('./vendor/tournament-split-core');
const Summary = require('./tournament-summary-core');
const Reconcile = require('./tournament-summary-reconcile');
const helpers = Summary.helpersDe(require('./draw-core')._window);

function stable(value) {
  if (!value) return null;
  const copy = Object.assign({}, value);
  delete copy.sourceVersionMicros;
  delete copy.requiresFullRead;
  return copy;
}
function digest(value) { return crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex'); }
function metricDelta(before, after, field) {
  const a = before && Number.isFinite(before[field]) ? before[field] : null;
  const b = after && Number.isFinite(after[field]) ? after[field] : null;
  return { before: a, after: b, delta: a == null || b == null ? null : b - a };
}

async function makePreview(db) {
  const roots = await db.collection('tournaments').select().get();
  const rows = [];
  for (const rootDoc of roots.docs) {
    const id = rootDoc.id;
    const root = rootDoc.data() || {};
    if (root.testModeEnabled === true || root.isSandbox === true) continue;
    const currentSnap = await db.collection('tournaments_summary').doc(id).get();
    const current = currentSnap.exists ? currentSnap.data() : null;
    try {
      const projection = await db.runTransaction((tx) => Reconcile.buildProjectionReadOnly({
        tx, db, tournamentId: id, split: Split, summaryCore: Summary, helpers
      }), { readOnly: true });
      if (projection.action !== 'projection-built') {
        rows.push({ id, action: projection.action, certified: false });
        continue;
      }
      const changed = JSON.stringify(stable(current)) !== JSON.stringify(stable(projection.next)) ||
        !!(current && current.requiresFullRead === true);
      rows.push({
        id, action: changed ? 'update' : 'unchanged', certified: true,
        competitors: metricDelta(current, projection.next, 'competitorsCount'),
        waitlist: metricDelta(current, projection.next, 'waitlistCount'),
        categories: metricDelta(current, projection.next, 'categoryCount'),
        registrations: metricDelta(current, projection.next, 'participantsCount'),
        pendingRegistrations: projection.registrationStatusCounts
          ? projection.registrationStatusCounts.pending || 0 : null,
        next: projection.next
      });
    } catch (error) {
      rows.push({ id, action: 'nao_certificado', certified: false,
        reason: String(error && (error.code || error.name) || 'projection-error') });
    }
  }
  rows.sort((a, b) => a.id.localeCompare(b.id));
  const publicRows = rows.map(({ next, ...row }) => row);
  return { rows, publicRows, previewDigest: digest(publicRows), counts: rows.reduce((acc, row) => {
    acc[row.action] = (acc[row.action] || 0) + 1;
    if (!row.certified) acc.uncertified++;
    return acc;
  }, { update: 0, unchanged: 0, uncertified: 0 }) };
}

async function main() {
  const apply = process.argv.includes('--apply');
  const acceptArg = process.argv.find((arg) => arg.startsWith('--accept-preview='));
  if (apply && !acceptArg) throw new Error('apply requer --accept-preview=<digest exibido na prévia>');
  if (!apply && acceptArg) throw new Error('--accept-preview só pode ser usado com --apply');

  admin.initializeApp({ projectId: 'scoreplace-app' });
  const db = admin.firestore();
  const preview = await makePreview(db);
  console.log(JSON.stringify({
    mode: apply ? 'apply' : 'dry-run', project: 'scoreplace-app',
    previewDigest: preview.previewDigest, counts: preview.counts,
    rows: preview.publicRows
  }, null, 2));
  if (preview.counts.uncertified) throw new Error('prévia contém torneios não certificados; nenhuma gravação foi feita');
  if (!apply) return;
  const expected = acceptArg.split('=').slice(1).join('=');
  if (!/^[a-f0-9]{64}$/.test(expected) || expected !== preview.previewDigest) {
    throw new Error('digest não corresponde à prévia atual; nenhuma gravação foi feita');
  }

  const summaries = [];
  for (const row of preview.rows) {
    const snap = await db.collection('tournaments_summary').doc(row.id).get();
    if (snap.exists) summaries.push({ id: row.id, data: snap.data() });
  }
  const backup = v8.serialize({ project: 'scoreplace-app', createdAt: new Date().toISOString(), summaries });
  const backupPath = path.join(os.tmpdir(), `scoreplace-summary-backup-${preview.previewDigest}.bin`);
  const fd = fs.openSync(backupPath, 'wx', 0o600);
  try { fs.writeFileSync(fd, backup); } finally { fs.closeSync(fd); }
  const backupDigest = crypto.createHash('sha256').update(backup).digest('hex');

  let written = 0;
  for (const row of preview.rows) {
    if (row.action !== 'update') continue;
    const result = await Reconcile.reconcile({ db, tournamentId: row.id, split: Split,
      summaryCore: Summary, helpers, expectedNext: row.next });
    if (result.action === 'written') written++;
    else if (result.action !== 'unchanged') throw new Error(`apply interrompido em ${row.id}: ${result.action}`);
  }
  console.log(JSON.stringify({ applied: true, updated: written, backupPath,
    backupSha256: backupDigest }, null, 2));
}

if (require.main === module) main().catch((error) => {
  console.error('Refresh de resumos interrompido:', String(error && (error.code || error.message) || 'erro'));
  process.exitCode = 1;
});

module.exports = { stable, digest, metricDelta, makePreview };
