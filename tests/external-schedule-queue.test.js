'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const compareQueue=require('../js/domain/group-alternation').compareQueue;
const compareOfficialQueue=require('../js/domain/group-alternation').compareOfficialQueue;
const source=fs.readFileSync(path.join(__dirname,'../js/views/bracket.js'),'utf8');
const start=source.indexOf('window._bracketOperationsSelect = function (t) {');
const end=source.indexOf('// Cada clique registra',start);
assert(start>=0 && end>start);
const context={window:{
  _collectAllMatches:t=>t.matches,_bracketCourtReleased:()=>({}),
  _bracketCourtPostponed:()=>[],_bracketCourtPostponedReady:()=>[],
  _bracketCourtReleaseCache:{},
  _dashboardNextMatchCompare:(a,b)=>a.item.m._gameNum-b.item.m._gameNum,
  ScoreplacePhaseCallOrder:{allowed:()=>true},
  ScoreplaceGroupAlternation:{enabled:()=>false,compareQueue,compareOfficialQueue},
  _idMapGet:(_t,checkedIn,person)=>checkedIn[String(typeof person==='string'?person:person.name)]
},_bracketOperationsGroup:()=>null,_matchCardTimestamp:value=>Date.parse(value||'')||0,Set,Map,Date};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/domain/court-occupancy.js'),'utf8'),context);
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/domain/next-match.js'),'utf8'),context);
const postponedStart=source.indexOf('window._bracketPostponedOrder = function');
const postponedEnd=source.indexOf('window._bracketReloadCourtState = function',postponedStart);
vm.runInNewContext(source.slice(postponedStart,postponedEnd),context);
vm.runInNewContext(source.slice(start,end),context);
const matches=[
  {id:'pdf-53',_gameNum:1,scheduledGameNumber:2,officialGameNumber:53,court:'Quadra 2',
    scheduledAt:'2026-12-06T12:00:00.000Z',p1:'C / D',p2:'E / F'},
  {id:'pdf-31',_gameNum:30,scheduledGameNumber:1,officialGameNumber:31,court:'Quadra 1',
    scheduledAt:'2026-12-06T12:00:00.000Z',p1:'A / B',p2:'G / H'}
];
const tournament={id:'external-test',courtNames:['Quadra 1','Quadra 2'],_nJogos:2,matches};
assert.equal(context.window._bracketOperationsSelect({...tournament,externalOfficialDraw:{schema:2}}).next.id,
  'pdf-31','sorteio externo usa a reserva de chamada quando o horário é igual');
assert.equal(context.window._bracketOperationsSelect(tournament).next.id,
  'pdf-53','torneios comuns conservam o comparador anterior');
console.log('✓ Fila externa prioriza a reserva sem alterar torneios comuns');
const wave=(id,court,category,group,people,number)=>({id,_gameNum:50-number,scheduledGameNumber:number,
  officialGameNumber:number,court:'Quadra '+court,scheduledAt:'2026-12-06T12:00:00.000Z',
  category,officialGroupLabel:group,p1:people.slice(0,2).join(' / '),p2:people.slice(2).join(' / ')});
const firstWave=[
  wave('c1',1,'Fem C','G1',['C1','C2','C3','C4'],1),
  wave('c2',2,'Fem C','G1',['C5','C6','C7','C8'],2),
  wave('b1',3,'Fem B','G1',['B1','B2','B3','B4'],3),
  wave('b2',4,'Fem B','G1',['B5','B6','B7','B8'],4),
  wave('m1',5,'Masc C','G1',['M1','M2','M3','M4'],5),
  wave('m2',6,'Masc C','G1',['M5','M6','M7','M8'],6)
];
const present=Object.fromEntries(firstWave.slice(2).flatMap(m=>[m.p1,m.p2].flatMap(side=>side.split(' / ').map(name=>[name,true]))));
const waveTournament={id:'six-courts',courtNames:Array.from({length:6},(_,i)=>'Quadra '+(i+1)),
  checkedIn:present,externalOfficialDraw:{schema:2},matches:firstWave};
assert.equal(context.window._bracketOperationsSelect(waveTournament).next.id,'c1',
  'presença dos jogos posteriores não ultrapassa a primeira quadra');
const called={...firstWave[0],courtCalledAt:'2026-12-06T12:00:00.000Z'};
assert.equal(context.window._bracketOperationsSelect({...waveTournament,matches:[called,...firstWave.slice(1)]}).next.id,'c2',
  'depois do primeiro Fem C G1, o segundo Fem C G1 continua na quadra 2');
assert.equal(context.window._bracketOperationsSelect({...waveTournament,externalOfficialDraw:null,
  matches:firstWave.map(m=>({...m,_gameNum:m.scheduledGameNumber}))}).next.id,'b1',
  'em torneio comum, presença completa continua prioritária');
const blocked={...firstWave[0],courtCalledAt:'2026-12-06T11:30:00.000Z',p1:'C5 / C2'};
assert.equal(context.window._bracketOperationsSelect({...waveTournament,matches:[blocked,...firstWave.slice(1)]}).next.id,'b1',
  'atleta do segundo jogo já em quadra impede a recomendação simultânea');
assert.deepEqual(Array.from(context.window._bracketPostponedOrder(firstWave,[],[]),m=>m.id),firstWave.map(m=>m.id),
  'sem adiamentos, a fila de seis quadras preserva a ordem da agenda');
assert.equal(context.window._bracketPostponedOrder(firstWave,['c1'],[])[0].id,'c2',
  'adiado sai da frente da agenda, conforme escolha operacional');
assert.equal(context.window._bracketPostponedOrder(firstWave,['c1'],['c1'])[0].id,'c1',
  'jogo adiado e pronto volta ao início da sugestão');
console.log('✓ Primeira onda de seis quadras mantém pares de grupo sem promoção por presença');
const simultaneous=[
  {id:'quadra-3',court:'Quadra 3',scheduledGameNumber:13,scheduledAt:'2026-12-06T13:00:00.000Z'},
  {id:'quadra-2',court:'Quadra 2',scheduledGameNumber:15,scheduledAt:'2026-12-06T13:00:00.000Z'},
  {id:'quadra-1',court:'Quadra 1',scheduledGameNumber:16,scheduledAt:'2026-12-06T13:00:00.000Z'},
  {id:'desconhecida',court:'Quadra 9',scheduledGameNumber:1,scheduledAt:'2026-12-06T13:00:00.000Z'}
];
const sixCourts={...tournament,courtNames:Array.from({length:6},(_,i)=>'Quadra '+(i+1))};
assert.deepEqual(simultaneous.sort((a,b)=>compareOfficialQueue(sixCourts,a,b)).map(m=>m.id),
  ['quadra-1','quadra-2','quadra-3','desconhecida'],
  'mesmo horário segue quadras físicas antes dos números técnicos; quadra desconhecida fica ao fim');
