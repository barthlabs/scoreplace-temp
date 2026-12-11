'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {rodarNoEmulador}=require('./emulador');
const ROOT=path.join(__dirname,'..');

async function driver(){
  process.env.FIRESTORE_EMULATOR_HOST='127.0.0.1:8093';
  process.env.FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9092';
  const admin=require('../functions/node_modules/firebase-admin');
  const fb=require('firebase/compat/app');require('firebase/compat/auth');require('firebase/compat/functions');
  admin.initializeApp({projectId:'demo-scoreplace'});
  const db=admin.firestore();
  await admin.auth().createUser({uid:'official-org',email:'official-org@test.test',password:'senha123'});
  await admin.auth().createUser({uid:'official-new',email:'official-new@test.test',password:'senha123'});
  await db.doc('usersPublic/official-new').set({displayName:'Nova conta'});
  const app=(fb.default||fb).initializeApp({apiKey:'fake',projectId:'demo-scoreplace',authDomain:'localhost'});
  app.auth().useEmulator('http://127.0.0.1:9092',{disableWarnings:true});
  app.functions('us-central1').useEmulator('127.0.0.1',5011);
  await app.auth().signInWithEmailAndPassword('official-org@test.test','senha123');
  const call=(name,data)=>app.functions('us-central1').httpsCallable(name)(data).then(r=>r.data);
  const cat='Fem A',tid='tour-official-slot-test',ref=db.doc('tournaments/'+tid);
  const groups=[['Ana','Bia','Cris','A definir 1'],['Dora','Eva','Fabi','Gabi']];
  const encodedGroups=groups.map(players=>({players}));
  const game={id:'future-1',category:cat,categoryId:'fem-a',team1:['Ana','A definir 1'],team2:['Bia','Cris'],
    team1Uids:[null,null],team2Uids:[null,null],team1SlotIds:[null,null],team2SlotIds:[null,null],
    p1:'Ana / A definir 1',p2:'Bia / Cris',scoreP1:0,scoreP2:0,winner:null};
  await ref.set({creatorUid:'official-org',adminUids:['official-org'],name:'Teste oficial',status:'active',
    categoryDefinitions:[{id:'fem-a',label:cat}],combinedCategories:[cat],
    canonicalRegistrationMigration:{fingerprint:'official-test',registrationCount:0},participants:[],
    officialGroupsByCategory:{[cat]:encodedGroups},camisOfficialGroups:{[cat]:encodedGroups},
    officialGroupNamesByCategory:{[cat]:['Grupo 1','Grupo 2']},
    rounds:[{round:1,category:cat,monarchGroups:[{name:'Grupo 1',category:cat,players:groups[0],playersUids:[null,null,null,null],playersSlotIds:[null,null,null,null],matches:[game]}],matches:[game]}],
    matches:[game]});
  await ref.collection('matches').doc('future-1').set({jogo:game});
  const payload={tournamentId:tid,category:cat,groupIndex:0,slotIndex:3,expectedName:'A definir 1',newName:'Nome manual',targetUid:''};
  const filled=await call('fillOfficialGroupSlot',payload);
  assert.equal(filled.ok,true);
  const after=(await ref.get()).data();
  assert.equal(after.officialGroupsByCategory[cat][0].players[3],'Nome manual');
  assert.equal(after.camisOfficialGroups[cat][0].players[3],'Nome manual');
  assert.equal(after.rounds[0].monarchGroups[0].players[3],'Nome manual');
  assert.equal(after.matches[0].team1[1],'Nome manual');
  assert.equal((await ref.collection('matches').doc('future-1').get()).data().jogo.team1[1],'Nome manual');
  assert.equal((await ref.collection('registrations').get()).size,1);
  await assert.rejects(call('fillOfficialGroupSlot',payload),/failed-precondition|posição|vaga/i);
  await ref.collection('matches').doc('unrelated-finished').set({jogo:{id:'unrelated-finished',category:cat,
    team1:['Dora','Eva'],team2:['Fabi','Gabi'],winner:'Dora / Eva',scoreP1:6,scoreP2:3}});
  await ref.collection('matches').doc('future-1').update({'jogo.startedAt':'now'});
  await assert.rejects(call('fillOfficialGroupSlot',{...payload,expectedName:'Nome manual',newName:'Outra pessoa'}),
    /failed-precondition|iniciado|inscrição canônica/i);
  const unchanged=(await ref.get()).data();
  assert.equal(unchanged.officialGroupsByCategory[cat][0].players[3],'Nome manual');
  console.log('OFFICIAL_GROUP_SLOT_OK');process.exit(0);
}
if(process.argv.includes('--driver'))driver().catch(error=>{console.error(error.stack||error);process.exit(1);});
else{
  const output=rodarNoEmulador(['emulators:exec','--only','firestore,auth,functions','--config',
    path.join(ROOT,'firebase.sandbox.json'),'--project','demo-scoreplace',
    'node tests/official-group-slot-emulator.test.js --driver'],{cwd:ROOT,encoding:'utf8',stdio:['ignore','pipe','pipe'],
    maxBuffer:64*1024*1024,env:{...process.env,PATH:'/opt/homebrew/opt/openjdk/bin:'+process.env.PATH}});
  assert(output.includes('OFFICIAL_GROUP_SLOT_OK'),output.slice(-5000));
  console.log('✓ preenchimento de vaga oficial no Firebase Emulator');
}
