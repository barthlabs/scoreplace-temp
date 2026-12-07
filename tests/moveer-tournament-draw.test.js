'use strict';
const assert=require('node:assert/strict');
const draw=require('../functions-autodraw/draw-core.js');
const format=draw._window.FORMAT2;
const engine=draw._window._phasesEngine;
const categories=[
 ['Feminina C',16,5,'elimination'],['Feminina B',16,5,'elimination'],
 ['Masculina C',8,7,'ranking'],['Professores',8,7,'ranking'],
 ['Feminina A',16,5,'elimination'],['Masculina B',8,7,'ranking'],
 ['Masculina A',8,7,'ranking']
];
const cfg=format.defaultConfig('beach_tennis');
cfg.parceria='rotation_groups_8';
cfg.rotationTable='fixed_eight_ah';
cfg.groupFormation={mode:'size',value:8};
cfg.classifScope='per_group';
cfg.classificados=2;
Object.assign(cfg.eliminatoria,{ativa:true,origem:'formar',formacao:'performance',linhas:1,dupla:false});
cfg.rotationCategoryRules=categories.map(([category,,rounds,destination])=>({category,rounds,destination}));
cfg.titleRankingAwards=[{rank:1,titleName:'Rei da Categoria'},
  {rank:2,titleName:'Príncipe da Categoria'}];
const entrants=categories.flatMap(([category,size])=>Array.from({length:size},(_,index)=>({
 uid:category+'-'+index,displayName:category+' atleta '+(index+1),category,categories:[category],ligaActive:true
})));
const tournament={id:'tour_1795032904592_b767e74d477070775d1086045c6bfe12',
 sport:'beach_tennis',fmt2:cfg,combinedCategories:categories.map(row=>row[0]),
 participants:entrants,rulesContractVersion:2,storageCanonico:true,status:'open',matches:[],rounds:[],
 rankingPrimary:'wins',tiebreakers:['saldo_games']};
assert.equal(draw.compileFromFmt2(tournament).ok,true);
const result=draw.drawInitial(tournament,{idStamp:1796547600000});
assert.equal(result.ok,true,result.reason);
assert.equal(result.matchCount,116,'fase classificatória: 60 jogos femininos e 56 masculinos');
const another=structuredClone(tournament);
another.id='synthetic-other-id'; another.name='Outro torneio';
another.matches=[]; another.rounds=[];
assert.equal(draw.compileFromFmt2(another).ok,true);
const anotherResult=draw.drawInitial(another,{idStamp:1796547600000});
assert.equal(anotherResult.ok,true,anotherResult.reason);
const semantic=event=>engine.prevPhaseGroups(event).flatMap(group=>{
 const letters=Object.fromEntries(group.matches[0].groupLetterAssignments.map(item=>[item.name,item.letter]));
 return group.matches.map(match=>[group.category,group.name,match.round,
   match.team1.map(name=>letters[name]).join(''),match.team2.map(name=>letters[name]).join('')]);
}).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
assert.deepEqual(semantic(another),semantic(tournament),'mesma configuração produz a mesma tabela A–H em IDs e nomes diferentes');
const flexible=structuredClone(tournament);
flexible.matches=[];flexible.rounds=[];flexible.groups=[];
delete flexible.phases;delete flexible.fmt2.rotationTable;
assert.equal(draw.compileFromFmt2(flexible).ok,true);
assert.equal(draw.drawInitial(flexible,{idStamp:1796547600000}).ok,true);
const flexibleOther=structuredClone(flexible);
flexibleOther.id='synthetic-flexible-id';flexibleOther.name='Outro evento';
flexibleOther.matches=[];flexibleOther.rounds=[];flexibleOther.groups=[];
assert.equal(draw.compileFromFmt2(flexibleOther).ok,true);
assert.equal(draw.drawInitial(flexibleOther,{idStamp:1796547600000}).ok,true);
assert.deepEqual(semantic(flexibleOther),semantic(flexible),
  'sem tabela fixa, o mesmo rodízio flexível vale em ambos os IDs');
assert.notDeepEqual(semantic(flexible),semantic(tournament),
  'a tabela A–H depende da escolha explícita no formato');
assert.equal(draw.drawInitial(tournament,{idStamp:1796547600000}).reason,'already-drawn',
  'partidas da fase inicial já publicada não são sorteadas novamente');
const groups=engine.prevPhaseGroups(tournament);
assert.equal(groups.length,10);
for(const [category,size,rounds] of categories){
 const own=groups.filter(group=>group.category===category);
 assert.equal(own.length,size/8,category+' tem grupos completos de oito');
 assert.deepEqual(own.map(group=>group.name.split(' · ').at(-1)).sort(),
  Array.from({length:size/8},(_,index)=>'Grupo '+(index+1)),category+' usa Grupo 1/2 do PDF');
 own.forEach(group=>{
  assert.equal(group.matches.length,rounds*2);
  const letters=Object.fromEntries(group.matches[0].groupLetterAssignments.map(item=>[item.name,item.letter]));
  const first=group.matches.filter(match=>match.round===1).map(match=>
   match.team1.map(name=>letters[name]).join('')+'/'+match.team2.map(name=>letters[name]).join(''));
  assert.deepEqual(first,['AH/BD','CG/EF'],category+' inicia pelo Anexo I');
 });
}
groups.forEach(group=>group.matches.forEach((match,index)=>{
 match.scoreP1=[7,2,6,3,5,1,4][index%7]; match.scoreP2=7-match.scoreP1;
 const left=match.scoreP1>match.scoreP2;
 match.winner=left?match.p1:match.p2;
 match.winnerUids=left?match.team1Uids:match.team2Uids;
}));
const rank=group=>engine.standingsDaFaseAnterior(group,tournament,{rankingPrimary:'wins',tiebreakers:['saldo_games']},true);
const next=engine.materializeNextPhase(tournament,rank,'moveer-finals',{agoraIso:'2026-12-06T15:00:00Z'});
assert.equal(next.ok,true,next.error);
const finals=tournament.matches.filter(match=>match.phaseIndex===1);
assert.equal(finals.length,3,'só as três categorias femininas recebem uma final');
assert(finals.every(match=>match.team1Uids.length===2&&match.team2Uids.length===2));
assert.equal(tournament.matches.length,119,'116 classificatórias mais três finais');
finals.forEach(match=>{match.scoreP1=6;match.scoreP2=5;match.winner=match.p1;match.winnerUids=match.team1Uids.slice();});
assert.equal(engine.phaseComplete(tournament),true,
  'a eliminatória decidida pode encerrar depois da classificação mista');
const pendingRanking = structuredClone(tournament);
const pendingGame = pendingRanking.matches.find(match => match.phaseIndex === 0 && match.category === 'Masculina C');
delete pendingGame.winner;
delete pendingGame.winnerUids;
assert.equal(engine.phaseComplete(pendingRanking),false,
  'um jogo pendente da categoria de ranking bloqueia o encerramento misto');
assert.equal(engine.rotationRankingPools(tournament).length,4,
  'o motor real separa apenas as quatro categorias que terminam em ranking');
const awarded=draw._window.ScoreplaceTournamentTitles.resolve(tournament,{engine,rotationTiesChecked:true});
assert.equal(awarded.ok,true,awarded.reason);
assert.equal(awarded.titles.length,14,'sete categorias recebem dois títulos individuais cada');
assert.equal(awarded.titles.filter(title=>title.titleName==='Príncipe da Categoria').length,4);
assert.equal(awarded.titles.filter(title=>title.titleName==='Princesa da Categoria').length,3);
const anotherAwarded=draw._window.ScoreplaceTournamentTitles.resolve({...tournament,
  id:'tour_synthetic_other'}, {engine,rotationTiesChecked:true});
assert.equal(anotherAwarded.ok,true);
assert.deepEqual(anotherAwarded.titles.filter(title=>title.titleName==='Príncipe da Categoria')
  .map(title=>[title.label,title.winnerUids[0]]).sort(),
  awarded.titles.filter(title=>title.titleName==='Príncipe da Categoria')
    .map(title=>[title.label,title.winnerUids[0]]).sort(),
  'as categorias de ranking seguem a configuração em outro ID');
assert.equal(anotherAwarded.titles.filter(title=>title.sourceMatchId && title.label.startsWith('Feminina')).length,3,
  'a política de ranking não transforma finais femininas em títulos individuais em outro ID');
const generalized = {...tournament,id:'tour_synthetic_full',fmt2:{...tournament.fmt2,
  finalPairIndividualAwards:categories.filter(([, , ,destination])=>destination==='elimination')
    .map(([category])=>({category,source:'previous_classification',
      firstTitle:'Rainha da Categoria',secondTitle:'Princesa da Categoria'}))}};
const generalizedAwards=draw._window.ScoreplaceTournamentTitles.resolve(generalized,{engine,rotationTiesChecked:true});
assert.equal(generalizedAwards.ok,true);
assert.deepEqual(generalizedAwards.titles.map(title=>[title.label,title.titleName,title.winnerUids[0]]).sort(),
  awarded.titles.map(title=>[title.label,title.titleName,title.winnerUids[0]]).sort(),
  'outro ID com política explícita reproduz todos os títulos do formato misto');
const grid=require('../js/domain/phase-grid-plan.js');
const starts={'Feminina C':'09:00','Feminina B':'09:00','Masculina C':'09:00',
  Professores:'12:30','Feminina A':'14:00','Masculina B':'14:30','Masculina A':'15:30'};
const days=[{day:'2026-12-06',startTime:'09:00',endTime:'23:59'}];
const scheduleTournament=Object.assign({},tournament,{courtCount:6,gameDuration:25,callTime:5,warmupTime:5,
  maxParticipantsByCategory:Object.fromEntries(categories.map(([category,size])=>[category,size])),
  scheduleWindow:{days}});
const historicalPlan=require('./fixtures/phase-grid-legacy-synthetic.json');
const historicalTiles=grid.expand(historicalPlan,scheduleTournament);
assert.equal(historicalPlan.schedulePolicyVersion,undefined);
assert.equal(historicalTiles.length,119,'a grade histórica inclui 116 classificatórias e três finais');
assert.equal(historicalPlan.groupAssignments,undefined,'as quadras históricas eram compartilhadas');
for(const [category,start] of Object.entries(starts)) {
 const reservations=historicalTiles.filter(tile=>tile.category===category);
 assert.equal(reservations.map(tile=>tile.startTime).sort()[0],start,category+' começa no horário divulgado');
 assert(reservations.every(tile=>tile.day>days[0].day || tile.startTime>=start),category+' não começa cedo');
}
assert.equal(grid.validate(historicalTiles,historicalPlan,days),null,'a grade histórica não tem conflitos');
grid.assertPlan(scheduleTournament,historicalPlan,days,draw._window);
const legacyWithWindows=structuredClone(scheduleTournament);
legacyWithWindows.scheduleWindow={days,interleavedPlan:historicalPlan,
  categoryWindows:[{category:'Feminina C',day:days[0].day,startTime:'20:00',endTime:'21:00'}]};
grid.assertPlan(legacyWithWindows,historicalPlan,days,draw._window);
assert(grid.expand(historicalPlan,legacyWithWindows).some(tile=>tile.category==='Feminina C' && tile.startTime<'20:00'),
  'grade histórica publicada conserva suas reservas diante de janela residual');
const proposal=grid.suggestProjected(scheduleTournament,days,draw._window);
assert.equal(proposal.error,undefined);
assert.equal(proposal.plan.schedulePolicyVersion,1);
const sameProposal=grid.suggestProjected({...scheduleTournament,id:'outro-torneio',name:'Outro'},days,draw._window);
assert.deepEqual(sameProposal.plan,proposal.plan,'ID e nome não escolhem a grade');
const fiveCourts=grid.suggestProjected(Object.assign({},scheduleTournament,{courtCount:5}),days,draw._window);
assert.equal(fiveCourts.error,undefined,'a grade aceita cinco quadras');
const noFemC=structuredClone(scheduleTournament);
noFemC.combinedCategories=noFemC.combinedCategories.filter(category=>category!=='Feminina C');
noFemC.participants=noFemC.participants.filter(person=>person.category!=='Feminina C');
noFemC.fmt2.rotationCategoryRules=noFemC.fmt2.rotationCategoryRules.filter(rule=>rule.category!=='Feminina C');
assert.equal(grid.suggestProjected(noFemC,days,draw._window).error,undefined,'nenhuma categoria específica é obrigatória');
const unknown=JSON.parse(JSON.stringify(scheduleTournament).replaceAll('Masculina A','Categoria X'));
assert.equal(grid.suggestProjected(unknown,days,draw._window).error,undefined,'nomes de categoria não selecionam a agenda');
const generic=grid.suggestProjected(Object.assign({},scheduleTournament,{id:'outro-torneio'}),days,draw._window);
assert.equal(generic.error,undefined);
assert(generic.plan.groupAssignments?.length,'a grade geral preserva a distribuição por grupos');
const genericFive=grid.suggestProjected(Object.assign({},scheduleTournament,{id:'outro-torneio',courtCount:5}),days,draw._window);
assert.equal(genericFive.error,undefined,'outros torneios continuam aceitando cinco quadras');
const explicit=Object.assign({},scheduleTournament,{scheduleWindow:{mode:'organizer',days,
  categoryWindows:[{category:'Feminina C',day:days[0].day,startTime:'09:00',endTime:'21:00'}],
  categoryDistribution:[{category:'Feminina C',mode:'compact'}]}});
const configuredOriginal=grid.suggestProjected(explicit,days,draw._window);
const configuredOther=grid.suggestProjected({...explicit,id:'outro-torneio-configurado',name:'Outro'},days,draw._window);
assert.equal(configuredOriginal.error,undefined);
assert.deepEqual(configuredOriginal.plan,configuredOther.plan,
  'configuração explícita prevalece sobre a compatibilidade histórica por ID');
assert.equal(configuredOriginal.plan.schedulePolicyVersion,1);
const operational=draw._window._schGradeEstimada({...explicit,startDate:days[0].day,endDate:days[0].day,scheduleWindow:{...explicit.scheduleWindow,
  interleavedPlan:configuredOriginal.plan}});
assert.equal(operational.interleaved,true);
assert.equal(operational.cabe,configuredOriginal.capacity.feasible,
  'agenda operacional e proposta concordam sobre a viabilidade da categoria');
const impossible=structuredClone(explicit);
impossible.scheduleWindow.categoryWindows[0].endTime='09:30';
const impossibleProposal=grid.suggestProjected(impossible,days,draw._window);
assert.equal(impossibleProposal.capacity.feasible,false);
const impossibleOperation=draw._window._schGradeEstimada({...impossible,startDate:days[0].day,
  endDate:days[0].day,scheduleWindow:{...impossible.scheduleWindow,interleavedPlan:impossibleProposal.plan}});
assert.equal(impossibleOperation.cabe,false,'agenda operacional não aceita janela de categoria impossível');
assert.equal(impossibleOperation.allowOverflow,false,'excesso novo não habilita publicação excepcional');
const assigned=grid.suggestProjected(Object.assign({},scheduleTournament,{scheduleWindow:{days,interleavedPlan:{groupAssignments:generic.plan.groupAssignments}}}),days,draw._window);
assert.equal(assigned.error,undefined,'a distribuição manual continua aceita');
assert.deepEqual(assigned.tiles.map(tile=>[tile.category,tile.day,tile.startTime,tile.court]),
  generic.tiles.map(tile=>[tile.category,tile.day,tile.startTime,tile.court]),
  'a distribuição manual não herda as janelas da sugestão inicial');
let earlyPlan;
for(const block of historicalPlan.blocks.filter(block=>block.category==='Feminina A'&&block.kind==='groups'&&block.wave===1)) {
 for(let minute=9*60;minute<14*60 && !earlyPlan;minute+=5) for(let court=1;court<=6 && !earlyPlan;court++) {
  const candidate=structuredClone(historicalPlan);
  const target=candidate.blocks.find(row=>row.category===block.category&&row.groupNumber===block.groupNumber&&row.sequence===block.sequence&&row.wave===block.wave);
  target.startTime=grid.clock(minute);target.courts=[court];
  if(grid.validate(grid.expand(candidate,scheduleTournament),candidate,days)===null) earlyPlan=candidate;
 }
 if(earlyPlan) break;
}
assert(earlyPlan,'deve existir horário antecipado válido para edição manual');
grid.assertPlan(scheduleTournament,earlyPlan,days,draw._window);
console.log('PASS MOVEER sorteio integral: 80 atletas, dez grupos, 116 classificatórias, três finais e Anexo I.');
