'use strict';
const assert=require('node:assert/strict');
const w=require('../functions-autodraw/draw-core')._window,F=w.FORMAT2,G=w.ScoreplacePhaseGridPlan;
function scenario(names,sizes,groups,games,quota,mode='rotation_groups') {
 const c=F.defaultConfig('Beach Tennis');Object.assign(c,{parceria:mode,disputa:mode==='single'?'individual':'dupla',classificados:2,classifScope:'per_group'});
 const dest=quota?'elimination':'ranking';
 Object.assign(c.eliminatoria,{ativa:!!quota,openReiRainha:false,origem:'formar',formacao:'performance',linhas:1,dupla:false,terceiro:true});
 if(mode==='rotation_groups')c.rotationCategoryRules=names.map((category,i)=>({category,destination:dest,groupFormation:{mode:'size',value:groups[i]},rounds:games[i],allowRepeatPartners:games[i]>=groups[i]}));
 else {c.parceria='fixa';c.grupos=2;c.groupFormation={mode:'count',value:2};}
 if(quota)c.qualificationCategoryRules=names.map((category,i)=>({category,perGroup:quota[i]}));
 const t={fmt2:c,sport:'Beach Tennis',combinedCategories:names,gameDuration:15,callTime:2,warmupTime:3,setupScope:'first_round',courtCount:6,maxParticipantsByCategory:Object.fromEntries(names.map((name,i)=>[name,sizes[i]]))};
 return t;
}
const D=[{day:'2026-12-01',startTime:'08:00',endTime:'22:00'}];
module.exports={w,F,G,scenario,D};
if (require.main===module) {
  function propose(t) {
    const result=G.suggestProjected(t,D,w);
    assert(!result.error,result.error);
    G.assertPlan(t,result.plan,D,w);
    return result.plan;
  }
  const names=['Divisão B','Divisão C'];
  const t=scenario(names,[16,32],[8,8],[5,5],[4,2]);
  const plan=propose(t);
  assert.equal(plan.totalGames,68);
  const proposed=G.suggestProjected(t,D,w),defaults=G.suggestedAssignments(proposed.tiles,6,t);
  assert.deepEqual(defaults.map(r=>[r.label,r.entry,r.courts]),[
    ['B1',1,[1,2]],['B2',2,[1,2]],['C1',1,[3,4]],['C2',1,[5,6]],['C3',2,[3,4]],['C4',2,[5,6]]
  ]);
  const assigned=G.applyAssignments(proposed.tiles,plan,D,defaults);assert(!assigned.error,assigned.error);
  G.assertPlan(t,assigned.plan,D,w);assert.equal(assigned.plan.inputSignature,plan.inputSignature);
  assert.deepEqual(G.toPlan(assigned.plan,G.expand(assigned.plan,t)),assigned.plan);
  assert.deepEqual(G.toPlan(plan,G.expand(plan,t)),plan);
  assert.deepEqual(G.suggestProjected({...t,scheduleWindow:{days:D,interleavedPlan:assigned.plan}},D,w).plan,assigned.plan);
  for(const row of defaults) {
    const games=assigned.tiles.filter(tile=>tile.assignment?.label===row.label);
    assert.equal(games.length,10);
    assert.deepEqual([...new Set(games.map(tile=>tile.court))].sort(),row.courts);
    assert(games.every(tile=>tile.games===1));
  }
  const early=assigned.tiles.filter(tile=>tile.assignment?.entry===1),late=assigned.tiles.filter(tile=>tile.assignment?.entry===2);
  assert(Math.max(...early.map(t=>G.minutes(t.startTime)+t.duration))<=Math.min(...late.map(t=>G.minutes(t.startTime))));
  assert.equal(new Set(early.filter(t=>t.startTime===D[0].startTime).map(t=>t.court)).size,6);
  for(const corrupt of [
    rows=>rows.pop(), rows=>rows[2].courts=[1], rows=>rows[0].courts=[1,1],rows=>rows[0].phaseIndex='0',
    rows=>rows[0].unknown=true, rows=>rows[0].entry=9,rows=>rows[0].courts=[],rows=>rows[0].label='a'.repeat(49),
    rows=>rows[0].label='bad\u202e',rows=>{rows[0].label='É\u00a0 A';rows[1].label='e a';}
  ]) {
    const rows=structuredClone(defaults);corrupt(rows);assert(G.applyAssignments(proposed.tiles,plan,D,rows).error);
    assert.throws(()=>G.assertPlan(t,{...assigned.plan,groupAssignments:rows},D,w));
  }
  const renamed=structuredClone(defaults);renamed[0].label=' B\u00a0\tPrimeiro ';
  assert.equal(G.applyAssignments(proposed.tiles,plan,D,renamed).plan.groupAssignments[0].label,'B Primeiro');
  const changed=structuredClone(assigned.plan);changed.blocks[0].courts=[6];
  assert.throws(()=>G.assertPlan(t,changed,D,w),/quadra/);
  assert.deepEqual(G.applyAssignments(assigned.tiles,assigned.plan,D,[]).plan.groupAssignments,[]);

  assert.equal(plan.blocks[0].category,names[0]);
  for(const [i,name] of names.entries()) {
    assert.equal(plan.blocks.filter(b=>b.category===name&&!b.phaseIndex).length,[20,40][i]);
    assert.equal(plan.blocks.filter(b=>b.category===name&&b.phaseIndex===1).length,4);
  }
  const smaller=structuredClone(t);smaller.fmt2.qualificationCategoryRules[0].perGroup=2;
  assert.throws(()=>G.assertPlan(smaller,plan,D,w),/desatualizada/);
  for(const [people,size,games,tiles,total] of [[8,4,3,2,6],[8,8,7,14,14],[8,8,14,28,28],[12,12,3,9,9]]) {
    const p=propose(scenario(['A'],[people],[size],[games]));
    assert.equal(p.totalGames,total);assert.equal(p.blocks.length,tiles);
    if(size===8)assert.equal(p.blocks.filter(b=>b.startTime==='08:00').length,2);
  }
  for(const mode of ['single','fixa']) assert(propose(scenario(['A'],[16],[8],[3],[2],mode)).totalGames>1);
  const n=[16,16,16,8,8,8,8],cats=n.map((_,i)=>'Categoria '+i);
  const m=scenario(cats,n,n.map(()=>8),n.map(x=>x===8?7:5),n.map(()=>2));
  m.fmt2.qualificationCategoryRules=m.fmt2.qualificationCategoryRules.slice(0,3);
  m.fmt2.rotationCategoryRules.slice(3).forEach(r=>r.destination='ranking');
  assert.equal(propose(m).totalGames,119);
  const validate=(cfg)=>F.qualificationError(cfg,names,c=>t.maxParticipantsByCategory[c],t.sport);
  for(const change of [c=>c.qualificationCategoryRules.pop(),c=>c.qualificationCategoryRules[0].perGroup=9,
    c=>c.qualificationCategoryRules[0].extra=true,c=>c.qualificationCategoryRules[1].category=names[0]]) {
    const cfg=structuredClone(t.fmt2);change(cfg);assert(validate(cfg));
  }
  const generic=structuredClone(t);generic.fmt2.eliminatoria.ativa=false;
  generic.fmt2.rotationCategoryRules.forEach(r=>r.destination='ranking');delete generic.fmt2.qualificationCategoryRules;
  assert.equal(propose(generic).totalGames,60);
  const two=scenario(names,[16,16],[8,8],[5,5],[4,4]);
  two.fmt2.eliminatoria.openReiRainha=true;
  two.fmt2.eliminatoria.formationQualificationCategoryRules=names.map(category=>({category,perGroup:2}));
  const phases=p=>[0,1,2].map(i=>p.blocks.filter(b=>b.phaseIndex===i).reduce((n,b)=>n+b.games,0));
  assert.deepEqual(phases(propose(two)),[40,12,2]);
  two.fmt2.eliminatoria.formationCategoryRules=two.fmt2.rotationCategoryRules.map(r=>({...r,groupFormation:{mode:'size',value:4},rounds:3}));
  assert.deepEqual(phases(propose(two)),[40,12,2]);
  const directCfg=F.defaultConfig('Beach Tennis');
  directCfg.classifAtiva=false;directCfg.disputa='dupla';
  Object.assign(directCfg.eliminatoria,{ativa:true,openReiRainha:true,reiRainhaCut:2,
    formacao:'performance',semeadura:'performance',linhas:1,dupla:false,terceiro:true});
  const directDay={day:'2026-12-19',startTime:'09:00',endTime:'19:00'};
  function directTournament(categories,courtsByCategory){
    return {fmt2:directCfg,sport:'Beach Tennis',combinedCategories:categories,
      maxParticipantsByCategory:Object.fromEntries(categories.map(category=>[category,16])),
      courtCount:6,gameDuration:25,callTime:5,warmupTime:5,setupScope:'first_round',
      scheduleWindow:{mode:'organizer',days:[directDay],
        categoryWindows:categories.map(category=>({category,day:directDay.day,startTime:'09:00',endTime:'19:00'})),
        categoryCourts:categories.map((category,index)=>({category,day:directDay.day,courts:courtsByCategory[index]}))}};
  }
  const directOne=G.suggestProjected(directTournament(['A'],[[1,2,3,4,5,6]]),[directDay],w);
  assert(!directOne.error,directOne.error);
  assert.deepEqual([0,1].map(index=>directOne.tiles.filter(tile=>tile.phaseIndex===index).reduce((n,tile)=>n+tile.games,0)),[12,4],
    '16 pessoas formam 4 quartetos com 3 jogos, depois semifinal, final e terceiro lugar');
  assert.equal(Math.min(...directOne.tiles.map(tile=>G.minutes(tile.startTime))),540,'primeira fase começa às 09:00');
  const directTwo=G.suggestProjected(directTournament(['A','B'],[[1,2,3],[4,5,6]]),[directDay],w);
  assert(!directTwo.error,directTwo.error);
  for(const category of ['A','B']){
    const tiles=directTwo.tiles.filter(tile=>tile.category===category);
    assert.deepEqual([0,1].map(index=>tiles.filter(tile=>tile.phaseIndex===index).reduce((n,tile)=>n+tile.games,0)),[12,4]);
    assert.equal(Math.min(...tiles.map(tile=>G.minutes(tile.startTime))),540);
    assert(Math.max(...tiles.map(tile=>G.minutes(tile.startTime)+tile.duration))>
      Math.max(...directOne.tiles.map(tile=>G.minutes(tile.startTime)+tile.duration)),
      'ao dividir 6 quadras em 3 por categoria, o término é recalculado');
  }
  const timedTournament=directTournament(['A','B'],[[1,2,3,4],[5,6]]);
  const released=directTournament(['Fem B+ A','Masc C- D+'],[[1,2,3,4],[5,6]]);
  released.scheduleWindow.categoryOpenings=[
    {category:'Fem B+ A',day:directDay.day,startTime:'09:00',courts:[1,2,3,4]},
    {category:'Masc C- D+',day:directDay.day,startTime:'09:00',courts:[5,6]}
  ];
  const releasedPlan=G.suggestProjected(released,[directDay],w);
  assert(!releasedPlan.error,releasedPlan.error);
  const firstFem=releasedPlan.tiles.filter(tile=>tile.category==='Fem B+ A' && tile.kind==='groups');
  const firstMasc=releasedPlan.tiles.filter(tile=>tile.category==='Masc C- D+' && tile.kind==='groups');
  assert.deepEqual(firstFem.map(tile=>[tile.groupNumber,tile.startTime,tile.court]),
    [[1,'09:00',1],[2,'09:00',2],[3,'09:00',3],[4,'09:00',4]]);
  assert.deepEqual(firstMasc.filter(tile=>tile.startTime==='09:00').map(tile=>tile.court),[5,6]);
  assert(firstFem.every(tile=>tile.duration===85),'três jogos de 25 minutos e preparação de 10 minutos terminam às 10:25');
  assert.deepEqual(firstMasc.filter(tile=>tile.startTime>'09:00').map(tile=>[tile.startTime,tile.court]),
    [['10:25',5],['10:25',6]],'os grupos masculinos seguintes permanecem nas duas quadras atribuídas à categoria');
  assert.equal(Math.max(...firstMasc.map(tile=>G.minutes(tile.startTime)+tile.duration)),710,
    'doze jogos Rei/Rainha em duas quadras terminam às 11:50');
  const automatic=directTournament(['Fem B+ A','Masc C- D+','Masc B- C+'],[[1,2,3,4],[5,6],[3,4,5,6]]);
  automatic.scheduleWindow.autoCourtPriority=true;
  automatic.scheduleWindow.categoryPriority=[{day:directDay.day,categories:['Fem B+ A','Masc C- D+','Masc B- C+']}];
  automatic.scheduleWindow.categoryWindows.find(row=>row.category==='Masc B- C+').startTime='10:30';
  const automaticPlan=G.suggestProjected(automatic,[directDay],w);
  assert(!automaticPlan.error,automaticPlan.error);
  const groupsOf=category=>automaticPlan.tiles.filter(tile=>tile.category===category && tile.kind==='groups');
  assert.deepEqual(groupsOf('Fem B+ A').map(tile=>tile.court),[1,2,3,4]);
  assert.deepEqual(groupsOf('Masc C- D+').map(tile=>[tile.startTime,tile.court]),
    [['09:00',5],['09:00',6],['10:25',5],['10:25',6]],
    'a segunda categoria continua nas quadras liberadas sem buraco entre suas ondas');
  assert.deepEqual(groupsOf('Masc B- C+').filter(tile=>tile.startTime==='10:30').map(tile=>tile.court),[3,4],
    'a terceira categoria usa somente as duas quadras livres, ignorando reservas manuais antigas');
  G.assertPlan(automatic,automaticPlan.plan,[directDay],w);
  const concentrated=directTournament(['Primeira','Segunda'],[[1,2,3,4],[5,6]]);
  concentrated.scheduleWindow.autoCourtPriority=true;
  concentrated.scheduleWindow.categoryPriority=[{day:directDay.day,categories:['Primeira','Segunda']}];
  concentrated.scheduleWindow.categoryAllocation=[{day:directDay.day,mode:'compact'}];
  const concentratedPlan=G.suggestProjected(concentrated,[directDay],w);
  assert(!concentratedPlan.error,concentratedPlan.error);
  assert.deepEqual(['Primeira','Segunda'].map(category=>concentratedPlan.tiles.filter(tile=>
    tile.category===category && tile.kind==='groups' && tile.startTime==='09:00').length),[4,2],
    'concentrar dá o máximo de quadras à primeira categoria e preenche a sobra com a segunda');
  G.assertPlan(concentrated,concentratedPlan.plan,[directDay],w);
  const limited=structuredClone(concentrated);
  limited.scheduleWindow.categoryWindows.find(row=>row.category==='Segunda').startTime='12:00';
  limited.scheduleWindow.categoryCourtLimits=[{category:'Segunda',maxCourts:2}];
  const limitedPlan=G.suggestProjected(limited,[directDay],w);
  assert(!limitedPlan.error,limitedPlan.error);
  const limitedGroups=limitedPlan.tiles.filter(tile=>tile.category==='Segunda' && tile.kind==='groups');
  assert.equal(limitedGroups.filter(tile=>tile.startTime==='12:00').length,2,
    'o início ajustado coloca dois grupos da categoria ao meio-dia');
  assert.equal(Math.max(...limitedGroups.map(tile=>G.minutes(tile.startTime)+tile.duration)),890,
    'doze jogos em duas quadras duram 170 minutos e terminam às 14:50');
  G.assertPlan(limited,limitedPlan.plan,[directDay],w);
  assert.throws(()=>G.assertPlan(limited,concentratedPlan.plan,[directDay],w),/desatualizada/,
    'alterar o teto de quadras invalida a proposta anterior');
  const balanced=structuredClone(concentrated);
  balanced.scheduleWindow.categoryAllocation[0].mode='spread';
  const balancedPlan=G.suggestProjected(balanced,[directDay],w);
  assert(!balancedPlan.error,balancedPlan.error);
  assert.deepEqual(['Primeira','Segunda'].map(category=>balancedPlan.tiles.filter(tile=>
    tile.category===category && tile.kind==='groups' && tile.startTime==='09:00').length),[3,3],
    'distribuir reparte igualmente as seis quadras entre categorias prontas');
  G.assertPlan(balanced,balancedPlan.plan,[directDay],w);
  assert.throws(()=>G.assertPlan(balanced,concentratedPlan.plan,[directDay],w),/desatualizada/,
    'trocar a política exige nova proposta antes de gerar jogos');
  const perCategory=structuredClone(concentrated);
  perCategory.scheduleWindow.categoryAllocation=[];
  perCategory.scheduleWindow.categoryDistribution=[{category:'Primeira',mode:'spread'},
    {category:'Segunda',mode:'compact'}];
  const perCategoryPlan=G.suggestProjected(perCategory,[directDay],w);
  assert(!perCategoryPlan.error,perCategoryPlan.error);
  assert.deepEqual(['Primeira','Segunda'].map(category=>perCategoryPlan.tiles.filter(tile=>
    tile.category===category && tile.kind==='groups' && tile.startTime==='09:00').length),[3,3],
    'o toggle da primeira categoria distribui as quadras com a próxima');
  perCategory.scheduleWindow.categoryDistribution[0].mode='compact';
  const perCategoryCompact=G.suggestProjected(perCategory,[directDay],w);
  assert(!perCategoryCompact.error,perCategoryCompact.error);
  assert.deepEqual(['Primeira','Segunda'].map(category=>perCategoryCompact.tiles.filter(tile=>
    tile.category===category && tile.kind==='groups' && tile.startTime==='09:00').length),[4,2],
    'o toggle da primeira categoria concentra suas quadras mesmo se a próxima estiver pronta');
  const threeWay=directTournament(['Primeira','Segunda','Terceira'],[[1,2,3,4],[3,4,5,6],[1,2,5,6]]);
  threeWay.scheduleWindow.autoCourtPriority=true;
  threeWay.scheduleWindow.categoryPriority=[{day:directDay.day,categories:threeWay.combinedCategories}];
  threeWay.scheduleWindow.categoryAllocation=[{day:directDay.day,mode:'spread'}];
  const threeWayPlan=G.suggestProjected(threeWay,[directDay],w);
  assert(!threeWayPlan.error,threeWayPlan.error);
  assert.deepEqual(threeWay.combinedCategories.map(category=>threeWayPlan.tiles.filter(tile=>
    tile.category===category && tile.kind==='groups' && tile.startTime==='09:00').length),[2,2,2],
    'três categorias prontas dividem igualmente seis quadras');
  G.assertPlan(threeWay,threeWayPlan.plan,[directDay],w);
  const nextDay={day:'2026-12-20',startTime:'09:00',endTime:'19:00'};
  const daily=directTournament(['Primeira','Segunda','Terceira'],[[1,2,3,4],[5,6],[1,2,3,4]]);
  daily.scheduleWindow.days=[{...directDay,endTime:'10:25'},nextDay];
  daily.scheduleWindow.categoryWindows=daily.combinedCategories.flatMap(category=>[
    {category,day:directDay.day,startTime:'09:00',endTime:'10:25'},
    {category,day:nextDay.day,startTime:'09:00',endTime:'19:00'}]);
  daily.scheduleWindow.autoCourtPriority=true;
  daily.scheduleWindow.categoryPriority=[
    {day:directDay.day,categories:['Primeira','Segunda','Terceira']},
    {day:nextDay.day,categories:['Terceira','Segunda','Primeira']}];
  daily.scheduleWindow.categoryAllocation=[
    {day:directDay.day,mode:'compact'},{day:nextDay.day,mode:'compact'}];
  const dailyPlan=G.suggestProjected(daily,daily.scheduleWindow.days,w);
  assert(!dailyPlan.error,dailyPlan.error);
  assert.deepEqual(dailyPlan.tiles.filter(tile=>tile.day===nextDay.day && tile.startTime==='09:00' &&
    tile.kind==='groups').map(tile=>[tile.category,tile.court]),[
      ['Terceira',1],['Terceira',2],['Terceira',3],['Terceira',4],['Segunda',5],['Segunda',6]],
    'a prioridade invertida no segundo dia distribui as primeiras seis quadras');
  G.assertPlan(daily,dailyPlan.plan,daily.scheduleWindow.days,w);
  const femaleElimination=releasedPlan.tiles.filter(tile=>tile.category==='Fem B+ A' && tile.kind==='elimination');
  assert.equal(femaleElimination.length,4,'duas semifinais, final e terceiro lugar estão previstos');
  assert.equal(new Set(femaleElimination.map(tile=>tile.court)).size,2,
    'a eliminatória de quatro grupos ocupa apenas duas quadras e libera as outras duas');
  G.assertPlan(released,releasedPlan.plan,[directDay],w);
  const timedProposal=G.suggestProjected(timedTournament,[directDay],w);
  assert(!timedProposal.error,timedProposal.error);
  const timedRows=G.suggestedAssignments(timedProposal.tiles,6,timedTournament).map(row=>({
    ...row,
    entry:row.category==='B' && row.groupNumber>2 ? 2 : 1,
    courts:[row.category==='A' ? row.groupNumber : row.groupNumber<=2 ? row.groupNumber+4 : row.groupNumber+2],
    day:directDay.day,
    startTime:row.category==='B' && row.groupNumber>2 ? '10:30' : '09:00'
  }));
  const timed=G.applyAssignments(timedProposal.tiles,timedProposal.plan,[directDay],timedRows);
  assert(!timed.error,timed.error);
  assert.equal(timed.plan.editorVersion,3);
  G.assertPlan(timedTournament,timed.plan,[directDay],w);
  assert.deepEqual(timed.tiles.filter(tile=>tile.kind==='groups').map(tile=>[tile.category,tile.groupNumber,tile.startTime,tile.court]),[
    ['A',1,'09:00',1],['A',2,'09:00',2],['A',3,'09:00',3],['A',4,'09:00',4],
    ['B',1,'09:00',5],['B',2,'09:00',6],['B',3,'10:30',5],['B',4,'10:30',6]
  ]);
  const timedReopened=G.suggestProjected({...timedTournament,scheduleWindow:{...timedTournament.scheduleWindow,
    interleavedPlan:timed.plan}},[directDay],w);
  assert(!timedReopened.error,timedReopened.error);
  assert.deepEqual(timedReopened.plan,timed.plan,'salvar e reabrir conserva a escolha de cada grupo');
  const shiftedGroup=structuredClone(timed.plan);
  shiftedGroup.blocks.find(block=>block.category==='A' && block.kind==='groups' && block.groupNumber===1).startTime='09:05';
  assert.throws(()=>G.assertPlan(timedTournament,shiftedGroup,[directDay],w),/grupo|horário|quadra|abertura/);
  const collided=structuredClone(timedRows);
  collided.find(row=>row.category==='B' && row.groupNumber===1).courts=[1];
  assert.match(G.applyAssignments(timedProposal.tiles,timedProposal.plan,[directDay],collided).error,/quadra 1/);
  const fixed=scenario(['Times'],[16],[4],[3],null,'fixa');
  fixed.fmt2.rodadas={modo:'todos',turnos:'ida'};
  fixed.fmt2.teamCompetition={enabled:true,teamCount:8,teamNames:Array.from({length:8},(_,i)=>'Time '+i),
    schedule:{enabled:true,mode:'structured',teamsPerGroup:2,gamesPerPairByCategory:{Times:3},groupFormationByCategory:{Times:{mode:'count',value:2}}}};
  assert.equal(propose(fixed).totalGames,12);
  const total=scenario([],[],[],[],null,'single');
  total.maxParticipants=8;total.fmt2.rodadas={modo:'todos',turnos:'ida'};
  assert.equal(propose(total).totalGames,12);
  const tie=require('../functions-autodraw/phase-tie-core');
  const next=F.compileToPhases(t.fmt2,{sport:t.sport,categories:names}).phases[1];
  assert(tie.boundariesFor(F.qualificationForCategory(next,names[0]),8).includes(4));
  assert(tie.boundariesFor(F.qualificationForCategory(next,names[1]),8).includes(2));
  const restricted=structuredClone(generic),days=[D[0],{...D[0],day:'2026-12-02'}];
  restricted.scheduleWindow={days,categoryWindows:[{category:names[0],day:days[1].day,startTime:'10:00',endTime:'20:00'}]};
  const delayed=G.suggestProjected(restricted,days,w);
  assert(!delayed.error,delayed.error);G.assertPlan(restricted,delayed.plan,days,w);
  assert(delayed.tiles.filter(tile=>tile.category===names[0]).every(tile=>tile.day===days[1].day && tile.startTime>='10:00'),
    'nova grade respeita o dia e a abertura escolhidos para a categoria');
  assert.equal(delayed.plan.schedulePolicyVersion,1);
  assert.equal(delayed.capacity.feasible,true);
  const unchangedSignature=structuredClone(t);
  unchangedSignature.scheduleWindow={days:D,categoryTimingGroups:[]};
  assert.equal(G.suggestProjected(unchangedSignature,D,w).plan.inputSignature,plan.inputSignature,
    'lista de relações vazia conserva byte a byte a assinatura da política já salva');
  G.assertPlan(unchangedSignature,plan,D,w);
  const aligned=scenario(['A','B'],[8,8],[8,8],[3,3],null);
  aligned.fmt2.eliminatoria.ativa=false;
  aligned.fmt2.rotationCategoryRules.forEach(rule=>rule.destination='ranking');
  aligned.courtCount=2;
  aligned.scheduleWindow={mode:'organizer',days:D,
    categoryWindows:[{category:'B',day:D[0].day,startTime:'10:00',endTime:'22:00'}],
    categoryTimingGroups:[{day:D[0].day,categories:['A','B'],align:'start'}]};
  const alignedStart=G.suggestProjected(aligned,D,w);
  assert(!alignedStart.error,alignedStart.error);
  assert.equal(G.timingViolations(alignedStart.tiles,aligned).length,0);
  assert.equal(Math.min(...alignedStart.tiles.filter(tile=>tile.category==='A').map(tile=>G.minutes(tile.startTime))),600,
    'a categoria que poderia começar às 08:00 espera a largada conjunta às 10:00');
  G.assertPlan(aligned,alignedStart.plan,D,w);
  const brokenAlignment=structuredClone(alignedStart.tiles);
  brokenAlignment.filter(tile=>tile.category==='B' && tile.startTime==='10:00')
    .forEach(tile=>{tile.startTime='10:05';});
  assert.equal(G.assessCapacity(brokenAlignment,alignedStart.plan,D,aligned).feasible,false,
    'agenda operacional não apresenta alinhamento quebrado como viável');
  assert.match(G.assessCapacity(brokenAlignment,alignedStart.plan,D,aligned).deficits[0].reason,/alinhamento/);
  const alignedOther=G.suggestProjected({...aligned,id:'outro-id',name:'Outro nome'},D,w);
  assert.deepEqual(alignedOther.plan,alignedStart.plan,'alinhamento depende da configuração, não da identidade');
  const orderedStart=structuredClone(aligned);
  orderedStart.scheduleWindow.categoryTimingGroups=[];
  orderedStart.scheduleWindow.categoryWindows=[];
  orderedStart.scheduleWindow.categoryTimingOrders=[{day:D[0].day,before:'A',after:'B',boundary:'start'}];
  const startOrderProposal=G.suggestProjected(orderedStart,D,w);
  assert(!startOrderProposal.error,startOrderProposal.error);
  assert.equal(G.orderViolations(startOrderProposal.tiles,orderedStart).length,0);
  const sequentialOrder=structuredClone(orderedStart);
  sequentialOrder.scheduleWindow.categoryTimingOrders[0].boundary='after_end';
  const sequentialProposal=G.suggestProjected(sequentialOrder,D,w);
  assert(!sequentialProposal.error,sequentialProposal.error);
  assert.equal(G.orderViolations(sequentialProposal.tiles,sequentialOrder).length,0);
  assert(Math.min(...sequentialProposal.tiles.filter(tile=>tile.category==='B' && tile.day===D[0].day).map(tile=>G.minutes(tile.startTime)))>=
    Math.max(...sequentialProposal.tiles.filter(tile=>tile.category==='A' && tile.day===D[0].day).map(tile=>G.minutes(tile.startTime)+tile.duration)));
  G.assertPlan(sequentialOrder,sequentialProposal.plan,D,w);
  const openingTournament=structuredClone(orderedStart);
  openingTournament.courtCount=3;
  openingTournament.scheduleWindow.categoryTimingOrders=[];
  openingTournament.scheduleWindow.categoryOpenings=[{category:'A',day:D[0].day,startTime:'10:00',courts:[1,2]}];
  const openingProposal=G.suggestProjected(openingTournament,D,w);
  assert(!openingProposal.error,openingProposal.error);
  assert.equal(openingProposal.capacity.feasible,true);
  assert(openingProposal.plan.blocks.every(block=>!Object.hasOwn(block,'openingAt') &&
    !Object.hasOwn(block,'openingCourt') && !Object.hasOwn(block,'notBeforeOpeningAt')),
  'restrições transitórias de abertura não entram no plano persistido');
  assert.deepEqual(openingProposal.tiles.filter(tile=>tile.category==='A' && tile.phaseIndex===0 && tile.wave===1)
    .sort((a,b)=>a.sequence-b.sequence).slice(0,2).map(tile=>[tile.startTime,tile.court]),
    [['10:00',1],['10:00',2]],'duas primeiras reservas começam juntas nas quadras escolhidas');
  assert(openingProposal.tiles.filter(tile=>tile.category==='A').every(tile=>tile.startTime>='10:00'));
  G.assertPlan(openingTournament,openingProposal.plan,D,w);
  const tooManyOpeningReservations=structuredClone(openingTournament);
  tooManyOpeningReservations.scheduleWindow.categoryOpenings[0].courts=[1,2,3];
  assert.match(G.suggestProjected(tooManyOpeningReservations,D,w).error,/reservas suficientes/,
    'a abertura não inventa reservas para ocupar quadras extras');
  assert.deepEqual(G.suggestProjected({...openingTournament,id:'outro-id',name:'Outra edição'},D,w).plan,
    openingProposal.plan,'abertura depende da configuração, não da identidade');
  const openingWithCourts=structuredClone(openingTournament);
  openingWithCourts.scheduleWindow.categoryCourts=[{category:'A',day:D[0].day,courts:[1,2]}];
  const openingCourtProposal=G.suggestProjected(openingWithCourts,D,w);
  assert(!openingCourtProposal.error,openingCourtProposal.error);
  assert(openingCourtProposal.tiles.filter(tile=>tile.category==='A').every(tile=>[1,2].includes(tile.court)));
  const twoOpenings=structuredClone(openingTournament);
  twoOpenings.scheduleWindow.categoryOpenings.push({category:'B',day:D[0].day,startTime:'11:00',courts:[3]});
  const twoOpeningSignature=G.suggestProjected(twoOpenings,D,w).plan.inputSignature;
  twoOpenings.scheduleWindow.categoryOpenings.reverse();
  assert.equal(G.suggestProjected(twoOpenings,D,w).plan.inputSignature,twoOpeningSignature,
    'permutar linhas de abertura não altera a assinatura');
  const noOpening=structuredClone(orderedStart);
  noOpening.scheduleWindow.categoryOpenings=[];
  assert.equal(G.suggestProjected(noOpening,D,w).plan.inputSignature,
    G.suggestProjected(orderedStart,D,w).plan.inputSignature,
    'lista vazia de aberturas preserva assinatura existente');
  const openingAligned=structuredClone(openingTournament);
  openingAligned.scheduleWindow.categoryTimingGroups=[{day:D[0].day,categories:['A','B'],align:'start'}];
  const openingAlignedProposal=G.suggestProjected(openingAligned,D,w);
  assert(!openingAlignedProposal.error,openingAlignedProposal.error);
  assert.equal(G.timingViolations(openingAlignedProposal.tiles,openingAligned).length,0);
  const openingOrdered=structuredClone(openingTournament);
  openingOrdered.scheduleWindow.categoryTimingOrders=[{day:D[0].day,before:'A',after:'B',boundary:'start'}];
  const openingOrderedProposal=G.suggestProjected(openingOrdered,D,w);
  assert(!openingOrderedProposal.error,openingOrderedProposal.error);
  assert.equal(G.orderViolations(openingOrderedProposal.tiles,openingOrdered).length,0);
  const shiftedOpening=structuredClone(openingProposal.plan);
  shiftedOpening.blocks.find(block=>block.category==='A' && block.sequence===1).startTime='10:05';
  assert.throws(()=>G.assertPlan(openingTournament,shiftedOpening,D,w),/abertura|partida|posição|quadra/);
  const shiftedOpeningTiles=structuredClone(openingProposal.tiles);
  shiftedOpeningTiles.find(tile=>tile.category==='A' && tile.sequence===1).startTime='10:05';
  assert(G.assessCapacity(shiftedOpeningTiles,openingProposal.plan,D,openingTournament).deficits.some(row=>row.reason.startsWith('abertura-')));
  const directOpening=scenario(['A'],[8],[4],[3],null,'single');
  directOpening.fmt2.classifAtiva=false;directOpening.fmt2.eliminatoria.ativa=true;
  directOpening.courtCount=2;
  directOpening.scheduleWindow={mode:'organizer',days:D,
    categoryOpenings:[{category:'A',day:D[0].day,startTime:'09:00',courts:[1,2]}]};
  const directOpeningProposal=G.suggestProjected(directOpening,D,w);
  assert(!directOpeningProposal.error,directOpeningProposal.error);
  assert(directOpeningProposal.tiles.every(tile=>tile.startTime>='09:00'),
    'a eliminatória direta não cria partidas antes da abertura');
  G.assertPlan(directOpening,directOpeningProposal.plan,D,w);
  const historicalOpening=scenario(['A','B'],[8,8],[8,8],[5,5]);
  historicalOpening.fmt2.eliminatoria.ativa=false;
  historicalOpening.fmt2.rotationCategoryRules.forEach(rule=>rule.destination='ranking');
  historicalOpening.courtCount=2;
  historicalOpening.id='tour_1795032904592_b767e74d477070775d1086045c6bfe12';
  historicalOpening.scheduleWindow={mode:'organizer',days:D,
    categoryOpenings:[{category:'A',day:D[0].day,startTime:'09:00',courts:[1]}]};
  const historicalOpeningProposal=G.suggestProjected(historicalOpening,D,w);
  assert(!historicalOpeningProposal.error,historicalOpeningProposal.error);
  assert.equal(historicalOpeningProposal.plan.schedulePolicyVersion,1,
    'uma abertura explícita desliga o ramo histórico para todas as categorias');
  const courtsByCategory=structuredClone(orderedStart);
  courtsByCategory.courtCount=2;
  courtsByCategory.scheduleWindow.categoryCourts=[
    {category:'A',day:D[0].day,courts:[1]}, {category:'B',day:D[0].day,courts:[2]}];
  const courtProposal=G.suggestProjected(courtsByCategory,D,w);
  assert(!courtProposal.error,courtProposal.error);
  assert.equal(courtProposal.capacity.feasible,true);
  assert(courtProposal.tiles.every(tile=>tile.court===(tile.category==='A'?1:2)));
  G.assertPlan(courtsByCategory,courtProposal.plan,D,w);
  const sharedCourt=structuredClone(courtsByCategory);
  sharedCourt.scheduleWindow.categoryCourts[1].courts=[1];
  const sharedProposal=G.suggestProjected(sharedCourt,D,w);
  assert(!sharedProposal.error,sharedProposal.error);
  assert(sharedProposal.tiles.every(tile=>tile.court===1));
  G.assertPlan(sharedCourt,sharedProposal.plan,D,w);
  assert.deepEqual(G.suggestProjected({...courtsByCategory,id:'outro',name:'Outro torneio'},D,w).plan,
    courtProposal.plan,'a quadra permitida depende da configuração, não do ID');
  const courtsReversed=structuredClone(courtsByCategory);
  courtsReversed.scheduleWindow.categoryCourts.reverse();
  assert.equal(G.suggestProjected(courtsReversed,D,w).plan.inputSignature,courtProposal.plan.inputSignature,
    'a ordem das linhas não altera a assinatura');
  const accentedCourts=scenario(['Águia','Zebra'],[8,8],[8,8],[3,3]);
  accentedCourts.fmt2.eliminatoria.ativa=false;
  accentedCourts.fmt2.rotationCategoryRules.forEach(rule=>rule.destination='ranking');
  accentedCourts.courtCount=2;
  accentedCourts.scheduleWindow={mode:'organizer',days:D,categoryCourts:[
    {category:'Águia',day:D[0].day,courts:[1]}, {category:'Zebra',day:D[0].day,courts:[2]}]};
  const accentSignature=G.suggestProjected(accentedCourts,D,w).plan.inputSignature;
  accentedCourts.scheduleWindow.categoryCourts.reverse();
  assert.equal(G.suggestProjected(accentedCourts,D,w).plan.inputSignature,accentSignature,
    'assinatura é estável com categoria acentuada e linhas permutadas');
  const forbiddenCourt=structuredClone(courtProposal.plan);
  forbiddenCourt.blocks.find(block=>block.category==='A').courts=[2];
  assert.throws(()=>G.assertPlan(courtsByCategory,forbiddenCourt,D,w),/quadra/);
  const wrongCourtTiles=structuredClone(courtProposal.tiles);
  wrongCourtTiles.find(tile=>tile.category==='A').court=2;
  assert(G.assessCapacity(wrongCourtTiles,courtProposal.plan,D,courtsByCategory).deficits.some(row=>row.reason==='quadra-nao-permitida'));
  const assignedCourts=G.applyAssignments(courtProposal.tiles,courtProposal.plan,D,
    G.suggestedAssignments(courtProposal.tiles,2,courtsByCategory));
  assert(!assignedCourts.error,assignedCourts.error);
  assert(assignedCourts.tiles.every(tile=>tile.court===(tile.category==='A'?1:2)),
    'distribuir grupos preserva as quadras permitidas');
  const alignedCourts=structuredClone(courtsByCategory);
  delete alignedCourts.scheduleWindow.categoryTimingOrders;
  alignedCourts.scheduleWindow.categoryTimingGroups=[{day:D[0].day,categories:['A','B'],align:'start'}];
  const alignedCourtProposal=G.suggestProjected(alignedCourts,D,w);
  assert(!alignedCourtProposal.error,alignedCourtProposal.error);
  assert.equal(G.timingViolations(alignedCourtProposal.tiles,alignedCourts).length,0);
  assert(alignedCourtProposal.tiles.every(tile=>tile.court===(tile.category==='A'?1:2)),
    'alinhamento também preserva as quadras permitidas');
  const historicalWithChoice=scenario(['A','B'],[8,8],[8,8],[5,5]);
  historicalWithChoice.fmt2.eliminatoria.ativa=false;
  historicalWithChoice.fmt2.rotationCategoryRules.forEach(rule=>rule.destination='ranking');
  historicalWithChoice.courtCount=2;
  historicalWithChoice.scheduleWindow={mode:'organizer',days:D,
    categoryCourts:[{category:'A',day:D[0].day,courts:[1]}]};
  historicalWithChoice.id='tour_1795032904592_b767e74d477070775d1086045c6bfe12';
  const historicalChoiceProposal=G.suggestProjected(historicalWithChoice,D,w);
  assert(!historicalChoiceProposal.error,historicalChoiceProposal.error);
  assert.equal(historicalChoiceProposal.plan.schedulePolicyVersion,1,
    'escolha explícita usa a política genérica mesmo no ID histórico');
  assert(historicalChoiceProposal.tiles.filter(tile=>tile.category==='A').every(tile=>tile.court===1));
  const brokenOrder=structuredClone(startOrderProposal.tiles);
  brokenOrder.filter(tile=>tile.category==='A').forEach(tile=>{tile.startTime='20:00';});
  assert.equal(G.assessCapacity(brokenOrder,startOrderProposal.plan,D,orderedStart).feasible,false,
    'agenda operacional não apresenta ordem quebrada como viável');
  assert.match(G.assessCapacity(brokenOrder,startOrderProposal.plan,D,orderedStart).deficits[0].reason,/ordem/);
  G.assertPlan(orderedStart,startOrderProposal.plan,D,w);
  assert.deepEqual(G.suggestProjected({...orderedStart,id:'outro-id',name:'Outra edição'},D,w).plan,
    startOrderProposal.plan,'a ordem declarada independe da identidade do torneio');
  const orderedEnd=structuredClone(orderedStart);
  orderedEnd.scheduleWindow.categoryTimingOrders[0].boundary='end';
  const endOrderProposal=G.suggestProjected(orderedEnd,D,w);
  assert(!endOrderProposal.error,endOrderProposal.error);
  assert.equal(G.orderViolations(endOrderProposal.tiles,orderedEnd).length,0);
  assert.notEqual(endOrderProposal.plan.inputSignature,startOrderProposal.plan.inputSignature);
  const orderedEmpty=structuredClone(orderedStart);
  orderedEmpty.scheduleWindow.categoryTimingOrders=[];
  assert.notEqual(G.suggestProjected(orderedEmpty,D,w).plan.inputSignature,startOrderProposal.plan.inputSignature);
  const mixedRelations=structuredClone(orderedStart);
  mixedRelations.scheduleWindow.categoryTimingGroups=[{day:D[0].day,categories:['A','B'],align:'end'}];
  const mixedProposal=G.suggestProjected(mixedRelations,D,w);
  assert(!mixedProposal.error,mixedProposal.error);
  assert.equal(G.timingViolations(mixedProposal.tiles,mixedRelations).length,0);
  assert.equal(G.orderViolations(mixedProposal.tiles,mixedRelations).length,0);
  const alignedEnd=structuredClone(aligned);
  alignedEnd.scheduleWindow.categoryTimingGroups[0].align='end';
  const endProposal=G.suggestProjected(alignedEnd,D,w);
  assert(!endProposal.error,endProposal.error);
  assert.equal(G.timingViolations(endProposal.tiles,alignedEnd).length,0);
  const unequalDuration=[{category:'A',day:D[0].day,startTime:'09:00',duration:30},
    {category:'B',day:D[0].day,startTime:'09:10',duration:20}];
  assert.equal(G.timingViolations(unequalDuration,alignedEnd).length,0,
    'término conjunto compara o fim real, inclusive com durações diferentes');
  unequalDuration[1].duration=25;
  assert.equal(G.timingViolations(unequalDuration,alignedEnd).length,1);
  const delayedBoth=structuredClone(aligned);
  delayedBoth.scheduleWindow.categoryTimingGroups[0].align='both';
  const withoutRelation=structuredClone(delayedBoth);
  withoutRelation.scheduleWindow.categoryTimingGroups=[];
  const baselineForWitness=G.suggestProjected(withoutRelation,D,w);
  assert(!baselineForWitness.error,baselineForWitness.error);
  const witness=structuredClone(baselineForWitness.tiles);
  for(const category of ['A','B']) {
    let at=600;
    witness.filter(tile=>tile.category===category).sort((a,b)=>a.wave-b.wave || a.sequence-b.sequence)
      .forEach(tile=>{tile.day=D[0].day;tile.court=category==='A'?1:2;
        tile.startTime=G.clock(at);at+=tile.duration;});
  }
  assert.equal(G.validate(witness,baselineForWitness.plan,D),null,
    'testemunho independente usa uma quadra por categoria sem conflito');
  assert.equal(G.timingViolations(witness,delayedBoth).length,0,
    'a grade testemunha começa e termina junta apesar da abertura tardia de B');
  const foundBoth=G.suggestProjected(delayedBoth,D,w);
  assert(!foundBoth.error,foundBoth.error);
  assert.equal(foundBoth.capacity.feasible,true,'a busca encontra a grade viável de duas quadras');
  G.assertPlan(delayedBoth,foundBoth.plan,D,w);
  assert(foundBoth.tiles.every(tile=>!Object.hasOwn(tile,'allowedCourts') && !Object.hasOwn(tile,'timingLimits')),
    'restrição transitória não fica no editor');
  assert(foundBoth.plan.blocks.every(block=>!Object.hasOwn(block,'allowedCourts') && !Object.hasOwn(block,'timingLimits')),
    'restrição transitória não é persistida');
  assert.deepEqual(G.suggestProjected({...delayedBoth,id:'outro-id',name:'Outra edição'},D,w).plan,
    foundBoth.plan,'estratégia de quadras dedicadas independe do ID e nome');
  const alignedBoth=structuredClone(aligned);
  alignedBoth.scheduleWindow.categoryWindows=[];
  alignedBoth.scheduleWindow.categoryTimingGroups[0].align='both';
  alignedBoth.courtCount=4;
  const bothProposal=G.suggestProjected(alignedBoth,D,w);
  assert(!bothProposal.error,bothProposal.error);
  assert.equal(G.timingViolations(bothProposal.tiles,alignedBoth).length,0);
  const separateGroups=structuredClone(alignedBoth);
  separateGroups.scheduleWindow.categoryTimingGroups=[
    {day:D[0].day,categories:['A','B'],align:'start'},
    {day:D[0].day,categories:['A','B'],align:'end'}];
  const orderedGroups=G.suggestProjected(separateGroups,D,w);
  separateGroups.scheduleWindow.categoryTimingGroups.reverse();
  assert.deepEqual(G.suggestProjected(separateGroups,D,w).plan,orderedGroups.plan,
    'a ordem de inserção das relações não altera proposta nem assinatura');
  const impossibleAlignment=structuredClone(alignedBoth);
  impossibleAlignment.courtCount=1;
  assert.match(G.suggestProjected(impossibleAlignment,D,w).error,/Busca inconclusiva/,
    'uma quadra não inicia duas categorias no mesmo minuto');
  const multiDayAlignment=structuredClone(alignedBoth);
  const secondDay={...D[0],day:'2026-12-02'};
  multiDayAlignment.scheduleWindow.days=[D[0],secondDay];
  multiDayAlignment.scheduleWindow.categoryWindows=['A','B'].map(category=>({category,day:secondDay.day,
    startTime:'09:00',endTime:'22:00'}));
  multiDayAlignment.scheduleWindow.categoryTimingGroups[0].day=secondDay.day;
  const secondDayProposal=G.suggestProjected(multiDayAlignment,[D[0],secondDay],w);
  assert(!secondDayProposal.error,secondDayProposal.error);
  assert.equal(G.timingViolations(secondDayProposal.tiles,multiDayAlignment).length,0);
  const publishedAlignment=scenario(['A','B'],[16,16],[8,8],[3,3],[2,2]);
  publishedAlignment.courtCount=4;
  publishedAlignment.scheduleWindow={mode:'organizer',days:D,
    categoryTimingGroups:[{day:D[0].day,categories:['A','B'],align:'end'}]};
  const publishedProposal=G.suggestProjected(publishedAlignment,D,w);
  assert(!publishedProposal.error,publishedProposal.error);
  publishedAlignment.currentPhaseIndex=0;
  publishedAlignment.scheduleWindow.interleavedPlan=publishedProposal.plan;
  const changedFutureAlignment=structuredClone(publishedAlignment);
  changedFutureAlignment.fmt2.qualificationCategoryRules[1].perGroup=1;
  assert.throws(()=>G.rebuildFuture(publishedAlignment,changedFutureAlignment,w),/alinhamento/,
    'fase futura não altera o término conjunto que depende de reservas publicadas');
  assert.equal(G.timingViolations(G.expand(publishedProposal.plan,publishedAlignment),publishedAlignment).length,0,
    'reconstrução rejeitada não altera a grade publicada');
  const publishedOrder=scenario(['A','B'],[16,16],[8,8],[3,3],[2,2]);
  publishedOrder.courtCount=4;
  publishedOrder.scheduleWindow={mode:'organizer',days:D,
    categoryTimingOrders:[{day:D[0].day,before:'A',after:'B',boundary:'start'}]};
  const publishedOrderProposal=G.suggestProjected(publishedOrder,D,w);
  assert(!publishedOrderProposal.error,publishedOrderProposal.error);
  publishedOrder.currentPhaseIndex=0;
  publishedOrder.scheduleWindow.interleavedPlan=publishedOrderProposal.plan;
  const rebuiltOrder=G.rebuildFuture(publishedOrder,structuredClone(publishedOrder),w);
  assert.deepEqual(rebuiltOrder.blocks.filter(block=>block.phaseIndex===0),
    publishedOrderProposal.plan.blocks.filter(block=>block.phaseIndex===0),
    'reconstrução conserva exatamente os jogos publicados sob ordem relativa');
  assert.equal(G.orderViolations(G.expand(rebuiltOrder,publishedOrder),publishedOrder).length,0,
    'a fase futura reconstruída mantém a ordem relativa configurada');
  const publishedCourt=scenario(['A','B'],[16,16],[8,8],[3,3],[2,2]);
  publishedCourt.courtCount=4;
  publishedCourt.scheduleWindow={mode:'organizer',days:D,
    categoryCourts:[{category:'A',day:D[0].day,courts:[1]},{category:'B',day:D[0].day,courts:[2]}]};
  const publishedCourtProposal=G.suggestProjected(publishedCourt,D,w);
  assert(!publishedCourtProposal.error,publishedCourtProposal.error);
  publishedCourt.currentPhaseIndex=0;
  publishedCourt.scheduleWindow.interleavedPlan=publishedCourtProposal.plan;
  const rebuiltCourt=G.rebuildFuture(publishedCourt,structuredClone(publishedCourt),w);
  assert.deepEqual(rebuiltCourt.blocks.filter(block=>block.phaseIndex===0),
    publishedCourtProposal.plan.blocks.filter(block=>block.phaseIndex===0),
    'recomposição mantém reservas publicadas com quadras restritas');
  assert(G.expand(rebuiltCourt,publishedCourt).every(tile=>tile.court===(tile.category==='A'?1:2)),
    'recomposição aplica a restrição também na fase futura');
  const conflictingCourt=structuredClone(publishedCourt);
  conflictingCourt.scheduleWindow.categoryCourts[0].courts=[3];
  assert.throws(()=>G.rebuildFuture(publishedCourt,conflictingCourt,w),/quadras configuradas/,
    'recomposição não desloca reservas publicadas para satisfazer nova restrição');
  const publishedOpening=scenario(['A','B'],[16,16],[8,8],[3,3],[2,2]);
  publishedOpening.courtCount=4;
  publishedOpening.scheduleWindow={mode:'organizer',days:D,
    categoryOpenings:[{category:'A',day:D[0].day,startTime:'10:00',courts:[1,2]}]};
  const publishedOpeningProposal=G.suggestProjected(publishedOpening,D,w);
  assert(!publishedOpeningProposal.error,publishedOpeningProposal.error);
  publishedOpening.currentPhaseIndex=0;
  publishedOpening.scheduleWindow.interleavedPlan=publishedOpeningProposal.plan;
  const rebuiltOpening=G.rebuildFuture(publishedOpening,structuredClone(publishedOpening),w);
  assert.deepEqual(rebuiltOpening.blocks.filter(block=>block.phaseIndex===0),
    publishedOpeningProposal.plan.blocks.filter(block=>block.phaseIndex===0),
    'recomposição não altera reservas de abertura já publicadas');
  G.assertPlan(publishedOpening,rebuiltOpening,D,w);
  const publishedRestricted=structuredClone(t);
  publishedRestricted.scheduleWindow=structuredClone(restricted.scheduleWindow);
  publishedRestricted.currentPhaseIndex=0;
  const publishedRestrictedPlan=G.suggestProjected(publishedRestricted,days,w);
  assert(!publishedRestrictedPlan.error,publishedRestrictedPlan.error);
  publishedRestricted.scheduleWindow.interleavedPlan=publishedRestrictedPlan.plan;
  const futureRestricted=structuredClone(publishedRestricted);
  futureRestricted.fmt2.eliminatoria.thirdPlaceEnabled=false;
  futureRestricted.fmt2.eliminatoria.terceiro=false;
  const rebuiltRestricted=G.rebuildFuture(publishedRestricted,futureRestricted,w);
  assert(rebuiltRestricted.blocks.some(block=>block.phaseIndex>0),
    'cenário contém uma fase futura reconstruída');
  assert.deepEqual(rebuiltRestricted.blocks.filter(block=>block.phaseIndex===0),
    publishedRestrictedPlan.plan.blocks.filter(block=>block.phaseIndex===0),
    'fase publicada conserva reservas quando uma fase futura é reconstruída');
  assert(G.expand(rebuiltRestricted,futureRestricted).filter(tile=>tile.category===names[0]).every(tile=>
    tile.day===days[1].day && tile.startTime>='10:00' && G.minutes(tile.startTime)+tile.duration<=1200),
    'fase futura reconstruída respeita a faixa da categoria');
  const sameA={...restricted,id:'torneio-sintetico-a',name:'Primeiro'},sameB={...restricted,id:'torneio-sintetico-b',name:'Segundo'};
  const equalA=G.suggestProjected(sameA,days,w),equalB=G.suggestProjected(sameB,days,w);
  assert.deepEqual(equalA.plan,equalB.plan,'nome e ID não selecionam outra política de agenda');
  const tooShort=structuredClone(restricted);
  tooShort.scheduleWindow.categoryWindows[0].endTime='10:30';
  const shortProposal=G.suggestProjected(tooShort,days,w);
  assert.equal(shortProposal.capacity.feasible,false);
  assert(shortProposal.capacity.deficits.some(row=>row.category===names[0] && row.minutes>0));
  assert(shortProposal.capacity.alternatives.some(row=>row.category===names[0] && row.minutes>0));
  const midnight=G.assessCapacity([{category:'A',day:D[0].day,startTime:'23:50',duration:30}],
    {courts:0},[{day:D[0].day,startTime:'00:00',endTime:'23:59'}],{});
  assert.equal(midnight.feasible,false);
  assert.equal(midnight.deficits[0].neededEnd,'2026-12-02 00:20',
    'sugestão de ampliação preserva a data quando o jogo cruza a meia-noite');
  const conflicting=structuredClone(restricted);
  conflicting.categorySchedule={slots:[{category:names[0],day:days[0].day,order:1}]};
  assert.match(G.suggestProjected(conflicting,days,w).error,/dia sem faixa compatível/,
    'dia escolhido para categoria não pode ultrapassar nem ignorar sua faixa');
  const distributed=scenario(['Única'],[8],[8],[3],null);
  distributed.fmt2.eliminatoria.ativa=false;
  distributed.fmt2.rotationCategoryRules[0].destination='ranking';
  distributed.courtCount=2;
  const longDay=[{...D[0],endTime:'20:00'}];
  distributed.scheduleWindow={mode:'organizer',days:longDay,categoryDistribution:[{category:'Única',mode:'spread'}]};
  const spreadProposal=G.suggestProjected(distributed,longDay,w);
  assert.equal(spreadProposal.capacity.feasible,true);
  distributed.scheduleWindow.categoryDistribution=[];
  const compactProposal=G.suggestProjected(distributed,longDay,w);
  assert(G.minutes(spreadProposal.tiles.at(-1).startTime)>G.minutes(compactProposal.tiles.at(-1).startTime)+300,
    'espalhar uma única categoria distribui os jogos pelo dia, mesmo sem outra categoria');
  const courtConstrained=scenario(['A'],[16],[8],[3],null);
  courtConstrained.fmt2.eliminatoria.ativa=false;
  courtConstrained.fmt2.rotationCategoryRules[0].destination='ranking';
  courtConstrained.courtCount=1;
  const shortCourtDay=[{day:D[0].day,startTime:'08:00',endTime:'09:30'}];
  courtConstrained.scheduleWindow={mode:'organizer',days:shortCourtDay,
    categoryDistribution:[{category:'A',mode:'compact'}]};
  const courtLimited=G.suggestProjected(courtConstrained,shortCourtDay,w);
  assert.equal(courtLimited.capacity.feasible,false);
  assert(courtLimited.capacity.alternatives.some(row=>row.type==='add_courts' && row.courts===3),
    'o número de quadras sugerido é verificado por nova simulação limitada');
  assert.equal(G.v2Duration({kind:'groups',phaseIndex:0,round:2,games:1},{gameDuration:20,setupScope:'first_round',warmupTime:5,
    phases:[{scoring:{setsToWin:2}}]}),50);
  const de=scenario(['A'],[16],[8],[3],null,'single');
  de.fmt2.classifAtiva=false;Object.assign(de.fmt2.eliminatoria,{ativa:true,dupla:true,grandFinal:true,grandFinalReset:true});
  const dePlan=propose(de);assert(dePlan.blocks.some(b=>b.optional));
  const legacy=require('./fixtures/phase-grid-category-window-2761.json');
  const beforeLegacy=JSON.stringify(legacy);
  G.assertPlan(legacy.t,legacy.plan,legacy.days,w);
  const legacyWithEmptyOrder=structuredClone(legacy.t);
  legacyWithEmptyOrder.scheduleWindow.categoryTimingOrders=[];
  legacyWithEmptyOrder.scheduleWindow.categoryCourts=[];
  legacyWithEmptyOrder.scheduleWindow.categoryOpenings=[];
  G.assertPlan(legacyWithEmptyOrder,legacy.plan,legacy.days,w);
  assert.equal(G.suggestProjected(legacyWithEmptyOrder,legacy.days,w).plan.inputSignature,
    G.suggestProjected(legacy.t,legacy.days,w).plan.inputSignature,
    'lista de ordem vazia preserva a assinatura atual da grade antiga');
  assert(G.expand(legacy.plan,legacy.t).every(t=>t.day==='2026-12-02' && t.startTime>='10:00'));
  assert.equal(JSON.stringify(legacy),beforeLegacy,'abrir/validar não migra nem apaga horários salvos');
  const regenerated=G.suggestProjected(legacy.t,legacy.days,w);
  G.assertPlan(legacy.t,regenerated.plan,legacy.days,w);
  assert(regenerated.tiles.every(t=>t.day===legacy.days[1].day && t.startTime>='10:00'));
  const full=scenario(names,[16,32],[8,8],[7,7],[4,2]);
  full.gameDuration=30;full.callTime=5;full.warmupTime=5;
  const short=[{day:D[0].day,startTime:'08:00',endTime:'12:00'}];
  const extra=G.suggestProjected(full,short,w);
  assert(!extra.error,extra.error);assert.equal(extra.plan.totalGames,92);
  assert.equal(extra.tiles.reduce((n,t)=>n+t.games,0),92);
  G.assertPlan(full,extra.plan,short,w);
  assert.equal(G.overlapIds(extra.tiles,extra.plan).size,0);
  assert(extra.tiles.some(t=>G.outsideWindow(t,short[0])));
  assert.deepEqual(extra.plan.days,short,'a janela proposta não é aumentada silenciosamente');
  const rules=G.suggestedAssignments(extra.tiles,6,full);
  const assignedExtra=G.applyAssignments(extra.tiles,extra.plan,short,rules);
  assert(!assignedExtra.error,assignedExtra.error);G.assertPlan(full,assignedExtra.plan,short,w);
  for(const mode of ['compact','spread']) {
    const arranged=G.preset(assignedExtra.tiles,assignedExtra.plan,short,mode);
    assert(!arranged.error,arranged.error);G.assertPlan(full,G.toPlan(assignedExtra.plan,arranged.tiles),short,w);
  }
  const tiny=[{day:D[0].day,startTime:'23:50',endTime:'23:51'}];
  const overnight=G.suggestProjected(full,tiny,w);assert(!overnight.error,overnight.error);
  G.assertPlan(full,overnight.plan,tiny,w);
  assert.equal(overnight.tiles[0].startTime,'23:50');
  assert(overnight.tiles.some(t=>t.day==='2026-12-02'));
  assert(overnight.tiles.every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t.startTime)));
  assert(G.displayDays(overnight.plan,overnight.tiles,tiny).some(d=>d.overflow && d.day==='2026-12-02'));
  assert.equal(G.overlapIds(overnight.tiles,overnight.plan).size,0);
  assert.deepEqual(G.toPlan(overnight.plan,G.expand(overnight.plan,full)),overnight.plan);
  const invalid=structuredClone(overnight.plan);invalid.blocks[0].day='2027-12-01';
  assert.throws(()=>G.assertPlan(full,invalid,tiny,w),/horário/);
  const swapped=structuredClone(plan);swapped.blocks[1].courts=swapped.blocks[0].courts;
  assert.throws(()=>G.assertPlan(t,swapped,D,w),/quadra/);
  // The configured group cross uses the real phase engine, independently of inter-group scores.
  const cross=scenario(['Categoria B','Categoria C'],[16,32],[8,8],[7,7],[4,2]);
  cross.fmt2.eliminatoria.semeadura='grupos';
  const crossPlan=G.suggestProjected(cross,D,w);assert(!crossPlan.error,crossPlan.error);
  G.assertPlan(cross,crossPlan.plan,D,w);assert.equal(crossPlan.plan.totalGames,92);
  assert.deepEqual(crossPlan.plan.groupAssignments.map(r=>[r.label,r.entry,r.courts]),[
    ['B1',1,[1,2]],['B2',2,[1,2]],['C1',1,[3,4]],['C2',1,[5,6]],['C3',2,[3,4]],['C4',2,[5,6]]]);
  for(const row of crossPlan.plan.groupAssignments) {
    const group=crossPlan.tiles.filter(tile=>tile.assignment?.label===row.label);
    assert.equal(group.length,14);assert.equal(new Set(group.map(t=>t.round)).size,7);
    assert(group.every(t=>row.courts.includes(t.court)));
  }
  const earlyCross=crossPlan.tiles.filter(t=>t.assignment?.entry===1),lateCross=crossPlan.tiles.filter(t=>t.assignment?.entry===2);
  assert(Math.max(...earlyCross.map(t=>G.minutes(t.startTime)+t.duration))<=Math.min(...lateCross.map(t=>G.minutes(t.startTime))));
  const crossSemis=crossPlan.tiles.filter(t=>t.kind==='elimination' && t.round===1);
  assert.deepEqual(crossSemis.map(t=>G.matchupLabel(t,crossPlan.tiles)),[
    'Vencedor do grupo B1 × 3º/4º do grupo B2','3º/4º do grupo B1 × Vencedor do grupo B2',
    'Vencedor do grupo C1 × Vencedor do grupo C4','Vencedor do grupo C2 × Vencedor do grupo C3']);
  assert.deepEqual(G.matchupSides(crossSemis[0],crossPlan.tiles),
    ['Vencedor do grupo B1','3º/4º do grupo B2']);
  assert.equal(new Set(crossSemis.map(t=>t.startTime)).size,1,'four semis use the first free courts');
  assert.deepEqual(crossSemis.map(t=>t.court),[1,2,3,4]);
  const decisions=crossPlan.tiles.filter(t=>t.kind==='elimination' && t.round===2);
  assert(decisions.every(t=>G.matchupLabel(t,crossPlan.tiles).includes('da Semifinal')));
  assert.equal(new Set(decisions.map(t=>t.startTime)).size,1);
  const serialized=JSON.stringify(crossPlan.plan);
  assert(!serialized.includes('display') && !serialized.includes('qualificationOrigin'));
  const reopened=G.describeProjectedTiles(cross,G.expand(crossPlan.plan,cross),w);
  assert.deepEqual(G.toPlan(crossPlan.plan,reopened),crossPlan.plan);
  assert.equal(reopened.filter(t=>t.kind==='elimination' && t.round===1).map(t=>G.matchupLabel(t,reopened)).join('|'),crossSemis.map(t=>G.matchupLabel(t,crossPlan.tiles)).join('|'));
  const unordered=G.suggestProjected({...cross,scheduleWindow:{interleavedPlan:{groupAssignments:[]}}},D,w);
  assert(!unordered.error,unordered.error);assert.deepEqual(unordered.plan.groupAssignments,[]);
  const compiledCross=F.compileToPhases(cross.fmt2,{sport:cross.sport,categories:cross.combinedCategories});
  const sourceGroups=cross.combinedCategories.flatMap((category,ci)=>Array.from({length:ci?4:2},(_,gi)=>({category,groupIdx:gi,name:'Grupo '+(gi+1),rows:Array.from({length:8},(_,ri)=>({uid:category+gi+ri,name:category+' G'+(gi+1)+' #'+(ri+1),wins:100*(gi+1)-ri,points:100*(gi+1)-ri,played:7,gamesWon:200-ri,gamesLost:ri}))})));
  const builtCross=w._phasesEngine.buildCategorizedPhaseBrackets(cross,sourceGroups,compiledCross.phases[1],g=>g.rows,'cross',{rnd:()=>.37});
  const pairs=builtCross.matches.filter(m=>m.round===1).map(m=>[m.team1Obj.participants.map(p=>p.name).join('/'),m.team2Obj.participants.map(p=>p.name).join('/')]);
  assert.deepEqual(pairs,[
    ['Categoria B G1 #1/Categoria B G1 #2','Categoria B G2 #3/Categoria B G2 #4'],
    ['Categoria B G1 #3/Categoria B G1 #4','Categoria B G2 #1/Categoria B G2 #2'],
    ['Categoria C G1 #1/Categoria C G1 #2','Categoria C G4 #1/Categoria C G4 #2'],
    ['Categoria C G2 #1/Categoria C G2 #2','Categoria C G3 #1/Categoria C G3 #2']]);
  assert(!JSON.stringify(builtCross).includes('qualificationOrigin'));
  for(const quota of [1,3,9]) {
    const invalidCross=structuredClone(cross);invalidCross.fmt2.qualificationCategoryRules[0].perGroup=quota;
    assert(F.groupCrossError(invalidCross.fmt2) || F.qualificationError(invalidCross.fmt2,invalidCross.combinedCategories,c=>invalidCross.maxParticipantsByCategory[c],invalidCross.sport));
  }
  console.log('✓ Grade baseada nas partidas reais, ordem, duas quadras, cortes distintos, partidas consecutivas, grade obsoleta e 119 partidas.');
}

// Rótulos são derivados: não modificam contrato, assinatura nem precedência de duração explícita.
if(require.main===module) {
 const t=scenario(['Categoria B','Categoria C'],[16,32],[8,8],[7,7],[4,2]);t.gameDuration=25;
 const result=G.suggestProjected(t,D,w);assert(!result.error,result.error);
 const before=JSON.stringify(result.plan),signature=result.plan.inputSignature;
 result.tiles.forEach(tile=>G.matchupLabel(tile,result.tiles,result.plan));
 G.assertPlan(t,result.plan,D,w);assert.equal(JSON.stringify(result.plan),before);assert.equal(result.plan.inputSignature,signature);
 assert.equal(G.v2Duration({kind:'elimination',phaseIndex:0,round:1,games:1},{gameDuration:25,phases:[{gameDuration:40}]}),40);
}
