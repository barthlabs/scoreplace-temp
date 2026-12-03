'use strict';

// Executar dentro de firebase emulators:exec --only firestore.
const assert = require('node:assert/strict');
const admin = require('../functions/node_modules/firebase-admin');
const { fingerprint } = require('../functions-autodraw/tournament-rehearsal');

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Firestore Emulator obrigatório');
admin.initializeApp({ projectId:'demo-scoreplace' });
const db = admin.firestore();
const ref = db.collection('tournaments').doc('external-official-draw-cas');
const stamp = snap => [snap.updateTime.seconds, snap.updateTime.nanoseconds];
const digestDocs = snap => snap.docs.map(doc => [doc.id, stamp(doc)]).sort((a,b) => a[0].localeCompare(b[0]));
const stateHash = (root, regs, matches, groups) => fingerprint({ root:stamp(root),
  registrations:digestDocs(regs), matches:digestDocs(matches), groups:digestDocs(groups) });
const read = () => Promise.all([ref.get(), ref.collection('registrations').get(),
  ref.collection('matches').get(), ref.collection('grupos').get()]);

(async () => {
  await ref.set({ name:'Teste isolado', nextDrawAt:123, drawManual:false });
  await ref.collection('registrations').doc('one').set({ manualDisplayName:'Pessoa A' });
  const initial = await read(), originalHash = stateHash(...initial);
  const staleRoot = initial[0];
  await ref.update({ name:'Teste de precondição' }, { lastUpdateTime:staleRoot.updateTime });
  await assert.rejects(ref.update({ name:'Não pode gravar' },
    { lastUpdateTime:staleRoot.updateTime }));
  assert.equal((await ref.get()).data().name, 'Teste de precondição');

  const beforeRegistrationChange = await read();
  const expected = stateHash(...beforeRegistrationChange);
  await ref.collection('registrations').doc('one').update({ manualDisplayName:'Pessoa B' });
  await assert.rejects(db.runTransaction(async tx => {
    const [root, regs, matches, groups] = await Promise.all([
      tx.get(ref), tx.get(ref.collection('registrations')),
      tx.get(ref.collection('matches')), tx.get(ref.collection('grupos'))
    ]);
    if (stateHash(root, regs, matches, groups) !== expected) throw new Error('CAS recusou subcoleção');
    tx.set(ref, { externalOfficialDraw:true });
  }, { maxAttempts:1 }), /CAS recusou subcoleção/);
  assert.equal((await ref.collection('matches').get()).size, 0);

  const afterConcurrentChange = await read();
  const accepted = stateHash(...afterConcurrentChange);
  await db.runTransaction(async tx => {
    const [root, regs, matches, groups] = await Promise.all([
      tx.get(ref), tx.get(ref.collection('registrations')),
      tx.get(ref.collection('matches')), tx.get(ref.collection('grupos'))
    ]);
    assert.equal(stateHash(root, regs, matches, groups), accepted);
    tx.set(ref, { name:'Sorteio instalado', drawManual:true, externalOfficialDraw:true });
    tx.set(ref.collection('matches').doc('official-one'), { jogo:{ id:'official-one' } });
  }, { maxAttempts:1 });
  const installed = await ref.get();
  assert.equal(Object.hasOwn(installed.data(), 'nextDrawAt'), false);
  assert.equal((await ref.collection('matches').get()).size, 1);
  assert.notEqual(stateHash(...await read()), originalHash);
  console.log('PASS external official draw Firestore: precondição exata, CAS da inscrição e remoção física de nextDrawAt');
})().catch(error => { console.error(error.stack || error); process.exitCode = 1; })
  .finally(async () => { await admin.app().delete(); });
