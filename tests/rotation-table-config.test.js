'use strict';
const assert=require('node:assert/strict');
const draw=require('../functions-autodraw/draw-core.js');
const format=draw._window.FORMAT2;
const engine=draw._window._phasesEngine;
const base=()=>{
  const cfg=format.defaultConfig('Beach Tennis');
  cfg.parceria='rotation_groups_8'; cfg.rodadas.n=5;
  cfg.rotationTable='fixed_eight_ah'; cfg.groupFormation={mode:'size',value:8};
  return cfg;
};
for(const count of [1,2,3,4,6]){
  const cfg=base();cfg.rodadas.n=count;
  assert.match(format.rotationTableError(cfg),/cinco ou sete/);
  assert.throws(()=>format.compileToPhases(cfg,{sport:'Beach Tennis'}),/cinco ou sete/);
}
for(const count of [5,7]){
  const cfg=base();cfg.rodadas.n=count;
  const phase=format.compileToPhases(cfg,{sport:'Beach Tennis'}).phases[0];
  assert.equal(phase.classification.rotationTable,'fixed_eight_ah');
  assert.equal(phase.classification.rotationRounds,count);
}
for(const count of [5,7]){
  const cfg=base();cfg.parceria='rotation_groups';cfg.rotationCategoryRules=[{
    category:'A',rounds:count,groupFormation:{mode:'size',value:8},allowRepeatPartners:false}];
  assert.equal(format.rotationTableError(cfg),'');
  const phase=format.compileToPhases(cfg,{sport:'Beach Tennis',categories:['A']}).phases[0];
  assert.equal(phase.classification.rotationTable,'fixed_eight_ah');
  assert.equal(phase.classification.partnerRotation,'groups');
  assert.equal(format.configFromTournament({fmt2:cfg,phases:[phase],sport:'Beach Tennis'},'Beach Tennis').rotationTable,
    'fixed_eight_ah','a escolha sobrevive à projeção da fase');
}
for(const mutate of [
  cfg=>{cfg.rotationTable='unknown';},
  cfg=>{cfg.parceria='rotation_groups';},
  cfg=>{cfg.parceria='rotation_groups';cfg.rotationCategoryRules=[{category:'A',rounds:6,groupFormation:{mode:'size',value:8}}];},
  cfg=>{delete cfg.classifAtiva;},
  cfg=>{cfg.rotationAllowRepeatPartners=true;},
  cfg=>{cfg.groupFormation.value=4;},
  cfg=>{cfg.rotationCategoryRules=[{category:'A',rounds:6}];},
  cfg=>{cfg.rotationCategoryRules=[{category:'A',rounds:5,allowRepeatPartners:true}];},
  cfg=>{cfg.rotationCategoryRules=[{category:'A',rounds:5,groupFormation:{mode:'size',value:4}}];}
]){
  const cfg=base();mutate(cfg);
  assert(format.rotationTableError(cfg),'combinação inválida é recusada');
  assert.throws(()=>format.compileToPhases(cfg,{sport:'Beach Tennis'}));
}
for(const mutate of [
  cfg=>{cfg.rotationCategoryRules[0].rounds=6;},
  cfg=>{cfg.rotationCategoryRules[0].allowRepeatPartners=true;},
  cfg=>{cfg.rotationCategoryRules[0].groupFormation.value=6;}
]){
  const cfg=base();cfg.parceria='rotation_groups';cfg.rotationCategoryRules=[{
    category:'A',rounds:5,groupFormation:{mode:'size',value:8},allowRepeatPartners:false}];
  mutate(cfg);
  assert(format.rotationTableError(cfg),'regra de categoria inválida deve ser recusada');
}
const pool='ABCDEFGH'.split('').map(letter=>({uid:letter,displayName:letter}));
const games=(classification)=>engine.genGroupsFromPool(pool,{gruposCount:1,groupFormation:{mode:'count',value:1},classification},'rotation-table-test');
const firstRound=result=>{
  const letters=Object.fromEntries(result.groups[0].superEightLetters.map(item=>[item.name,item.letter]));
  return result.matches.filter(match=>match.round===1).map(match=>
    match.team1.map(name=>letters[name]).join('')+'/'+match.team2.map(name=>letters[name]).join(''));
};
const explicit=games({partnerRotation:'unique_8',rotationRounds:5,rotationTable:'fixed_eight_ah',rotationTemplate:'moveer-2026'});
assert.equal(explicit.groups[0].name,'Grupo 1');
assert.deepEqual(firstRound(explicit),['AH/BD','CG/EF']);
const ordinary=games({partnerRotation:'unique_8',rotationRounds:5});
assert.equal(ordinary.groups[0].name,'Grupo A');
assert.notDeepEqual(firstRound(ordinary),['AH/BD','CG/EF']);
const groupRule={category:'',rounds:5,groupFormation:{mode:'size',value:8},allowRepeatPartners:false};
const configuredGroups=games({partnerRotation:'groups',rotationRounds:5,rotationTable:'fixed_eight_ah',
  rotationCategoryRules:[groupRule]});
assert.equal(configuredGroups.groups[0].name,'Grupo 1');
assert.deepEqual(firstRound(configuredGroups),['AH/BD','CG/EF']);
const flexibleGroups=games({partnerRotation:'groups',rotationRounds:5,rotationCategoryRules:[groupRule]});
assert.equal(flexibleGroups.groups[0].name,'Grupo A');
assert.notDeepEqual(firstRound(flexibleGroups),['AH/BD','CG/EF']);
for(const config of [
  {partnerRotation:'groups',rotationRounds:5,rotationTable:'fixed_eight_ah'},
  {partnerRotation:'groups',rotationRounds:5,rotationCategoryRules:[{category:'',rounds:5,groupFormation:{mode:'size',value:8}}]}
]){
  try { const result=games(config);
    assert.equal(result.groups[0].name,'Grupo A','opção inválida em groups não muda o rótulo');
    assert.notDeepEqual(firstRound(result),['AH/BD','CG/EF']);
  }
  catch(error) { assert.doesNotMatch(String(error),/TypeError|Cannot read properties/,'groups sem rotationCategoryRules não lança TypeError'); }
}
const historicalGroups=games({partnerRotation:'groups',rotationRounds:5,rotationTemplate:'moveer-2026',
  rotationCategoryRules:[{category:'',rounds:5,groupFormation:{mode:'size',value:8}}]});
assert.equal(historicalGroups.groups[0].name,'Grupo 1');
assert.deepEqual(firstRound(historicalGroups),['AH/BD','CG/EF'],
  'compatibilidade histórica de groups conserva precedência sobre o rodízio flexível');
const {w,G,scenario,D}=require('./universal-phase-grid.test');
const frozen=require('./fixtures/phase-grid-rotation-legacy-synthetic.json');
for(const id of ['tour_1795032904592_b767e74d477070775d1086045c6bfe12','outro-id-sintetico']){
  const t=scenario(['Categoria A'],[8],[8],[5],[2]);
  t.id=id;t.scheduleWindow={days:D,interleavedPlan:frozen};
  G.assertPlan(t,frozen,D,w);
  assert.equal(G.expand(frozen,t).length,frozen.blocks.length,
    'grade sintética anterior à remoção do seletor por ID continua legível');
}
console.log('PASS tabela fixa configurável: compilação, validação, algoritmo padrão e groups sem TypeError.');
