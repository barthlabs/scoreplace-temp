'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { createHash } = require('node:crypto');
const draw = require('../functions-autodraw/draw-core');
const tieCore = require('../functions-autodraw/phase-tie-core');

const W = draw._window;
const cfg = W.FORMAT2.defaultConfig('Beach Tennis');
cfg.disputa = 'dupla';
cfg.parceria = 'fixa';
cfg.classifAtiva = false;
Object.assign(cfg.eliminatoria, {
  ativa:true, openReiRainha:true, openingGroupSource:'formed',
  formationCategoryRules:[{category:'A',groupFormation:{mode:'size',value:4},
    rounds:3,allowRepeatPartners:false,destination:'elimination'}],
  formationQualificationCategoryRules:[{category:'A',perGroup:2}]
});
const t = { id:'synthetic-formed-opening', sport:'Beach Tennis', fmt2:cfg,
  combinedCategories:['A'], participants:Array.from({length:8}, (_, i) => ({
    uid:'synthetic-' + i, displayName:'Athlete ' + i, category:'A', categories:['A'], ligaActive:true
  })), rulesContractVersion:2, storageCanonico:true, status:'closed', matches:[], rounds:[] };
assert.equal(draw.compileFromFmt2(t).ok, true);
assert.deepEqual(t.phases[1].officialGroupBracketOrder, ['A']);
const phaseWithoutOrder=structuredClone(t);
delete phaseWithoutOrder.phases[1].officialGroupBracketOrder;
assert.equal(draw.drawInitial(phaseWithoutOrder,{idStamp:0}).ok,true);
assert.equal(phaseWithoutOrder.matches.filter(m=>m.phaseIndex===0).length,6,
  'a rodada preliminar é gerada pela fase 0 sem a ordem oficial da eliminatória');
assert.equal(phaseWithoutOrder.matches.filter(m=>m.phaseIndex===1).length,0,
  'a geometria eliminatória antecipada depende da extensão da fase 1');
assert.equal(draw.drawInitial(t, {idStamp:1}).ok, true);
const groupMatches = t.matches.length;
assert.equal(groupMatches, 6);

const source = fs.readFileSync('functions-autodraw/index.js', 'utf8');
const start = source.indexOf('function _phaseBracketSignature(');
const end = source.indexOf('/* Grava o torneio respeitando', start);
assert(start >= 0 && end > start);
const HttpsError = class extends Error { constructor(code, message) { super(message); this.code = code; } };
const op = vm.runInNewContext(source.slice(start, end) +
  '\n({install:_installFormedOpeningEliminationAtDraw,reconcile:_reconcileOfficialPhasePlan,activate:_activateOfficialPhasePlanOnCall})', {
  drawWindow:{_phasesEngine:W._phasesEngine,_collectAllMatches:W._collectAllMatches,
    _assignGlobalGameNumbers:W._assignGlobalGameNumbers,_schAplicarGrade:()=>0},
  createHash, Buffer, _phaseTieCore:tieCore, HttpsError,
  hasDrawnBracket:tour => !!(tour && tour.matches && tour.matches.length),
  phaseStandingsFn:(group, tour, opts) => W._phasesEngine.standingsDaFaseAnterior(group, tour, opts, true, 0)
});
assert.equal(op.install(t), true);
const elimination = t.matches.filter(m => m.phaseIndex === 1);
assert.equal(elimination.length, 1, 'eliminação é uma partida real, não apenas uma prévia');
assert.equal(t.matches.length, groupMatches + elimination.length);
assert.equal(elimination[0].p1, 'TBD');
assert.equal(elimination[0].p2, 'TBD');
assert.equal(elimination[0].p1GroupSourceMembers, 2);
assert.equal(elimination[0].p2GroupSourceMembers, 2);
assert.deepEqual([elimination[0].p1GroupSource, elimination[0].p2GroupSource], ['A','B']);
assert.equal(elimination[0].courtCalledAt, undefined);
assert.equal(t.currentPhaseIndex || 0, 0, 'jogos futuros não ficam operacionais');
assert.equal(W._phasesEngine.pendingMatches(t).length, groupMatches,
  'jogos eliminatórios futuros não entram nas pendências da rodada preliminar');
assert.equal(W._phasesEngine.phaseComplete(t), false);
const id = elimination[0].id;
assert.equal(op.install(t), true);
assert.equal(t.matches.filter(m => m.id === id).length, 1, 'sorteio repetido não duplica ID');
const before = structuredClone(t);
op.reconcile(t, before, {});
assert.equal(t.matches.find(m => m.id === id).p1, 'TBD');
assert.equal(t.matches.find(m => m.id === id).p2, 'TBD');
assert.equal(t.matches.filter(m => m.id === id).length, 1);
assert.equal(op.activate(t, t.matches.find(m => m.phaseIndex === 0), '2030-01-01T00:00:00Z').length, 0);
const groupA = t.matches.filter(m => m.phaseIndex === 0 && m.groupName === 'Grupo A');
groupA.forEach((m, i) => Object.assign(m, {
  scoreP1:6, scoreP2:i, winner:m.p1, winnerUids:m.team1Uids
}));
assert.equal(W._phasesEngine.pendingMatches(t).length, groupMatches - groupA.length,
  'a pendência acompanha somente os jogos preliminares ainda sem resultado');
op.reconcile(t, before, {});
const filled = t.matches.find(m => m.id === id);
assert.notEqual(filled.p1, 'TBD', 'classificação preenche a vaga já gravada');
assert.equal(filled.p2, 'TBD', 'outro grupo segue pendente');
assert.equal(filled.team1Uids.length, 2, 'dupla classificada recebe as identidades reais');
assert.equal(t.matches.filter(m => m.id === id).length, 1, 'placar não recria a partida');
const otherCfg = structuredClone(cfg);
otherCfg.eliminatoria.formationQualificationCategoryRules = [{category:'A',perGroup:4}];
const other = {id:'synthetic-other-cut',sport:'Beach Tennis',fmt2:otherCfg,
  combinedCategories:['A'],participants:t.participants.map(person => ({...person})),
  rulesContractVersion:2,storageCanonico:true,status:'closed',matches:[],rounds:[]};
assert.equal(draw.compileFromFmt2(other).ok, true);
assert.equal(other.phases[1].officialGroupBracketOrder, undefined);
assert.equal(draw.drawInitial(other, {idStamp:2}).ok, true,
  'outro corte válido continua sorteando os confrontos');
assert.equal(op.install(other), false, 'corte sem geometria oficial segue a transição normal');
assert.equal(other.matches.filter(m => m.phaseIndex === 1).length, 0);
const priorCfg = structuredClone(cfg);
priorCfg.classifAtiva = true;
priorCfg.grupos = 2;
const prior = {id:'synthetic-prior-stage',sport:'Beach Tennis',fmt2:priorCfg,
  combinedCategories:['A'],participants:t.participants.map(person => ({...person})),
  rulesContractVersion:2,storageCanonico:true,status:'closed',matches:[],rounds:[]};
assert.equal(draw.compileFromFmt2(prior).ok, true);
assert.equal(prior.phases.length, 3);
assert.equal(draw.drawInitial(prior, {idStamp:3}).ok, true);
assert.equal(op.install(prior), false, 'classificatória anterior mantém o avanço normal');
assert.equal(prior.matches.filter(m => m.phaseIndex > 0).length, 0);
console.log('✓ sorteio de quartetos formados instala eliminatória real pendente, estável e única');
