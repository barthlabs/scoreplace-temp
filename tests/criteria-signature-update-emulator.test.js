'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {rodarNoEmulador}=require('./emulador');
const ROOT=path.join(__dirname,'..');
async function driver(){
  process.env.FIRESTORE_EMULATOR_HOST='127.0.0.1:8093';
  const admin=require('../functions/node_modules/firebase-admin');
  admin.initializeApp({projectId:'demo-scoreplace'});
  const db=admin.firestore(),ref=db.doc('tournaments/criteria-signature-cas');
  await ref.set({rankingPrimary:'games_diff',tiebreakers:['vitorias'],
    fmt2:{tieResolution:'draw_order',eliminatoria:{openReiRainha:true},other:'intact'},
    scheduleWindow:{days:[{day:'2026-12-19'}],interleavedPlan:{inputSignature:'old',blocks:[{id:'a'}]},other:'intact'}});
  const before=await ref.get();
  await db.runTransaction(async tx=>{
    const snap=await tx.get(ref);
    tx.update(ref,'rankingPrimary','wins','tiebreakers',['saldo_games'],
      'fmt2.tieResolution','referee_draw','scheduleWindow.interleavedPlan.inputSignature','new',
      {lastUpdateTime:snap.updateTime});
  });
  const post=(await ref.get()).data();
  assert.equal(post.rankingPrimary,'wins');
  assert.deepEqual(post.tiebreakers,['saldo_games']);
  assert.equal(post.fmt2.tieResolution,'referee_draw');
  assert.equal(post.fmt2.other,'intact');
  assert.equal(post.fmt2.eliminatoria.openReiRainha,true);
  assert.equal(post.scheduleWindow.interleavedPlan.inputSignature,'new');
  assert.deepEqual(post.scheduleWindow.interleavedPlan.blocks,[{id:'a'}]);
  assert.equal(post.scheduleWindow.other,'intact');
  assert.deepEqual(post.scheduleWindow.days,[{day:'2026-12-19'}]);
  await assert.rejects(db.runTransaction(async tx=>{
    await tx.get(ref);
    tx.update(ref,'rankingPrimary','bad',{lastUpdateTime:before.updateTime});
  }),/precondition|failed|update time/i);
  console.log('CRITERIA_SIGNATURE_UPDATE_OK');process.exit(0);
}
if(process.argv.includes('--driver'))driver().catch(error=>{console.error(error.stack||error);process.exit(1);});
else{
  const output=rodarNoEmulador(['emulators:exec','--only','firestore','--config',
    path.join(ROOT,'firebase.sandbox.json'),'--project','demo-scoreplace',
    'node tests/criteria-signature-update-emulator.test.js --driver'],
    {cwd:ROOT,encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:64*1024*1024,
      env:{...process.env,PATH:'/opt/homebrew/opt/openjdk/bin:'+process.env.PATH}});
  assert(output.includes('CRITERIA_SIGNATURE_UPDATE_OK'),output.slice(-5000));
  console.log('✓ CAS com campos aninhados preserva agenda e formato no Firebase Emulator');
}
