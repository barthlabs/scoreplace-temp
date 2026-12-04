'use strict';
const assert=require('node:assert/strict');
const admin=require('firebase-admin');
const {stateHash}=require('../scripts/reconcile-external-official-schedule-core');
if (!process.env.FIRESTORE_EMULATOR_HOST) throw Error('teste exige emulador Firestore');
admin.initializeApp({projectId:'demo-scoreplace'});
const db=admin.firestore();
const ref=db.collection('reconcile-external-schedule-test').doc('cas');
async function read(tx) {
  return Promise.all([tx.get(ref),tx.get(ref.collection('matches')),tx.get(ref.collection('registrations'))]);
}
(async()=>{
  await ref.set({marker:'before'});
  await ref.collection('matches').doc('one').set({jogo:{id:'one'}});
  for(let i=0;i<80;i++) await ref.collection('registrations').doc(String(i).padStart(2,'0')).set({value:i});
  const [root,matches,registrations]=await db.runTransaction(read);
  assert.equal(registrations.size,80,'tx.get(CollectionReference) lê as 80 inscrições');
  const expected=stateHash(root,matches,registrations);
  await ref.collection('registrations').doc('47').update({value:470});
  await assert.rejects(db.runTransaction(async tx=>{
    const [freshRoot,freshMatches,freshRegistrations]=await read(tx);
    if (stateHash(freshRoot,freshMatches,freshRegistrations)!==expected)
      throw Error('CAS: inscrição mudou');
    tx.update(ref,{marker:'after'});
  },{maxAttempts:1}),/CAS: inscrição mudou/);
  assert.equal((await ref.get()).data().marker,'before','CAS aborta sem mutação');
  console.log('✓ Reconciliação externa: leitura transacional das inscrições e CAS');
})().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>admin.app().delete());
