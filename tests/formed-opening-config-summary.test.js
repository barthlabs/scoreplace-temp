'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const W = require('./headless').window;
vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/views/identity-core.js'),'utf8'), W);
const categories = ['Fem B+ A', 'Masc B+ A'];
const cfg = W.FORMAT2.defaultConfig('Beach Tennis');
cfg.disputa = 'dupla';
cfg.parceria = 'fixa';
cfg.classifAtiva = false;
Object.assign(cfg.eliminatoria, {
  ativa: true, openReiRainha: true, openingGroupSource: 'formed',
  formationCategoryRules: categories.map(category => ({category, groupFormation: {mode:'size',value:4}, rounds:3,
    allowRepeatPartners:false, destination:'elimination'})),
  formationQualificationCategoryRules: categories.map(category => ({category,perGroup:2}))
});
const compiled = W.FORMAT2.compileToPhases(cfg, {sport:'Beach Tennis',categories});
assert.deepEqual(Array.from(compiled.phases[1].officialGroupBracketOrder), categories);
const makeTournament = () => ({format:'Fase de Grupos',sport:'Beach Tennis',fmt2:structuredClone(cfg),
  phases:structuredClone(compiled.phases),combinedCategories:categories.slice(),skillCategories:['B+ A'],
  participants:[
    {uid:'f',category:categories[0],categories:[categories[0]],p1Name:'F1',p2Name:'F2'},
    {uid:'m',category:categories[1],categories:[categories[1]]}
  ]});
const box = (t,opts={detail:true}) => W._buildTournamentConfigBox(t,opts);
const t=makeTournament();
const html=box(t);
assert.match(html,/Eliminatórias simples/);
assert.match(html,/rodada preliminar Rei\/Rainha em grupos de 4 atletas; os 2 melhores de cada grupo avançam/);
assert.match(html,/Fem B\+ A \(2 inscritos\)/);
assert.match(html,/Masc B\+ A \(1 inscrito\)/);
assert.doesNotMatch(html,/120 vagas|classifica 4|1 grupos/);
assert.equal(W._getTournamentCategoryCounts(t).counts[categories[0]],2);
assert.match(W._buildCategoryCountHtml(t),/>2</);
const dashboard=box(t,{});
assert.doesNotMatch(dashboard,/Eliminatórias simples/);
assert.equal(dashboard,box(t,{open:false}), 'dashboard conserva HTML genérico');
const summary={...t,_resumo:true,participants:undefined,categoryCount:2,competitorsCountVersion:2};
assert.equal(W._getTournamentCategoryCounts(summary),null);
assert.match(W._buildCategoryCountHtml(summary),/2 categorias/);
assert.doesNotMatch(box(summary),/Eliminatórias simples/);
const noFormat= W.FORMAT2;
W.FORMAT2=undefined;
assert.doesNotMatch(box(t),/Eliminatórias simples/);
W.FORMAT2=noFormat;
for (const [index,mutate] of [
  x=>{delete x.fmt2;}, x=>{delete x.phases;}, x=>{x.phases={};},
  x=>{delete x.fmt2.eliminatoria;}, x=>{x.fmt2.classifAtiva=true;},
  x=>{x.phases[1].kind='classification';}, x=>{x.phases[1].fixedPairs=false;},
  x=>{x.phases[1].pairingStrategy='random';}, x=>{x.phases.push({kind:'elimination'});},
  x=>{x.fmt2.eliminatoria.formationCategoryRules[0].groupFormation.mode='count';},
  x=>{x.fmt2.eliminatoria.formationQualificationCategoryRules[0].perGroup=1;},
  x=>{x.fmt2.eliminatoria.formationQualificationCategoryRules.pop();},
  x=>{x.combinedCategories.push('Fem C');},
  x=>{x.participants=x.participants.filter(p=>p.category!==categories[1]);}
].entries()) {
  const sample=makeTournament(); mutate(sample);
  assert.doesNotMatch(box(sample),/Eliminatórias simples/, 'mutação ' + index);
}
const originalQualification=W.FORMAT2.qualificationForCategory;
W.FORMAT2.qualificationForCategory=(phase, category)=>{
  const resolved=originalQualification(phase,category);
  return {...resolved,source:{...resolved.source,mapping:[{dest:'main',rankFrom:1,rankTo:3}]}};
};
assert.doesNotMatch(box(makeTournament()),/Eliminatórias simples/);
W.FORMAT2.qualificationForCategory=originalQualification;
const hidden=makeTournament();
const showLabels=W._showTournamentCategoryLabels;
W._showTournamentCategoryLabels=()=>false;
assert.match(box(hidden),/Eliminatórias simples/);
assert.doesNotMatch(box(hidden),/\(2 inscritos\)/);
assert.equal(W._getTournamentCategoryCounts(hidden),null);
W._showTournamentCategoryLabels=showLabels;
const page=fs.readFileSync(path.join(__dirname,'../js/views/tournaments.js'),'utf8');
assert.match(page,/class="sp-tournament-config-overview\$\{tournamentId \? ' mt-2' : ''\}"/);
assert.match(page,/open: !!tournamentId, detail: !!tournamentId/);
console.log('✓ formed-opening-config-summary');
