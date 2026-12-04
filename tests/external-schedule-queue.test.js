'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const compareQueue=require('../js/domain/group-alternation').compareQueue;
const source=fs.readFileSync(path.join(__dirname,'../js/views/bracket.js'),'utf8');
const start=source.indexOf('window._bracketOperationsSelect = function (t) {');
const end=source.indexOf('// Cada clique registra',start);
assert(start>=0 && end>start);
const context={window:{
  _collectAllMatches:t=>t.matches,_bracketCourtReleased:()=>({}),
  _bracketCourtPostponed:()=>[],_bracketCourtPostponedReady:()=>[],
  _bracketCourtReleaseCache:{},_bracketPostponedOrder:matches=>matches,
  _dashboardNextMatchCompare:(a,b)=>a.item.m._gameNum-b.item.m._gameNum,
  ScoreplacePhaseCallOrder:{allowed:()=>true},
  ScoreplaceGroupAlternation:{enabled:()=>false,compareQueue},
  ScoreplaceNextMatch:{knownSide:side=>!!side,fullyPresent:()=>true,
    firstPresentAvailable:matches=>matches[0]},
  ScoreplaceCourtOccupancy:{isFinished:()=>false,occupiesCourt:()=>false,
    activeMatches:()=>[],freeCourts:courts=>courts}
},_bracketOperationsGroup:()=>null,_matchCardTimestamp:value=>Date.parse(value||'')||0,Set,Map,Date};
vm.runInNewContext(source.slice(start,end),context);
const matches=[
  {id:'pdf-53',_gameNum:1,scheduledGameNumber:2,officialGameNumber:53,
    scheduledAt:'2026-12-06T12:00:00.000Z',p1:'C / D',p2:'E / F'},
  {id:'pdf-31',_gameNum:30,scheduledGameNumber:1,officialGameNumber:31,
    scheduledAt:'2026-12-06T12:00:00.000Z',p1:'A / B',p2:'G / H'}
];
const tournament={id:'external-test',courtNames:['Quadra 1','Quadra 2'],_nJogos:2,matches};
assert.equal(context.window._bracketOperationsSelect({...tournament,externalOfficialDraw:{schema:2}}).next.id,
  'pdf-31','sorteio externo usa a reserva de chamada quando o horário é igual');
assert.equal(context.window._bracketOperationsSelect(tournament).next.id,
  'pdf-53','torneios comuns conservam o comparador anterior');
console.log('✓ Fila externa prioriza a reserva sem alterar torneios comuns');
