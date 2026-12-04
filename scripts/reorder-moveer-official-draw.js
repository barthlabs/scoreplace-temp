#!/usr/bin/env node
'use strict';

// Prévia por padrão. Aplicação exige o hash da prévia aprovada, backup e CAS.
const fs=require('node:fs');
const crypto=require('node:crypto');
const {isDeepStrictEqual}=require('node:util');
const {spawnSync}=require('node:child_process');
const admin=require('../functions/node_modules/firebase-admin');
const {credentialPath}=require('./firebase-service-account-token');
const draw=require('../functions-autodraw/draw-core');
const official=require('../functions-autodraw/external-official-draw-core');
const policy=require('./moveer-official-call-policy.json');
const ID='tour_1795032904592_b767e74d477070775d1086045c6bfe12';
const PREVIEW='/private/tmp/moveer-official-call-preview.md';
const apply=process.argv.includes('--apply');
const expected=(process.argv.find(arg=>arg.startsWith('--expected='))||'').slice(11);
if (apply && !/^[a-f0-9]{64}$/.test(expected)) throw Error('--apply exige --expected=<hash da prévia>');
const hash=value=>crypto.createHash('sha256').update(typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value)).digest('hex');
const credential=JSON.parse(fs.readFileSync(credentialPath(process.env),'utf8'));
admin.initializeApp({credential:admin.credential.cert(credential),projectId:'scoreplace-app'});
const db=admin.firestore(),ref=db.collection('tournaments').doc(ID);
const stamp=snap=>[snap.updateTime.seconds,snap.updateTime.nanoseconds];
function stateHash(root,matches) {
  return hash({root:stamp(root),matches:matches.docs.map(doc=>[doc.id,stamp(doc)])
    .sort((a,b)=>a[0].localeCompare(b[0]))});
}
function candidate(root,matches) {
  if (!root.exists || matches.size!==116) throw Error('alvo ou contagem de jogos mudou');
  const source=root.data();
  if (source.isSandbox || source.status!=='closed' || source.externalOfficialDraw?.games!==116 ||
      source.externalOfficialDraw?.finalReservations?.length!==3 ||
      source.scheduleWindow?.interleavedPlan?.schema!==2)
    throw Error('torneio fora do estado esperado');
  const games=matches.docs.map(doc=>doc.data().jogo);
  if (games.some(game=>!game?.id || game.courtCalledAt || game.startedAt || game.winner ||
      game.scoreP1!=null || game.scoreP2!=null || game.wo || game.resultAt || game.completedAt))
    throw Error('jogo iniciado ou com resultado; recuse a migração');
  const t={...source,matches:games};
  const model=draw._window.ScoreplacePhaseGridPlan;
  const order=official.scheduleOfficialCallOrder(t,games,model,draw._window,policy);
  model.assertPlan(t,t.scheduleWindow.interleavedPlan,t.scheduleWindow.days,draw._window);
  const schedule=draw._window._schGradeEstimada(t);
  if (!schedule?.complete || schedule.slots?.length!==116 ||
      !official.assertNoManualConflicts(games,schedule.slots,80)) throw Error('agenda inválida');
  draw._window._schAplicarGrade(t);
  const finals=official.callOrderNumbers(t,games,schedule.slots,model,order);
  if (new Set(games.map(game=>game.officialGameNumber)).size!==116 ||
      games.some(game=>!game.scheduledAt || !game.court || !Number.isSafeInteger(game.scheduledGameNumber)))
    throw Error('número ou agendamento ausente');
  const byId=new Map(games.map(game=>[String(game.id),game]));
  if (matches.docs.some(doc=>!byId.has(doc.id))) throw Error('IDs de jogos divergentes');
  const manifest=hash({schema:1,tournamentId:ID,stateHash:stateHash(root,matches),
    policyHash:hash(policy),planHash:hash(t.scheduleWindow.interleavedPlan),
    numbers:games.map(game=>[game.id,game.officialGameNumber,game.scheduledAt,game.court]).sort(),
    finals});
  return {t,games,order,finals,manifest,stateHash:stateHash(root,matches)};
}
function report(result) {
  const {t,games,order,finals}=result;
  const byId=new Map(games.map(game=>[game.id,game]));
  const model=draw._window.ScoreplacePhaseGridPlan;
  const lines=['# MOVEER FINALS — prévia da ordem de chamada','',
    'Nenhum dado foi alterado. Confrontos e grupos vêm do sorteio oficial já importado.','',
    '| Jogo | Categoria | Grupo | Início | Quadra | Confronto |',
    '| ---: | --- | --- | --- | --- | --- |'];
  for (const [index,item] of order.entries()) {
    const game=item.matchId?byId.get(item.matchId):null;
    const tile=item.finalCategory?t.scheduleWindow.interleavedPlan.blocks.find(block=>
      block.kind==='elimination' && block.category===item.finalCategory):null;
    const iso=game?.scheduledAt || (tile && new Date(Date.parse(tile.day+'T00:00:00-03:00')+
      model.minutes(tile.startTime)*60000).toISOString());
    const time=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(iso));
    const court=game?.court || String(t.courtNames?.[tile.courts[0]-1] || 'Quadra '+tile.courts[0]);
    const label=game?game.p1+' × '+game.p2:'Vencedor do G1 × vencedor do G2';
    lines.push(`| ${index+1} | ${game?.category||item.finalCategory} | ${game?.officialGroupLabel||'Final'} | ${time} | ${court} | ${label.replaceAll('|','\\|')} |`);
  }
  lines.push('','116 confrontos e 3 finais; seis quadras; nenhuma colisão de atleta ou quadra.','',
    'JOGO 2 fica às 09h30 após a atleta compartilhada terminar o JOGO 1. Masculino C entra às 09h, pausa a segunda onda e volta às 10h.','',
    'Manifesto da prévia: `'+result.manifest+'`.','');
  fs.writeFileSync(PREVIEW,lines.join('\n'),{mode:0o600});
}
async function main() {
  const [root,matches]=await Promise.all([ref.get(),ref.collection('matches').get()]);
  const result=candidate(root,matches);
  report(result);
  console.log(JSON.stringify({mode:apply?'apply':'preview',manifest:result.manifest,
    stateHash:result.stateHash,preview:PREVIEW,games:116,finals:result.finals},null,2));
  if (!apply) return;
  if (result.manifest!==expected) throw Error('prévia mudou; nova confirmação necessária');
  const backup=spawnSync(process.execPath,[require.resolve('./backup-torneio-operacional.js'),
    '--tournament='+ID],{encoding:'utf8',env:{...process.env,
      GOOGLE_APPLICATION_CREDENTIALS:credentialPath(process.env)}});
  if (backup.status!==0) throw Error('backup falhou: '+String(backup.stderr||backup.stdout).slice(-500));
  const backupPath=String(backup.stdout).match(/^  arquivo: (.+)$/m)?.[1];
  const backupSha=String(backup.stdout).match(/^  SHA-256: ([a-f0-9]{64})$/m)?.[1];
  if (!backupPath || !backupSha || hash(fs.readFileSync(backupPath))!==backupSha)
    throw Error('backup não verificado');
  let appliedCandidate;
  await db.runTransaction(async tx=>{
    const [freshRoot,freshMatches]=await Promise.all([tx.get(ref),tx.get(ref.collection('matches'))]);
    if (stateHash(freshRoot,freshMatches)!==result.stateHash)
      throw Error('estado mudou desde a prévia; abortado sem escrita');
    const fresh=candidate(freshRoot,freshMatches);
    if (fresh.manifest!==expected) throw Error('prévia mudou durante a transação');
    appliedCandidate=fresh;
    const now=new Date().toISOString();
    tx.update(ref,{scheduleWindow:fresh.t.scheduleWindow,
      externalOfficialDraw:{...freshRoot.data().externalOfficialDraw,
        finalReservations:fresh.finals,callOrderManifest:fresh.manifest,callOrderAppliedAt:now},
      history:(freshRoot.data().history||[]).concat({date:now,message:'Ordem oficial de chamada e grade MOVEER revisadas.'})});
    const byId=new Map(fresh.games.map(game=>[String(game.id),game]));
    freshMatches.docs.forEach(doc=>tx.update(doc.ref,{jogo:byId.get(doc.id)}));
  },{maxAttempts:1});
  const [after,afterMatches]=await Promise.all([ref.get(),ref.collection('matches').get()]);
  const expectedGames=new Map(appliedCandidate.games.map(game=>[String(game.id),game]));
  if (after.data().externalOfficialDraw?.callOrderManifest!==appliedCandidate.manifest ||
      !isDeepStrictEqual(after.data().scheduleWindow,appliedCandidate.t.scheduleWindow) ||
      !isDeepStrictEqual(after.data().externalOfficialDraw.finalReservations,appliedCandidate.finals) ||
      afterMatches.size!==116 || afterMatches.docs.some(doc=>
        !isDeepStrictEqual(doc.data().jogo,expectedGames.get(doc.id))))
    throw Error('pós-verificação divergiu; preservar backup e não repetir automaticamente');
  const receipt=backupPath.replace(/\.json$/,'.call-order-receipt.json');
  fs.writeFileSync(receipt,JSON.stringify({schema:1,tournamentId:ID,manifest:result.manifest,
    backupPath,backupSha,afterStateHash:stateHash(after,afterMatches),appliedAt:after.data().externalOfficialDraw.callOrderAppliedAt},null,2),
  {mode:0o600,flag:'wx'});
  console.log(JSON.stringify({applied:true,verified:true,receipt}));
}
main().catch(error=>{console.error(error.stack||error.message);process.exitCode=1})
  .finally(async()=>{await admin.app().delete()});
