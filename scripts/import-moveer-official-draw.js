#!/usr/bin/env node
'use strict';

// Dry-run by default. --apply requires the exact manifest printed by a preview.
const fs = require('node:fs');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const XLSX = require('xlsx');
const admin = require('../functions/node_modules/firebase-admin');
const { credentialPath } = require('./firebase-service-account-token');
const { fingerprint } = require('../functions-autodraw/tournament-rehearsal');
const official = require('../functions-autodraw/external-official-draw-core');
const draw = require('../functions-autodraw/draw-core');
const ID = 'tour_1795032904592_b767e74d477070775d1086045c6bfe12';
const UID = require('../functions-autodraw/tournament-rehearsal').OWNER_UID;
// Chave pública do app Web, fornecida apenas no ambiente da operação.
const API_KEY = process.env.SP_FIREBASE_WEB_API_KEY || '';
const arg = key => (process.argv.find(item => item.startsWith('--' + key + '=')) || '').slice(key.length + 3);
const file = arg('file'), aliasesFile = arg('aliases'), target = arg('tournament') || ID;
const apply = process.argv.includes('--apply'), expected = arg('expected');
const fail = message => { throw new Error('Importação recusada: ' + message); };
if (!file || !aliasesFile || target !== ID || apply && !/^[a-f0-9]{64}$/.test(expected))
  fail('use --file=<xlsx> --aliases=<json> --tournament=<id>; --apply exige --expected=<manifesto>.');
if (process.env.FIRESTORE_EMULATOR_HOST) fail('ambiente do emulador ativo');
const source = fs.readFileSync(file), sourceHash = crypto.createHash('sha256').update(source).digest('hex');
const book = XLSX.read(source, { type:'buffer' });
if (book.SheetNames.length !== 1) fail('planilha com abas inesperadas');
const rows = XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { defval:'' });
const aliases = JSON.parse(fs.readFileSync(aliasesFile, 'utf8'));
const parsed = official.parseExport(rows, Object.keys(rows[0] || {}),
  { expected:{ games:116, finals:3, categories:7, athletes:80 } });
const credential = JSON.parse(fs.readFileSync(credentialPath(process.env), 'utf8'));
admin.initializeApp({ credential:admin.credential.cert(credential), projectId:'scoreplace-app' });
const db = admin.firestore(), ref = db.collection('tournaments').doc(target);
const stamp = snap => [snap.updateTime.seconds, snap.updateTime.nanoseconds];
const digestDocs = snap => snap.docs.map(doc => [doc.id, stamp(doc)])
  .sort((a,b) => a[0].localeCompare(b[0]));

async function readState() {
  const [root, registrations, matches, groups] = await Promise.all([
    ref.get(), ref.collection('registrations').get(), ref.collection('matches').get(),
    ref.collection('grupos').get()
  ]);
  if (!root.exists || matches.size || groups.size || registrations.size !== 80)
    fail('o torneio não está no estado anterior ao sorteio');
  const stateHash = fingerprint({ root:stamp(root), registrations:digestDocs(registrations),
    matches:digestDocs(matches), groups:digestDocs(groups) });
  return { root, registrations, matches, groups, stateHash };
}

async function preview() {
  const state = await readState(), t = state.root.data();
  if (t.creatorUid !== UID || t.isSandbox || t.status !== 'closed' || t.pendingDraw ||
      t._canonicalDraw || apply && t.rehearsal?.state)
    fail('alvo ou estado operacional divergente');
  const roster = official.assignRoster(parsed, t.categoryDefinitions || [],
    state.registrations.docs.map(doc => doc.data()), aliases);
  t.matches = official.buildMatches(parsed, roster.byName);
  const officialCallOrder = official.scheduleOfficialCallOrder(t, t.matches,
    draw._window.ScoreplacePhaseGridPlan, draw._window, t.scheduleWindow?.officialCallPolicy);
  const schedule = draw._window._schGradeEstimada(t);
  if (!schedule?.complete || schedule.slots?.length !== 116 ||
      !official.assertNoManualConflicts(t.matches, schedule.slots, 80)) fail('grade inválida');
  if (Number(draw._window._schAplicarGrade(t)) !== 116) fail('agenda não aplicada integralmente');
  const finalReservations = official.callOrderNumbers(t, t.matches, schedule.slots,
    draw._window.ScoreplacePhaseGridPlan, officialCallOrder);
  const manifestHash = fingerprint({ importSchemaVersion:2, tournamentId:target, sourceHash, stateHash:state.stateHash,
    rows, aliases });
  const changes = roster.allocations.filter(item => item.before !== item.after)
    .map(({ category, before, after }) => ({ category, before, after }));
  return { state, manifestHash, changes, matches:t.matches, finalReservations };
}

async function signIn() {
  if (!API_KEY) fail('SP_FIREBASE_WEB_API_KEY não configurada para autenticar o proprietário');
  const customToken = await admin.auth().createCustomToken(UID);
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${API_KEY}`, {
    method:'POST', headers:{ 'Content-Type':'application/json', Referer:'https://scoreplace.app/' },
    body:JSON.stringify({ token:customToken, returnSecureToken:true }), signal:AbortSignal.timeout(30000)
  });
  const data = await response.json();
  if (!response.ok || !data.idToken) fail('autenticação do organizador falhou');
  if ((await admin.auth().verifyIdToken(data.idToken)).uid !== UID) fail('identidade autenticada incorreta');
  return data.idToken;
}

(async () => {
  const result = await preview();
  console.log(JSON.stringify({ mode:apply?'apply':'dry-run', importSchemaVersion:2, tournamentId:target,
    sourceHash, stateHash:result.state.stateHash, manifestHash:result.manifestHash,
    athletes:80, groups:10, groupGames:116, futureFinals:3, scheduleSlots:116,
    rehearsalState:result.state.root.data().rehearsal?.state || null,
    visibleNumbers:{ first:1, last:119, unique:119,
      groupGames:result.matches.map(match => match.officialGameNumber).sort((a,b)=>a-b),
      finals:result.finalReservations },
    changes:result.changes }, null, 2));
  if (!apply) return;
  if (result.manifestHash !== expected) fail('manifesto divergiu da prévia autorizada');
  const backup = spawnSync(process.execPath, [require.resolve('./backup-torneio-operacional.js'),
    '--tournament=' + target], { encoding:'utf8', env:{ ...process.env,
      GOOGLE_APPLICATION_CREDENTIALS:credentialPath(process.env) } });
  if (backup.status !== 0) fail('backup operacional falhou: ' + String(backup.stderr || backup.stdout).slice(-500));
  console.log(backup.stdout);
  const backupPath = String(backup.stdout).match(/^  arquivo: (.+)$/m)?.[1];
  const backupSha256 = String(backup.stdout).match(/^  SHA-256: ([a-f0-9]{64})$/m)?.[1];
  if (!backupPath || !backupSha256 ||
      crypto.createHash('sha256').update(fs.readFileSync(backupPath)).digest('hex') !== backupSha256)
    fail('recibo do backup não confere');
  const token = await signIn();
  const response = await fetch('https://us-central1-scoreplace-app.cloudfunctions.net/importExternalOfficialDraw', {
    method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer ' + token },
    body:JSON.stringify({ data:{ importSchemaVersion:2, tournamentId:target, sourceHash,
      stateHash:result.state.stateHash, manifestHash:expected, rows, aliases } }),
    signal:AbortSignal.timeout(600000)
  });
  const reply = await response.json();
  if (!response.ok || reply.error || !reply.result?.ok) fail('callable recusou: ' + JSON.stringify(reply.error || reply.result));
  const [after, matchDocs, regs] = await Promise.all([ref.get(),ref.collection('matches').get(),
    ref.collection('registrations').get()]);
  const marker = after.data()?.externalOfficialDraw;
  const currentNames = new Set(regs.docs.map(doc => doc.data().manualDisplayName));
  const expectedNames = new Set(result.matches.flatMap(match => match.team1.concat(match.team2)));
  if (marker?.manifestHash !== expected || matchDocs.size !== 116 || regs.size !== 80 ||
      currentNames.size !== 80 || expectedNames.size !== 80 ||
      [...expectedNames].some(name => !currentNames.has(name)))
    fail('pós-verificação divergiu; preserve o backup e não repita o comando');
  const postCollections = {};
  for (const collection of (await ref.listCollections()).sort((a,b) => a.id.localeCompare(b.id))) {
    const snapshot = await collection.get();
    postCollections[collection.id] = digestDocs(snapshot);
  }
  const receipt = { schema:1, project:'scoreplace-app', tournamentId:target,
    sourceHash, manifestHash:expected, backupPath, backupSha256,
    postStateHash:fingerprint({ root:stamp(after), collections:postCollections }),
    postCollections, appliedAt:marker.importedAt,
    communicationToOrganizer:'responsabilidade do proprietário, conforme instrução de assumir a planilha oficial' };
  const receiptPath = backupPath.replace(/\.json$/, '.official-import-receipt.json');
  fs.writeFileSync(receiptPath, JSON.stringify(receipt, null, 2) + '\n', { mode:0o600, flag:'wx' });
  console.log(JSON.stringify({ applied:true, verified:true, matches:matchDocs.size,
    registrations:regs.size, manifestHash:expected, receiptPath }));
})().catch(error => { console.error(error.stack || error.message); process.exitCode = 1; })
  .finally(async () => { await admin.app().delete(); });
