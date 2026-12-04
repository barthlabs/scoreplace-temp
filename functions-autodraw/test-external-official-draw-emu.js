'use strict';

// Ensaio local com fotografia e planilha do operador. Nenhum dado vai a produção.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const admin = require('firebase-admin');
const XLSX = require('../node_modules/xlsx');
const { fingerprint, OWNER_UID } = require('./tournament-rehearsal');
const { stable, buildOperationalBackup } = require('../scripts/backup-torneio-operacional-core');
const ID = 'tour_1795032904592_b767e74d477070775d1086045c6bfe12';
const backupFile = process.env.SP_TEST_OFFICIAL_BACKUP;
const xlsxFile = process.env.SP_TEST_OFFICIAL_XLSX;
const aliasesFile = process.env.SP_TEST_OFFICIAL_ALIASES;
if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST ||
    !backupFile || !xlsxFile || !aliasesFile)
  throw new Error('Ensaio exige emuladores e arquivos locais explícitos.');
const source = fs.readFileSync(xlsxFile), sourceHash = crypto.createHash('sha256').update(source).digest('hex');
const workbook = XLSX.read(source, { type:'buffer' });
const rows = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { defval:'' });
const aliases = JSON.parse(fs.readFileSync(aliasesFile, 'utf8'));
const original = JSON.parse(fs.readFileSync(backupFile, 'utf8'));
const native = value => {
  if (Array.isArray(value)) return value.map(native);
  if (!value || typeof value !== 'object') return value;
  if (value.__firestoreType === 'timestamp') return new admin.firestore.Timestamp(value.seconds, value.nanoseconds);
  if (value.__firestoreType === 'geopoint') return new admin.firestore.GeoPoint(value.latitude, value.longitude);
  if (value.__firestoreType === 'bytes') return Buffer.from(value.base64, 'base64');
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, native(item)]));
};
admin.initializeApp({ projectId:'demo-scoreplace' });
const db = admin.firestore(), ref = db.collection('tournaments').doc(ID);
const stamp = doc => [doc.updateTime.seconds, doc.updateTime.nanoseconds];
const digest = snapshot => snapshot.docs.map(doc => [doc.id, stamp(doc)]).sort((a,b) => a[0].localeCompare(b[0]));
async function readState() {
  const [root, regs, matches, groups] = await Promise.all([ref.get(), ref.collection('registrations').get(),
    ref.collection('matches').get(), ref.collection('grupos').get()]);
  return { root, regs, matches, groups,
    stateHash:fingerprint({ root:stamp(root), registrations:digest(regs), matches:digest(matches), groups:digest(groups) }) };
}
async function snapshotAll() {
  const collections = {};
  for (const collection of (await ref.listCollections()).sort((a,b) => a.id.localeCompare(b.id)))
    collections[collection.id] = await collection.get();
  return collections;
}

(async () => {
  const rootData = native(original.tournament.data);
  delete rootData.rehearsal;
  delete rootData.testModeVisibilityBefore;
  rootData.testModeEnabled = false;
  rootData.preserveDrawOnTestReset = false;
  rootData.notificationsMuted = false;
  await ref.set(rootData);
  let batch = db.batch(), count = 0;
  for (const [collection, docs] of Object.entries(original.subcollections)) {
    for (const item of docs) {
      batch.set(ref.collection(collection).doc(item.id), native(item.data));
      if (++count % 300 === 0) { await batch.commit(); batch = db.batch(); }
    }
  }
  if (count % 300) await batch.commit();
  const before = await readState();
  assert.equal(before.regs.size, 80);
  assert.equal(before.matches.size, 0);
  const localDir = fs.mkdtempSync(path.join(os.tmpdir(), 'moveer-official-emu-'));
  fs.chmodSync(localDir, 0o700);
  const oldCollections = {};
  for (const [name, snapshot] of Object.entries(await snapshotAll()))
    oldCollections[name] = snapshot.docs.map(doc => ({ id:doc.id, data:stable(doc.data()) }));
  const built = buildOperationalBackup(before.root, oldCollections, new Date().toISOString(), 'scoreplace-app');
  const oldPath = path.join(localDir, 'before.json');
  fs.writeFileSync(oldPath, built.body, { mode:0o600 });
  const manifestHash = fingerprint({ importSchemaVersion:2, tournamentId:ID, sourceHash,
    stateHash:before.stateHash, rows, aliases });
  await admin.auth().createUser({ uid:OWNER_UID });
  const customToken = await admin.auth().createCustomToken(OWNER_UID);
  const authResponse = await fetch('http://' + process.env.FIREBASE_AUTH_EMULATOR_HOST +
    '/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=fake', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({ token:customToken, returnSecureToken:true })
  });
  const auth = await authResponse.json();
  assert.ok(authResponse.ok && auth.idToken, JSON.stringify(auth));
  const oldManifest = await fetch('http://127.0.0.1:5001/demo-scoreplace/us-central1/importExternalOfficialDraw', {
    method:'POST', headers:{'Content-Type':'application/json',Authorization:'Bearer ' + auth.idToken},
    body:JSON.stringify({ data:{ importSchemaVersion:1, tournamentId:ID, sourceHash,
      stateHash:before.stateHash, manifestHash, rows, aliases } }), signal:AbortSignal.timeout(180000)
  });
  assert.equal(oldManifest.status, 400, 'manifesto da versão anterior deve ser recusado');
  assert.equal((await readState()).stateHash, before.stateHash);
  const callResponse = await fetch('http://127.0.0.1:5001/demo-scoreplace/us-central1/importExternalOfficialDraw', {
    method:'POST', headers:{'Content-Type':'application/json',Authorization:'Bearer ' + auth.idToken},
    body:JSON.stringify({ data:{ importSchemaVersion:2, tournamentId:ID, sourceHash, stateHash:before.stateHash,
      manifestHash, rows, aliases } }), signal:AbortSignal.timeout(180000)
  });
  const result = await callResponse.json();
  assert.ok(callResponse.ok && result.result?.ok, JSON.stringify(result));
  assert.equal(result.result.changedNames, 27);
  const after = await readState();
  assert.equal(after.matches.size, 116);
  assert.equal(after.regs.size, 80);
  assert.equal(after.root.data().externalOfficialDraw.manifestHash, manifestHash);
  const numbered = after.matches.docs.map(doc => doc.data().jogo || doc.data()).map(game => game.officialGameNumber);
  const finalNumbers = after.root.data().externalOfficialDraw.finalReservations.map(item => item.officialGameNumber);
  assert.deepEqual(numbered.concat(finalNumbers).sort((a,b) => a-b), Array.from({length:119},(_,i)=>i+1));
  assert.equal(Object.hasOwn(after.root.data(), 'nextDrawAt'), false);
  const postCollections = {};
  for (const [name, snapshot] of Object.entries(await snapshotAll())) postCollections[name] = digest(snapshot);
  const receipt = { schema:1, project:'scoreplace-app', tournamentId:ID, sourceHash,
    manifestHash, backupPath:oldPath, backupSha256:built.sha256, postCollections,
    postStateHash:fingerprint({ root:stamp(after.root), collections:postCollections }) };
  const receiptPath = path.join(localDir, 'receipt.json');
  fs.writeFileSync(receiptPath, JSON.stringify(receipt), { mode:0o600 });
  const restored = spawnSync(process.execPath,
    [path.join(__dirname, '../scripts/restore-moveer-official-draw.js'), '--receipt=' + receiptPath, '--apply'],
    { encoding:'utf8', env:{ ...process.env, SP_OFFICIAL_REHEARSAL_EMULATOR:'1', GCLOUD_PROJECT:'demo-scoreplace' } });
  assert.equal(restored.status, 0, restored.stderr || restored.stdout);
  const final = await readState();
  assert.equal(final.matches.size, 0);
  assert.equal(final.regs.size, 80);
  assert.equal(JSON.stringify(stable(final.root.data())), JSON.stringify(built.payload.tournament.data));
  for (const [name, docs] of Object.entries(built.payload.subcollections)) {
    const actual = await ref.collection(name).get();
    assert.deepEqual(actual.docs.map(doc => [doc.id, stable(doc.data())]),
      docs.map(doc => [doc.id, doc.data]), `Subcoleção não restaurada: ${name}`);
  }
  console.log('PASS official callable + rollback: 80 inscrições, 116 jogos, nextDrawAt ausente e restauração integral');
})().catch(error => { console.error(error.stack || error); process.exitCode = 1; })
  .finally(async () => { await admin.app().delete(); });
