#!/usr/bin/env node
'use strict';
// Ajuste autorizado do Paineiras. Dry-run prepara um backup privado integral;
// --apply exige o mesmo updateTime e um recibo da versão já publicada.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {createRequire}=require('node:module');
const {isDeepStrictEqual}=require('node:util');
const backendRequire=createRequire(path.join(__dirname,'..','functions','package.json'));
const {initializeApp,applicationDefault,getApps}=backendRequire('firebase-admin/app');
const {getFirestore}=backendRequire('firebase-admin/firestore');
const hasDrawnBracket=require('../functions/has-drawn-bracket');
const drawWindow=require('../functions-autodraw/draw-core')._window;
const ID='tour_1796730331772_ceb376c436e7828be531aa9d2b4a91f2';
const BACKUP=path.join(__dirname,'..','.claude','backups','paineiras-criteria-before-update.json');
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
const fail=reason=>{throw new Error(reason);};
const canonical=value=>{
  if(value&&typeof value.toJSON==='function') return canonical(value.toJSON());
  if(Array.isArray(value)) return value.map(canonical);
  if(value&&typeof value==='object') return Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])]));
  return value;
};
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const withoutCriteria=t=>{
  const {rankingPrimary,tiebreakers,...rest}=t;
  const {tieResolution,...fmt2}=rest.fmt2;
  return {...rest,fmt2};
};
const withoutCriteriaAndSignature=t=>{
  const rest=withoutCriteria(t),window=rest.scheduleWindow;
  if(!window||!window.interleavedPlan)return rest;
  const {inputSignature,...plan}=window.interleavedPlan;
  return {...rest,scheduleWindow:{...window,interleavedPlan:plan}};
};
const WANTED={rankingPrimary:'wins',tiebreakers:['saldo_games'],tieResolution:'referee_draw'};
function validarCriterios(t,wanted=WANTED,win=drawWindow){
  if(!t||!t.fmt2||!t.fmt2.eliminatoria) fail('Formato eliminatório não confirmado.');
  if(wanted.tieResolution!=='referee_draw'||wanted.rankingPrimary!=='wins'||
     !same(wanted.tiebreakers,['saldo_games'])||
     !same(Object.keys(wanted).sort(),Object.keys(WANTED).sort())) fail('Proposta de critérios inesperada.');
  const cfg={...t.fmt2,tieResolution:wanted.tieResolution};
  const individual=cfg.disputa==='individual'||
    ['rei_rainha','sorteio_rodada','super_eight','rotation_groups_8','rotation_groups'].includes(cfg.parceria);
  const opening=!!(cfg.eliminatoria&&cfg.eliminatoria.openReiRainha);
  const teams=!!((cfg.teamCompetition&&cfg.teamCompetition.enabled)||
    (t.teamCompetition&&t.teamCompetition.enabled));
  if(teams||!(individual||opening)) fail('Sorteio presencial incompatível com o formato ou equipes.');
  if(!opening) fail('Abertura Rei/Rainha não confirmada no documento.');
  if(hasDrawnBracket(t)) fail('Chave já sorteada; revisão manual dos efeitos antes de alterar critérios.');
  const proposed={...t,rankingPrimary:wanted.rankingPrimary,tiebreakers:[...wanted.tiebreakers],fmt2:cfg};
  if(!same(withoutCriteria(t),withoutCriteria(proposed))) fail('Proposta altera campos fora dos critérios.');
  const plan=t.scheduleWindow&&t.scheduleWindow.interleavedPlan;
  let repaired=false,oldSignature=plan?.inputSignature||'',newSignature=oldSignature;
  if(plan!=null){
    if(!win||!win.ScoreplacePhaseGridPlan||typeof win.ScoreplacePhaseGridPlan.assertPlan!=='function')
      fail('Motor de validação da agenda indisponível.');
    const days=t.scheduleWindow.days;
    const engine=win.ScoreplacePhaseGridPlan;
    let originalValid=true;
    try { engine.assertPlan(t,plan,days,win); }
    catch(_error){ originalValid=false; }
    if(!originalValid){
      const currentProjection=engine.project(t,win),proposedProjection=engine.project(proposed,win);
      const currentSuggestion=engine.suggestProjected(t,days,win,currentProjection);
      const proposedSuggestion=engine.suggestProjected(proposed,days,win,proposedProjection);
      if(currentSuggestion?.error||!currentSuggestion?.plan||proposedSuggestion?.error||!proposedSuggestion?.plan)
        fail('Não foi possível recalcular a assinatura da agenda.');
      const a=currentSuggestion.plan,b=proposedSuggestion.plan;
      if(!a.inputSignature||a.inputSignature!==b.inputSignature||
         a.timingVersion!==plan.timingVersion||b.timingVersion!==plan.timingVersion||
         a.schedulePolicyVersion!==plan.schedulePolicyVersion||b.schedulePolicyVersion!==plan.schedulePolicyVersion||
         currentProjection.jobs.length!==plan.blocks.length||proposedProjection.jobs.length!==plan.blocks.length||
         currentProjection.jobs.reduce((n,j)=>n+j.games,0)!==plan.totalGames||
         proposedProjection.jobs.reduce((n,j)=>n+j.games,0)!==plan.totalGames||
         !same(currentProjection.capacities,plan.capacities)||!same(proposedProjection.capacities,plan.capacities))
        fail('A agenda mudou além da assinatura; reparo recusado.');
      const {inputSignature,...planWithoutSignature}=plan;
      const repairedPlan={...plan,inputSignature:a.inputSignature};
      const {inputSignature:discarded,...repairedWithoutSignature}=repairedPlan;
      if(!same(planWithoutSignature,repairedWithoutSignature)) fail('Reparo alteraria a agenda.');
      try { engine.assertPlan(t,repairedPlan,days,win); engine.assertPlan(proposed,repairedPlan,days,win); }
      catch(error){ fail('Agenda não aceita reparo de assinatura: '+error.message); }
      repaired=true;newSignature=a.inputSignature;
    } else {
      try { engine.assertPlan(proposed,plan,days,win); }
      catch(error){ fail('Proposta incompatível com agenda: '+error.message); }
    }
  }
  return {proposed,interleavedPlan:plan!=null,teamCompetition:teams,hasDrawnBracket:false,
    planValidated:plan!=null,validatedPlan:plan!=null?{...plan,inputSignature:newSignature}:null,
    repaired,oldSignature,newSignature};
}

async function main(){
  const args=process.argv.slice(2), apply=args.includes('--apply');
  if(args.includes('--dry-run')===apply) fail('Escolha --dry-run ou --apply.');
  const releaseAt=args.indexOf('--release-hash'), releaseHash=releaseAt<0?'':args[releaseAt+1];
  if(apply&&!/^[a-f0-9]{64}$/.test(releaseHash||'')) fail('Hash do recibo da versão publicada obrigatório.');
  if(!getApps().length) initializeApp({credential:applicationDefault(),projectId:'scoreplace-app'});
  const db=getFirestore(),ref=db.collection('tournaments').doc(ID),snap=await ref.get();
  if(!snap.exists) fail('Torneio não encontrado.');
  const t=snap.data(), revision=snap.updateTime.toDate().toISOString();
  if(t.id&&t.id!==ID) fail('Identidade do documento divergente.');
  const wanted=WANTED;
  const validation=validarCriterios(t,wanted);
  const current={rankingPrimary:t.rankingPrimary,tiebreakers:t.tiebreakers,tieResolution:t.fmt2.tieResolution};
  const already=isDeepStrictEqual(current,wanted)&&!validation.repaired;
  if(!apply){
    const record={id:ID,updateTime:revision,data:t,createdAt:new Date().toISOString(),
      authorization:'Dono: critérios configurados conforme pedido; "Sim, autorizo backup e migração desse torneio". Reparo pontual da assinatura necessário para preservar a agenda.'};
    fs.mkdirSync(path.dirname(BACKUP),{recursive:true,mode:0o700});
    fs.writeFileSync(BACKUP,JSON.stringify(record),{mode:0o600});
    fs.chmodSync(BACKUP,0o600);
    console.log(JSON.stringify({mode:'dry-run',already,revision,backupHash:hash(fs.readFileSync(BACKUP)),
      hasDrawnBracket:validation.hasDrawnBracket,interleavedPlan:validation.interleavedPlan,
      teamCompetition:validation.teamCompetition,planValidated:validation.planValidated,
      repaired:validation.repaired,oldSignature:validation.oldSignature,newSignature:validation.newSignature,
      current,wanted}));
    return;
  }
  const backupBytes=fs.readFileSync(BACKUP), backup=JSON.parse(backupBytes);
  if(backup.id!==ID||backup.updateTime!==revision||!same(backup.data,t))
    fail('Documento mudou desde o backup; refaça o dry-run.');
  if(already){ console.log('✓ critérios já configurados e agenda validada; nenhuma escrita'); return; }
  let appliedSignature=validation.newSignature;
  await db.runTransaction(async tx=>{
    const fresh=await tx.get(ref), value=fresh.data();
    if(!fresh.exists||fresh.updateTime.toDate().toISOString()!==backup.updateTime||
       !same(value,backup.data)) fail('Documento mudou durante a transação.');
    const freshValidation=validarCriterios(value,wanted);
    appliedSignature=freshValidation.newSignature;
    if(freshValidation.repaired){
      tx.update(ref,'rankingPrimary',wanted.rankingPrimary,'tiebreakers',wanted.tiebreakers,
        'fmt2.tieResolution',wanted.tieResolution,
        'scheduleWindow.interleavedPlan.inputSignature',freshValidation.newSignature,
        {lastUpdateTime:fresh.updateTime});
    }else{
      tx.update(ref,'rankingPrimary',wanted.rankingPrimary,'tiebreakers',wanted.tiebreakers,
        'fmt2.tieResolution',wanted.tieResolution,{lastUpdateTime:fresh.updateTime});
    }
  });
  const post=(await ref.get()).data();
  if(post.rankingPrimary!==wanted.rankingPrimary||!isDeepStrictEqual(post.tiebreakers,wanted.tiebreakers)||
      post.fmt2.tieResolution!==wanted.tieResolution) fail('Pós-leitura dos critérios divergente.');
  if(validation.interleavedPlan&&post.scheduleWindow?.interleavedPlan?.inputSignature!==appliedSignature)
    fail('Assinatura da agenda divergiu após a gravação.');
  if(!same(withoutCriteriaAndSignature(post),withoutCriteriaAndSignature(backup.data)))
    fail('Pós-leitura encontrou alteração fora dos critérios.');
  console.log(JSON.stringify({mode:'applied',backupHash:hash(backupBytes),releaseHash,
    rankingPrimary:post.rankingPrimary,tiebreakers:post.tiebreakers,tieResolution:post.fmt2.tieResolution,
    repaired:validation.repaired,oldSignature:validation.oldSignature,newSignature:validation.newSignature}));
}
if(require.main===module) main().catch(error=>{console.error('✗ critérios:',error.message);process.exitCode=1;});
module.exports={validarCriterios,withoutCriteria,withoutCriteriaAndSignature,same,WANTED};
