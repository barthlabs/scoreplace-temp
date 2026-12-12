'use strict';
const assert=require('node:assert/strict');
const {window:W,load}=require('./headless');
load('bracket-logic.js');

const category='Categoria A';
function config(count, order) {
  const cfg=W.FORMAT2.defaultConfig('Beach Tennis');
  cfg.disputa='dupla';cfg.classifAtiva=false;cfg.parceria='fixa';
  Object.assign(cfg.eliminatoria,{ativa:true,openReiRainha:true,openingGroupSource:'formed',
    formationCategoryRules:[{category,groupFormation:{mode:'size',value:4},rounds:3,
      allowRepeatPartners:false,destination:'elimination'}],
    formationQualificationCategoryRules:[{category,perGroup:2}],
    officialGroupBracketGroupOrder:{[category]:order||Array.from({length:count},(_,i)=>i+1)},
    openingMatchOrderMode:'structured',openingMatchOrder:[0,1,2]});
  return cfg;
}
function group(index) {
  const name='Grupo '+(index+1),players=Array.from({length:4},(_,i)=>'P'+index+'-'+i);
  return {name,category,players,rows:players.map(name=>({name})),
    matches:Array.from({length:3},(_,i)=>({id:'rr-'+index+'-'+i,phaseIndex:0,category,p1:players[0],p2:players[1],winner:null}))};
}
for(const count of [2,4,8]) {
  const order=Array.from({length:count},(_,i)=>i+1);
  const cfg=config(count,order);
  const normalized=W.FORMAT2.normalize(cfg,'Beach Tennis');
  assert.deepEqual(Array.from(normalized.eliminatoria.officialGroupBracketGroupOrder[category]),order);
  const compiled=W.FORMAT2.compileToPhases(normalized,{sport:'Beach Tennis',categories:[category],officialGroupCounts:{[category]:count}});
  assert.deepEqual(Array.from(compiled.phases[1].officialGroupBracketGroupOrder[category]),order);
  const groups=Array.from({length:count},(_,i)=>group(i));
  const t={id:'synthetic-'+count,sport:'Beach Tennis',phases:compiled.phases,
    combinedCategories:[category],currentPhaseIndex:0,groups,matches:groups.flatMap(g=>g.matches)};
  const plan=W._phasesEngine.prepareOfficialGroupBracket(t,1,'synthetic-'+count);
  const sources=JSON.parse(JSON.stringify(plan.matches.filter(m=>m.round===1&&!m.isBye).map(m=>[m.p1GroupSource,m.p2GroupSource])));
  assert.deepEqual(sources,Array.from({length:count/2},(_,i)=>[String(i*2+1),String(i*2+2)]));
  const custom=order.slice();if(count>2)[custom[1],custom[2]]=[custom[2],custom[1]];
  cfg.eliminatoria.officialGroupBracketGroupOrder[category]=custom;
  t.phases=W.FORMAT2.compileToPhases(cfg,{sport:'Beach Tennis',categories:[category],officialGroupCounts:{[category]:count}}).phases;
  if(count>2){
    const revised=W._phasesEngine.prepareOfficialGroupBracket(t,1,'custom-'+count);
    const pairs=JSON.parse(JSON.stringify(revised.matches.filter(m=>m.round===1&&!m.isBye).map(m=>[m.p1GroupSource,m.p2GroupSource])));
    assert.deepEqual(pairs[0],['1','3']);assert.deepEqual(pairs[1][0],'2');
  }
  assert.throws(()=>W.FORMAT2.compileToPhases(cfg,{sport:'Beach Tennis',categories:[category],officialGroupCounts:{[category]:count+2}}),/Cruzamentos incompatíveis/);
}
for(const motor of [W,require('../functions-autodraw/draw-core')._window]) {
  const cfg=config(4,[2,1,4,3]);
  cfg.eliminatoria.openingMatchOrder=[2,0,1];
  const phases=motor.FORMAT2.compileToPhases(cfg,{sport:'Beach Tennis',categories:[category],officialGroupCounts:{[category]:4}}).phases;
  const groups=Array.from({length:4},(_,i)=>group(i));
  const t={id:'crossed-vendor-parity',sport:'Beach Tennis',phases,combinedCategories:[category],currentPhaseIndex:0,groups,matches:groups.flatMap(g=>g.matches)};
  const plan=motor._phasesEngine.prepareOfficialGroupBracket(t,1,'crossed-vendor-parity');
  assert.deepEqual(JSON.parse(JSON.stringify(plan.matches.filter(m=>m.round===1&&!m.isBye).map(m=>[m.p1GroupSource,m.p2GroupSource]))),[['2','1'],['4','3']]);
  const opening=motor._buildMonarchGroup({roundNum:1,roundIndex:0,gi:0,players:['Ana','Bea','Cris','Duda'],category,ts:1,matchOrder:[2,0,1]});
  assert.deepEqual(JSON.parse(JSON.stringify(Array.from(opening.matches,m=>[m.team1,m.team2]))),[
    [['Ana','Duda'],['Bea','Cris']],[['Ana','Bea'],['Cris','Duda']],[['Ana','Cris'],['Bea','Duda']]
  ]);
}
const ineligible=config(4,[1,2,3,4]);
ineligible.eliminatoria.formationQualificationCategoryRules=[{category,perGroup:4}];
const other=W.FORMAT2.compileToPhases(ineligible,{sport:'Beach Tennis',categories:[category],officialGroupCounts:{[category]:4}});
assert.equal(other.phases[1].officialGroupBracketGroupOrder,undefined);
assert.equal(W.FORMAT2.officialGroupOrderError({[category]:Array.from({length:16},(_,i)=>i+1)},[category],{[category]:16}), '');
assert.equal(W.FORMAT2.officialGroupOrderError({[category]:[1,2,3]},[category],{[category]:4}).includes('incompatíveis'),true);
assert.match(W.FORMAT2.openingMatchOrderError([0,0,1]),/inválida/);

const players=['Ana','Bea','Cris','Duda'];
const base=W._buildMonarchGroup({roundNum:1,roundIndex:0,gi:0,players,category,ts:1,matchOrder:[0,1,2]});
const reordered=W._buildMonarchGroup({roundNum:1,roundIndex:0,gi:0,players,category,ts:1,matchOrder:[2,0,1],rnd:()=>0});
assert.deepEqual(Array.from(reordered.matches,m=>m.p1),[base.matches[2].p1,base.matches[0].p1,base.matches[1].p1]);
const free1=W._buildMonarchGroup({roundNum:1,roundIndex:0,gi:0,players,category,ts:1,rnd:()=>0});
const free2=W._buildMonarchGroup({roundNum:1,roundIndex:0,gi:0,players,category,ts:1,rnd:()=>.9});
assert.notDeepEqual(Array.from(free1.matches,m=>m.p1),Array.from(free2.matches,m=>m.p1));
assert.deepEqual(new Set(free1.matches.map(m=>m.p1)),new Set(base.matches.map(m=>m.p1)));
console.log('✓ cruzamentos 2/4/8 e ordem estruturada/livre preservam grupos e confrontos');
