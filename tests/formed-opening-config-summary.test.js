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
assert.match(html,/Eliminatória Simples/);
assert.match(html,/Rodada Preliminar Rei\/Rainha · Duplas \(2×2\) · Classifica 2 por grupo · 3 inscritos/);
assert.match(html,/Fem B\+ A \(2\)/);
assert.match(html,/Masc B\+ A \(1\)/);
assert.doesNotMatch(html,/120 vagas|classifica 4|1 grupos/);
assert.equal(W._getTournamentCategoryCounts(t).counts[categories[0]],2);
assert.match(W._buildCategoryCountHtml(t),/>2</);
const sevenCategories=['Fem B+ A','Fem B- C+','Fem C- D+','Fem D-','Masc B+ A','Masc B- C+','Masc C- D+'];
const sevenCounts=[16,16,32,16,8,16,16];
const sevenConfig=structuredClone(cfg);
sevenConfig.eliminatoria.formationCategoryRules=sevenCategories.map(category=>({
  category,groupFormation:{mode:'size',value:4},rounds:3,
  allowRepeatPartners:false,destination:'elimination'
}));
sevenConfig.eliminatoria.formationQualificationCategoryRules=sevenCategories.map(category=>({category,perGroup:2}));
const sevenCompiled=W.FORMAT2.compileToPhases(sevenConfig,{sport:'Beach Tennis',categories:sevenCategories});
const sevenTournament={...makeTournament(),fmt2:sevenConfig,phases:structuredClone(sevenCompiled.phases),
  combinedCategories:sevenCategories,skillCategories:['B+ A','B- C+','C- D+','D-'],
  rankingPrimary:'wins',tiebreakers:['saldo_games','sorteio'],isPublic:false,
  participants:sevenCategories.flatMap((category,catIndex)=>Array.from({length:sevenCounts[catIndex]},(_,index)=>({
    uid:'synthetic-'+catIndex+'-'+index,category,categories:[category]
  })))};
sevenTournament.fmt2.tieResolution='referee_draw';
delete sevenTournament.phases[1].officialGroupBracketOrder;
const sevenHtml=box(sevenTournament);
assert.match(sevenHtml,/Eliminatória Simples/);
assert.match(sevenHtml,/Rodada Preliminar Rei\/Rainha · Duplas \(2×2\) · Classifica 2 por grupo · 120 inscritos/);
assert.match(sevenHtml,/Formato:<\/strong> Fase Eliminatória/);
assert.match(sevenHtml,/Formação dos grupos:<\/strong> Classificação do ranking/);
assert.doesNotMatch(sevenHtml,/Modo de sorteio:<\/strong> Sorteio aleatório|Tipo de jogo:<\/strong>/);
assert.match(sevenHtml,/Visibilidade:<\/strong> Privado/);
assert.match(sevenHtml,/W\.O\.:<\/strong> Aplicação conforme o regulamento do torneio/);
assert.match(sevenHtml,/Pontuação e desempate:<\/strong> Vitórias › Saldo de games › Sorteio presencial pelo árbitro na presença dos jogadores/);
assert.equal((sevenHtml.match(/Sorteio presencial pelo árbitro/g)||[]).length,1);
assert.doesNotMatch(sevenHtml,/Critérios de desempate:<\/strong>/);
sevenCategories.forEach((category,index)=>assert.match(sevenHtml,new RegExp(category.replace(/[+]/g,'\\+')+' \\('+sevenCounts[index]+'\\)')));
assert.doesNotMatch(sevenHtml,/1 grupos|classifica 4|120 vagas/);
const gamesFirst=structuredClone(sevenTournament);
gamesFirst.rankingPrimary='games_diff';
assert.match(box(gamesFirst),/Pontuação e desempate:<\/strong> Saldo de games › Sorteio presencial pelo árbitro/);
const noRules=structuredClone(sevenTournament);
delete noRules.rankingPrimary;
delete noRules.tiebreakers;
delete noRules.fmt2.tieResolution;
assert.doesNotMatch(box(noRules),/Pontuação e desempate:<\/strong>/);
const advanced=structuredClone(noRules);
advanced.advancedScoring={enabled:true};
assert.match(box(advanced),/Pontuação e desempate:<\/strong> Pontos avançados/);
const singles=structuredClone(sevenTournament);
singles.fmt2.tieResolution='singles_then_draw';
assert.match(box(singles),/Pontuação e desempate:<\/strong> Vitórias/);
assert.doesNotMatch(box(singles),/Pontuação e desempate:<\/strong> Vitórias ›|Sorteio presencial pelo árbitro/);
const drawTwo=structuredClone(sevenTournament);
drawTwo.fmt2.tieResolution='singles_draw_two';
assert.match(box(drawTwo),/Pontuação e desempate:<\/strong> Vitórias › Saldo de games/);
assert.doesNotMatch(box(drawTwo),/Pontuação e desempate:<\/strong>[^<]*Sorteio|Sorteio presencial pelo árbitro/);
const refereeWithoutList=structuredClone(sevenTournament);
delete refereeWithoutList.tiebreakers;
assert.match(box(refereeWithoutList),/Pontuação e desempate:<\/strong> Vitórias › Sorteio presencial pelo árbitro/);
const mismatchedDefinitions=structuredClone(sevenTournament);
mismatchedDefinitions.canonicalRegistrationMigration={fingerprint:'synthetic'};
mismatchedDefinitions.categoryDefinitions=sevenCategories.map((category,index)=>({label:index===0?'Outra categoria':category,enabled:true}));
assert.doesNotMatch(box(mismatchedDefinitions),/Rodada Preliminar Rei\/Rainha/);
const legacyTeams=structuredClone(sevenTournament);
legacyTeams.enrollmentMode='teams'; legacyTeams.teamSize=2;
assert.doesNotMatch(box(legacyTeams),/Rodada Preliminar Rei\/Rainha/);
const missingCut=structuredClone(sevenTournament);
missingCut.fmt2.eliminatoria.formationQualificationCategoryRules[0].perGroup=1;
assert.doesNotMatch(box(missingCut),/Rodada Preliminar Rei\/Rainha/);
const wrongGroupSize=structuredClone(sevenTournament);
wrongGroupSize.fmt2.eliminatoria.formationCategoryRules.forEach(rule=>{rule.groupFormation.value=3;});
assert.doesNotMatch(box(wrongGroupSize),/Duplas \(2×2\)/);
assert.match(box(wrongGroupSize),/Modo de sorteio:<\/strong> Sorteio aleatório/);
const wrongCompetition=structuredClone(sevenTournament);
wrongCompetition.fmt2.disputa='simples';
assert.doesNotMatch(box(wrongCompetition),/Duplas \(2×2\)/);
const wrongOpening=structuredClone(sevenTournament);
wrongOpening.fmt2.eliminatoria.openingGroupSource='drawn';
assert.doesNotMatch(box(wrongOpening),/Rodada Preliminar Rei\/Rainha/);
assert.match(box(wrongOpening),/Tipo de jogo:<\/strong>/);
const noPrelim=structuredClone(sevenTournament);
noPrelim.fmt2.eliminatoria.openReiRainha=false;
assert.match(box(noPrelim),/Modo de sorteio:<\/strong> Sorteio aleatório/);
const wrongPhase=structuredClone(sevenTournament);
wrongPhase.phases[0].classification.structure='league';
assert.doesNotMatch(box(wrongPhase),/Rodada Preliminar Rei\/Rainha/);
const originalCompile=W.FORMAT2.compileToPhases;
W.FORMAT2.compileToPhases=()=>{throw new Error('synthetic compile error');};
assert.doesNotMatch(box(sevenTournament),/Rodada Preliminar Rei\/Rainha/);
W.FORMAT2.compileToPhases=originalCompile;
const dashboard=box(t,{});
assert.doesNotMatch(dashboard,/Eliminatória Simples/);
assert.equal(dashboard,box(t,{open:false}), 'dashboard conserva HTML genérico');
const summary={...t,_resumo:true,participants:undefined,categoryCount:2,competitorsCountVersion:2};
assert.equal(W._getTournamentCategoryCounts(summary),null);
assert.match(W._buildCategoryCountHtml(summary),/2 categorias/);
assert.doesNotMatch(box(summary),/Eliminatória Simples/);
const noFormat= W.FORMAT2;
W.FORMAT2=undefined;
assert.doesNotMatch(box(t),/Eliminatória Simples/);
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
  assert.doesNotMatch(box(sample),/Eliminatória Simples/, 'mutação ' + index);
}
const originalQualification=W.FORMAT2.qualificationForCategory;
W.FORMAT2.qualificationForCategory=(phase, category)=>{
  const resolved=originalQualification(phase,category);
  return {...resolved,source:{...resolved.source,mapping:[{dest:'main',rankFrom:1,rankTo:3}]}};
};
assert.doesNotMatch(box(makeTournament()),/Eliminatória Simples/);
W.FORMAT2.qualificationForCategory=originalQualification;
const hidden=makeTournament();
const showLabels=W._showTournamentCategoryLabels;
W._showTournamentCategoryLabels=()=>false;
assert.match(box(hidden),/Eliminatória Simples/);
assert.doesNotMatch(box(hidden),/3 inscritos|Fem B\+ A \(2\)/);
assert.equal(W._getTournamentCategoryCounts(hidden),null);
W._showTournamentCategoryLabels=showLabels;
const page=fs.readFileSync(path.join(__dirname,'../js/views/tournaments.js'),'utf8');
assert.match(page,/class="sp-tournament-config-overview\$\{tournamentId \? ' mt-2' : ''\}"/);
assert.match(page,/open: !!tournamentId, detail: !!tournamentId/);
console.log('✓ formed-opening-config-summary');
