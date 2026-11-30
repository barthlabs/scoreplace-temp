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
cfg.groupFormation={mode:'size',value:8};
cfg.classifScope='per_group';
cfg.classificados=2;
Object.assign(cfg.eliminatoria,{ativa:true,origem:'formar',formacao:'performance',linhas:1,dupla:false});
cfg.rotationCategoryRules=categories.map(([category,,rounds,destination])=>({category,rounds,destination}));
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
const awarded=draw._window.ScoreplaceTournamentTitles.resolve(tournament,{engine,rotationTiesChecked:true});
assert.equal(awarded.ok,true,awarded.reason);
assert.equal(awarded.titles.length,14,'sete categorias recebem dois títulos individuais cada');
assert.equal(awarded.titles.filter(title=>title.titleName==='Príncipe da Categoria').length,4);
assert.equal(awarded.titles.filter(title=>title.titleName==='Princesa da Categoria').length,3);
console.log('PASS MOVEER sorteio integral: 80 atletas, dez grupos, 116 classificatórias, três finais e Anexo I.');
