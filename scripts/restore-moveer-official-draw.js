#!/usr/bin/env node
'use strict';

// Reversão delimitada do lote oficial. Prévia por padrão; --apply exige recibo exato.
const fs = require('node:fs');
const crypto = require('node:crypto');
const admin = require('../functions/node_modules/firebase-admin');
const { credentialPath } = require('./firebase-service-account-token');
const { fingerprint } = require('../functions-autodraw/tournament-rehearsal');
const { stable } = require('./backup-torneio-operacional-core');
const ID = 'tour_1795032904592_b767e74d477070775d1086045c6bfe12';
const arg = key => (process.argv.find(value => value.startsWith('--' + key + '=')) || '').slice(key.length + 3);
const receiptPath = arg('receipt'), apply = process.argv.includes('--apply');
if (!receiptPath) throw new Error('use --receipt=<arquivo> [--apply]');
const emulatorTest = process.env.SP_OFFICIAL_REHEARSAL_EMULATOR === '1' &&
  process.env.FIRESTORE_EMULATOR_HOST && process.env.GCLOUD_PROJECT === 'demo-scoreplace';
if (process.env.FIRESTORE_EMULATOR_HOST && !emulatorTest)
  throw new Error('Emulador ativo fora do ensaio explícito.');
const receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8'));
const backupBytes = fs.readFileSync(receipt.backupPath);
if (receipt.schema !== 1 || receipt.project !== 'scoreplace-app' || receipt.tournamentId !== ID ||
    !/^[a-f0-9]{64}$/.test(receipt.manifestHash || '') ||
    crypto.createHash('sha256').update(backupBytes).digest('hex') !== receipt.backupSha256)
  throw new Error('Recibo ou backup inválido.');
const backup = JSON.parse(backupBytes);
if (backup.schema !== 'scoreplace/tournament-operational-backup/1' || backup.project !== receipt.project ||
    backup.tournamentId !== ID || (backup.subcollections.matches || []).length ||
    (backup.subcollections.grupos || []).length || (backup.subcollections.registrations || []).length !== 80)
  throw new Error('Backup não representa o estado anterior ao sorteio.');
const native = value => {
  if (Array.isArray(value)) return value.map(native);
  if (!value || typeof value !== 'object') return value;
  if (value.__firestoreType === 'timestamp') return new admin.firestore.Timestamp(value.seconds, value.nanoseconds);
  if (value.__firestoreType === 'geopoint') return new admin.firestore.GeoPoint(value.latitude, value.longitude);
  if (value.__firestoreType === 'bytes') return Buffer.from(value.base64, 'base64');
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, native(item)]));
};
const stamp = snapshot => [snapshot.updateTime.seconds, snapshot.updateTime.nanoseconds];
const digestDocs = snapshot => snapshot.docs.map(doc => [doc.id, stamp(doc)]).sort((a,b) => a[0].localeCompare(b[0]));
const hash = (root, collections) => fingerprint({ root:stamp(root),
  collections:Object.fromEntries(Object.entries(collections).sort(([a],[b]) => a.localeCompare(b))
    .map(([name, snapshot]) => [name, digestDocs(snapshot)])) });
if (emulatorTest) admin.initializeApp({ projectId:'demo-scoreplace' });
else {
  const creds = JSON.parse(fs.readFileSync(credentialPath(process.env), 'utf8'));
  admin.initializeApp({ credential:admin.credential.cert(creds), projectId:'scoreplace-app' });
}
const db = admin.firestore(), ref = db.collection('tournaments').doc(ID);

(async () => {
  const collectionRefs = await ref.listCollections();
  const collectionNames = collectionRefs.map(item => item.id).sort();
  if (JSON.stringify(collectionNames) !== JSON.stringify(Object.keys(receipt.postCollections || {}).sort()))
    throw new Error('Subcoleções mudaram desde a importação.');
  const root = await ref.get(), collections = {};
  for (const name of collectionNames) collections[name] = await ref.collection(name).get();
  const registrations = collections.registrations, matches = collections.matches, groups = collections.grupos;
  if (groups?.size || registrations?.size !== 80 || matches?.size !== 116 ||
      root.data()?.externalOfficialDraw?.manifestHash !== receipt.manifestHash ||
      hash(root, collections) !== receipt.postStateHash ||
      matches.docs.some(doc => {
        const game = doc.data().jogo || doc.data();
        return game.courtCalledAt || game.startedAt || game.gameStartedAt || game.winner ||
          game.scoreP1 != null || game.scoreP2 != null;
      })) throw new Error('Estado mudou após a importação; reversão automática recusada.');
  console.log(JSON.stringify({ mode:apply ? 'apply' : 'dry-run', tournamentId:ID,
    manifestHash:receipt.manifestHash, backupSha256:receipt.backupSha256,
    restoreRegistrations:80, deleteImportedMatches:116 }));
  if (!apply) return;
  await db.runTransaction(async tx => {
    const latest = await tx.get(ref), current = {};
    for (const name of collectionNames) current[name] = await tx.get(ref.collection(name));
    if (hash(latest, current) !== receipt.postStateHash)
      throw new Error('Estado mudou durante a reversão.');
    let writes = 1;
    const changes = [];
    for (const name of collectionNames) {
      const oldDocs = new Map((backup.subcollections[name] || []).map(item => [item.id, item.data]));
      const nowDocs = new Map(current[name].docs.map(doc => [doc.id, doc]));
      for (const [id, doc] of nowDocs) {
        if (name === 'matches' && !String(id).startsWith('official-'))
          throw new Error('Partida inesperada; reversão recusada.');
        const old = oldDocs.get(id);
        if (!old) changes.push({ type:'delete', ref:doc.ref });
        else if (JSON.stringify(stable(doc.data())) !== JSON.stringify(old))
          changes.push({ type:'set', ref:doc.ref, data:native(old) });
      }
      for (const [id, data] of oldDocs) if (!nowDocs.has(id))
        changes.push({ type:'set', ref:ref.collection(name).doc(id), data:native(data) });
    }
    writes += changes.length;
    if (writes >= 400) throw new Error('Reversão excede o limite atômico.');
    tx.set(ref, native(backup.tournament.data));
    for (const change of changes) {
      if (change.type === 'delete') tx.delete(change.ref);
      else tx.set(change.ref, change.data);
    }
  }, { maxAttempts:1 });
  const [after, regs, games] = await Promise.all([ref.get(), ref.collection('registrations').get(),
    ref.collection('matches').get()]);
  if (after.data()?.externalOfficialDraw || regs.size !== 80 || games.size)
    throw new Error('Reversão efetuada, mas pós-verificação divergiu.');
  if (JSON.stringify(stable(after.data())) !== JSON.stringify(backup.tournament.data))
    throw new Error('Raiz restaurada difere do backup.');
  for (const [name, docs] of Object.entries(backup.subcollections)) {
    const actual = await ref.collection(name).get();
    const expectedDocs = docs.map(item => [item.id, item.data]);
    const actualDocs = actual.docs.map(doc => [doc.id, stable(doc.data())]);
    if (JSON.stringify(actualDocs) !== JSON.stringify(expectedDocs))
      throw new Error('Subcoleção restaurada difere do backup: ' + name);
  }
  console.log(JSON.stringify({ restored:true, verified:true, tournamentId:ID }));
})().catch(error => { console.error(error.stack || error.message); process.exitCode = 1; })
  .finally(async () => { await admin.app().delete(); });
