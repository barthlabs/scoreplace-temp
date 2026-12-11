#!/usr/bin/env node
'use strict';
// Migração delimitada de um documento autorizado. Nunca imprime o elenco.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { createRequire } = require('node:module');
const { isDeepStrictEqual } = require('node:util');
const backendRequire=createRequire(path.join(__dirname,'..','functions','package.json'));
const { initializeApp, applicationDefault, getApps } = backendRequire('firebase-admin/app');
const { getFirestore } = backendRequire('firebase-admin/firestore');
const official = require('../functions/official-groups-core');

const ID = 'tour_1796730331772_ceb376c436e7828be531aa9d2b4a91f2';
const BACKUP = path.join(__dirname,'..','.claude','backups','official-groups-20261211-paineiras-before-migration.json');
const FRESH = path.join(__dirname,'..','.claude','backups','paineiras-official-groups-fresh.json');
const BACKUP_SHA = 'f31271deea2279e7a9c44f925d66e95c913e0714969c61f859f47ebbb860bf31';
const sha = value => crypto.createHash('sha256').update(Buffer.isBuffer(value) || typeof value === 'string' ? value : JSON.stringify(value)).digest('hex');
const fail = reason => { throw new Error(reason); };
const same = isDeepStrictEqual;
const canonical=value=>{
  if(value&&typeof value.toJSON==='function') return canonical(value.toJSON());
  if(Array.isArray(value)) return value.map(canonical);
  if(value&&typeof value==='object') return Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])]));
  return value;
};
const sameDocument=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const backupBytes = fs.readFileSync(BACKUP);
if (sha(backupBytes) !== BACKUP_SHA) fail('Backup autorizado divergente.');
const backup = JSON.parse(backupBytes);
if (backup.id !== ID || !official.hasLegacyGroups(backup.officialGroupsByCategory) || backup.camisOfficialGroups != null)
  fail('Backup autorizado incompatível.');
const before = official.decodeMap(backup.officialGroupsByCategory);
const count = Object.values(before).reduce((sum, groups) => sum + groups.length,0);
if (count !== 30 || Object.values(before).some(groups => groups.some(players => players.length !== 4)) ||
    Object.values(before).reduce((sum,groups)=>sum+groups.reduce((n,players)=>n+players.length,0),0) !== 120)
  fail('Censo do backup incompatível.');
const after = official.encodeMap(before);
const semanticHash = sha(before), physicalHash = sha(after);

function verifyFresh(snap) {
  if (!snap.exists) fail('Torneio alvo não encontrado.');
  const t = snap.data();
  if (t.id && t.id !== ID) fail('Identidade do torneio divergente.');
  if (t.camisOfficialGroups != null || !same(t.officialGroupNamesByCategory,backup.officialGroupNamesByCategory))
    fail('Mapa espelho ou nomes dos grupos divergentes.');
  if (official.hasLegacyGroups(t.officialGroupsByCategory)) {
    if (!same(official.decodeMap(t.officialGroupsByCategory),before))
      fail('Os grupos mudaram desde o backup autorizado; refaça o censo antes de migrar.');
    return {state:'legacy',t};
  }
  const marker=t.officialGroupsMigration;
  if (!marker || marker.backupHash!==BACKUP_SHA || marker.semanticHash!==semanticHash ||
      marker.physicalHash!==physicalHash || !same(t.officialGroupsByCategory,after))
    fail('Formato novo sem marcador correspondente; revisão manual necessária.');
  return {state:'done',t};
}

async function main() {
  const args=process.argv.slice(2), apply=args.includes('--apply');
  if (args.some(arg=>!['--dry-run','--apply','--release-hash'].includes(arg) && !/^[a-f0-9]{64}$/.test(arg)))
    fail('Argumento inválido.');
  const releaseIndex=args.indexOf('--release-hash');
  const releaseHash=releaseIndex>=0 ? args[releaseIndex+1] : '';
  if (apply && !/^[a-f0-9]{64}$/.test(releaseHash||'')) fail('Hash do recibo de publicação obrigatório.');
  if (!getApps().length) initializeApp({credential:applicationDefault(),projectId:'scoreplace-app'});
  const db=getFirestore(), ref=db.collection('tournaments').doc(ID);
  const preview=await ref.get();
  const current=verifyFresh(preview);
  if (!apply && current.state==='legacy') {
    fs.writeFileSync(FRESH,JSON.stringify({id:ID,updateTime:preview.updateTime.toDate().toISOString(),
      data:current.t,originalBackupHash:BACKUP_SHA}),{mode:0o600});
    fs.chmodSync(FRESH,0o600);
  }
  const freshBackup=apply ? JSON.parse(fs.readFileSync(FRESH)) : null;
  if (apply && current.state==='legacy' && (freshBackup.id!==ID ||
      freshBackup.updateTime!==preview.updateTime.toDate().toISOString() ||
      freshBackup.originalBackupHash!==BACKUP_SHA || !sameDocument(freshBackup.data,current.t)))
    fail('Documento mudou desde o backup fresco; refaça o dry-run.');
  console.log(JSON.stringify({mode:apply?'apply':'dry-run',state:current.state,categories:Object.keys(before).length,
    groups:count,slots:120,backupHash:BACKUP_SHA,
    freshBackupHash:fs.existsSync(FRESH)?sha(fs.readFileSync(FRESH)):null,
    semanticHash,physicalHash,updateTime:preview.updateTime.toDate().toISOString()}));
  if (!apply || current.state==='done') return;
  await db.runTransaction(async tx=>{
    const snap=await tx.get(ref), latest=verifyFresh(snap);
    if (latest.state==='done') return;
    if (snap.updateTime.toDate().toISOString()!==freshBackup.updateTime ||
        !sameDocument(latest.t,freshBackup.data)) fail('Documento mudou durante a migração.');
    const marker={version:1,backupHash:BACKUP_SHA,semanticHash,physicalHash,releaseHash,
      freshBackupHash:sha(fs.readFileSync(FRESH)),migratedAt:new Date().toISOString()};
    tx.update(ref,{officialGroupsByCategory:after,officialGroupsMigration:marker},
      {lastUpdateTime:snap.updateTime});
  });
  const post=await ref.get();
  if (verifyFresh(post).state!=='done' || !same(official.decodeMap(post.data().officialGroupsByCategory),before))
    fail('Pós-leitura da migração divergente.');
  const unchanged=value=>{const copy={...value};delete copy.officialGroupsByCategory;delete copy.officialGroupsMigration;return copy;};
  if(!sameDocument(unchanged(post.data()),unchanged(freshBackup.data)))
    fail('Campos fora do mapa oficial mudaram durante a migração.');
  console.log('✓ migração transacional conferida: 30 grupos, 120 vagas, nomes e ordem preservados');
}
main().catch(error=>{console.error('✗ migração:',error.message);process.exitCode=1;});
