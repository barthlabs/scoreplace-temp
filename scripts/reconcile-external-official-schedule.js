#!/usr/bin/env node
'use strict';

// Prévia por padrão. A aplicação exige hash da prévia, backup e CAS em uma transação.
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const admin=require('../functions/node_modules/firebase-admin');
const {credentialPath}=require('./firebase-service-account-token');
const draw=require('../functions-autodraw/draw-core');
const core=require('./reconcile-external-official-schedule-core');

const arg=name=>{
  const prefix='--'+name+'=';
  return (process.argv.find(x=>x.startsWith(prefix))||'').slice(prefix.length);
};
const tournamentId=arg('tournament'),manifestPath=arg('manifest'),policyPath=arg('policy');
const previewDir=arg('preview-dir'),apply=process.argv.includes('--apply'),expected=arg('expected');
const approvedManifestSha=arg('manifest-sha256');
if (!tournamentId || !manifestPath || !policyPath || !previewDir ||
    apply && (!/^[a-f0-9]{64}$/.test(expected) || !/^[a-f0-9]{64}$/.test(approvedManifestSha)))
  throw Error('use --tournament= --manifest= --policy= --preview-dir= [--apply --expected=<hash> --manifest-sha256=<hash>]');
if (process.env.FIRESTORE_EMULATOR_HOST) throw Error('emulador ativo; recusei a operação real');
const manifestBytes=fs.readFileSync(manifestPath),policyBytes=fs.readFileSync(policyPath);
const manifestSha=core.digest(manifestBytes);
if (apply && manifestSha!==approvedManifestSha) throw Error('manifesto difere do arquivo aprovado');
const manifest=JSON.parse(manifestBytes),policy=JSON.parse(policyBytes);
if (manifest.schema!==1 || policy.schema!==1 || !Array.isArray(policy.tiers))
  throw Error('manifesto ou política inválidos');
const sourceHash=core.digest([core.digest(manifestBytes),core.digest(policyBytes)]);
fs.mkdirSync(previewDir,{recursive:true});
const previewFile=path.join(previewDir,'previa-'+tournamentId+'.md');
const credential=JSON.parse(fs.readFileSync(credentialPath(process.env),'utf8'));
admin.initializeApp({credential:admin.credential.cert(credential),projectId:'scoreplace-app'});
const db=admin.firestore(),ref=db.collection('tournaments').doc(tournamentId);
const read=async tx=>{
  const get=target=>tx ? tx.get(target) : target.get();
  const [root,matches,registrations]=await Promise.all([
    get(ref),get(ref.collection('matches')),get(ref.collection('registrations'))
  ]);
  return {root,matches,registrations};
};
function preview(result) {
  const lines=['# Prévia da agenda oficial','',
    'Nenhum dado foi alterado. Os números dos jogos de grupo são os números da fonte externa.','',
    '| Ordem de chamada | Jogo PDF | Categoria | Grupo | Horário | Quadra | Confronto |',
    '| ---: | ---: | --- | --- | --- | ---: | --- |'];
  result.schedule.forEach(({game,row},i)=>lines.push(
    `| ${i+1} | ${game.officialGameNumber} | ${row.category} | ${row.group} | ${row.time} | ${row.court} | ${String(game.p1+' × '+game.p2).replaceAll('|','\\|')} |`
  ));
  lines.push('','Finais futuras: '+result.reservations.map(x=>x.category+' '+x.officialGameNumber).join(' · ')+'.',
    'Qualquer atualização das inscrições, mesmo não relacionada, aborta a aplicação pelo CAS.','',
    'Hash da prévia: `'+result.manifest+'`.','');
  fs.writeFileSync(previewFile,lines.join('\n'),{mode:0o600});
}
function backupAndCheck() {
  const backup=spawnSync(process.execPath,[require.resolve('./backup-torneio-operacional.js'),
    '--tournament='+tournamentId],{encoding:'utf8',env:{...process.env,
      GOOGLE_APPLICATION_CREDENTIALS:credentialPath(process.env)}});
  if (backup.status!==0) throw Error('backup falhou: '+String(backup.stderr||backup.stdout).slice(-500));
  const file=String(backup.stdout).match(/^  arquivo: (.+)$/m)?.[1];
  const sha=String(backup.stdout).match(/^  SHA-256: ([a-f0-9]{64})$/m)?.[1];
  if (!file || !sha || core.digest(fs.readFileSync(file))!==sha) throw Error('backup não verificado');
  const payload=JSON.parse(fs.readFileSync(file,'utf8'));
  for (const entry of manifest.replacements||[]) {
    const id=entry.from.technicalId;
    if (JSON.stringify(payload.tournament).includes(id)) throw Error('referência técnica fora do jogo');
    for(const [name,docs] of Object.entries(payload.subcollections||{})) for(const doc of docs) {
      if (name==='matches' && doc.id===id) continue;
      if (JSON.stringify(doc).includes(id)) throw Error('referência técnica em outra entidade');
    }
  }
  return {file,sha};
}
async function main() {
  const before=await read(),result=core.candidate(before.root,before.matches,before.registrations,
    manifest,draw._window,sourceHash);
  core.assertAllowedGameChanges(before.matches,result.games,manifest);
  // A prévia também comprova que os mesmos objetos passam pela serialização usada na escrita.
  core.norm(result.games);core.norm(result.t.scheduleWindow);core.norm(result.nextExternal);
  core.norm(before.root.data().history||[]);
  preview(result);
  console.log(JSON.stringify({mode:apply?'apply':'preview',preview:previewFile,hash:result.manifest,
    stateHash:result.stateHash,games:result.games.length,finals:result.reservations},null,2));
  if (!apply) return;
  if (result.manifest!==expected) throw Error('prévia mudou; abortado');
  const backup=backupAndCheck();
  console.log(JSON.stringify({backup:backup.file,backupSha256:backup.sha}));
  const frozenManifest=backup.file.replace(/\.json$/,'.approved-manifest.json');
  fs.writeFileSync(frozenManifest,manifestBytes,{mode:0o600,flag:'wx'});
  if (core.digest(fs.readFileSync(frozenManifest))!==manifestSha) throw Error('cópia do manifesto divergiu');
  let applied,now,rootFields;
  await db.runTransaction(async tx=>{
    const fresh=await read(tx);
    if (core.stateHash(fresh.root,fresh.matches,fresh.registrations)!==result.stateHash)
      throw Error('estado mudou desde a prévia; abortado sem escrita');
    applied=core.candidate(fresh.root,fresh.matches,fresh.registrations,manifest,draw._window,sourceHash);
    core.assertAllowedGameChanges(fresh.matches,applied.games,manifest);
    if (applied.manifest!==expected) throw Error('manifesto mudou durante a transação');
    now=new Date().toISOString();
    rootFields={scheduleWindow:core.norm(applied.t.scheduleWindow),
      externalOfficialDraw:core.norm({...applied.nextExternal,
        callOrderManifest:applied.manifest,callOrderAppliedAt:now}),
      history:core.norm((fresh.root.data().history||[]).concat({date:now,
        message:'Agenda oficial externa reconciliada com os PDFs e números originais.'}))};
    tx.update(ref,rootFields);
    const byId=new Map(applied.games.map(game=>[String(game.id),game]));
    fresh.matches.docs.forEach(doc=>tx.update(doc.ref,{jogo:core.norm(byId.get(doc.id))}));
  },{maxAttempts:1});
  const after=await read();
  const byId=new Map(applied.games.map(game=>[String(game.id),game]));
  if (after.matches.size!==manifest.expected.games ||
      after.registrations.size!==manifest.expected.registrations ||
      !after.matches.docs.every(doc=>String(doc.data().jogo?.id)===doc.id &&
        core.same(doc.data().jogo,byId.get(doc.id))) ||
      !core.same(after.root.data().scheduleWindow,rootFields.scheduleWindow) ||
      !core.same(after.root.data().externalOfficialDraw,rootFields.externalOfficialDraw) ||
      !core.same(after.root.data().history,rootFields.history))
    throw Error('pós-verificação divergiu; preservar backup e não repetir automaticamente');
  const receipt=backup.file.replace(/\.json$/,'.reconcile-receipt.json');
  fs.writeFileSync(receipt,JSON.stringify({schema:1,tournamentId,manifest:result.manifest,
    authorization:'Aceite de 2026-12-05 da prévia completa dos 116 jogos após publicação do código.',
    organizationNotice:'O dono informou em 2026-12-04 que os PDFs finais vieram da própria organização.',
    backupPath:backup.file,backupSha256:backup.sha,
    approvedManifestPath:frozenManifest,approvedManifestSha256:manifestSha,
    beforeRegistrationStamps:before.registrations.docs.map(doc=>[doc.id,doc.updateTime.seconds,doc.updateTime.nanoseconds]),
    afterRegistrationStamps:after.registrations.docs.map(doc=>[doc.id,doc.updateTime.seconds,doc.updateTime.nanoseconds]),
    afterStateHash:core.stateHash(after.root,after.matches,after.registrations),appliedAt:now,
    restore:'Somente por plano e autorização separados, usando o backup verificado.'},null,2),
  {mode:0o600,flag:'wx'});
  console.log(JSON.stringify({applied:true,verified:true,receipt}));
}
main().catch(error=>{console.error(error.stack||error.message);process.exitCode=1})
  .finally(async()=>{await admin.app().delete()});
