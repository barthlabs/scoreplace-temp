'use strict';
const assert = require('node:assert/strict');
const core = require('../functions-autodraw/external-official-draw-core');

const row = (category, group, number, left, right) => ({
  CATEGORIA:category, FASE:'Fase de grupos - ' + group, NUMERO:number,
  'JOGADOR(ES) 01':left, 'JOGADOR(ES) 02':right
});
const rows = [
  row('Feminina C','G1',1,'A / B','C / D'),
  row('Feminina C','G1',2,'A / B','C / D'), // confirmed exports may repeat partners
  row('Feminina C','G1',3,'E / F','G / H'),
  row('Feminina C','G1',4,'E / G','F / H'),
  row('Masculina C','G1',1,'I / J','K / L'), // game number and G1 repeat by category
  row('Masculina C','G1',2,'M / N','O / P')
];
const parsed = core.parseExport(rows, Object.keys(rows[0]), {
  capacities:{'Fem C':8,'Masc C':8}, expected:{games:6,athletes:16,categories:2,finals:0}
});
assert.equal(parsed.games.length,6);
assert.equal(parsed.categories.length,2);
const definitions = [{id:'f',label:'Fem C'},{id:'m',label:'Masc C'}];
const registrations = 'ABCDEFGHIJKLMNOP'.split('').map((letter,index) => ({
  registrationId:'r-'+letter, manualParticipantId:'p-'+letter,
  categoryId:index<8?'f':'m', importSlotOrdinal:index%8+1,
  participantKind:'manual', status:'confirmed', validationState:'approved',
  manualDisplayName:letter, participantUid:null
}));
const roster = core.assignRoster(parsed,definitions,registrations);
const matches = core.buildMatches(parsed,roster.byName);
assert.equal(new Set(matches.map(match=>match.id)).size,6);
assert.equal(matches.filter(match=>match.sourceGameNumber===1).length,2);
assert.equal(matches.some(match=>match.officialGameNumber != null),false);
assert.equal(matches[0].team1SlotIds[0],'manual:p-A');
const slot = (match, time, court) => ({matchId:match.id,iso:time,court,durationMs:30*60000});
const scheduled = matches.map((match,index)=>slot(match,
  index<2?'2026-12-06T12:00:00.000Z':'2026-12-06T13:00:00.000Z','Quadra '+(index+1)));
assert.throws(()=>core.assertNoManualConflicts(matches,scheduled,16),/colisão/);
scheduled[1].iso='2026-12-06T12:30:00.000Z';
scheduled[3].iso='2026-12-06T13:30:00.000Z';
scheduled[5].iso='2026-12-06T13:30:00.000Z';
assert.equal(core.assertNoManualConflicts(matches,scheduled,16),true);
assert.throws(()=>core.parseExport(rows.concat(rows[0]),Object.keys(rows[0])),/número repetido/);
const policy={schema:1,batchSize:2,tiers:[{groups:[
  {category:'Fem C',group:'G1'}, {category:'Masc C',group:'G1'}
]}]};
const callOrder=core.officialCallSequence({},matches,policy);
assert.deepEqual(callOrder.map(match=>[match.category,match.sourceGameNumber]),[
  ['Fem C',1],['Fem C',2],['Masc C',1],['Masc C',2],['Fem C',3],['Fem C',4]
]);
assert.throws(()=>core.officialCallSequence({},matches,null),/configure a ordem/);
const tiles = Array.from({length:119},(_,index)=>({id:'tile-'+index,kind:[58,59,118].includes(index)?'elimination':'groups',
  category:index===58?'Fem A':index===59?'Fem B':index===118?'Fem C':'Fem A',
  day:'2026-12-06',startTime:String(9+Math.floor(index/6)).padStart(2,'0')+':00',
  court:index%6+1,games:1}));
tiles[0].court=2;
tiles[1].court=1;
tiles[6].startTime='08:00';
const model = {expand:()=>tiles,numbered:()=>Object.fromEntries(tiles.map((tile,index)=>[tile.id,index+1])),
  gameStarts:tile=>[Number(tile.startTime.slice(0,2))*60]};
const allMatches = tiles.filter(tile=>tile.kind==='groups').map(tile=>({id:tile.id,category:tile.category}));
const allSlots = tiles.filter(tile=>tile.kind==='groups').map((tile,index)=>({matchId:tile.id,
  iso:new Date(Date.parse(tile.day+'T00:00:00-03:00')+Number(tile.startTime.slice(0,2))*3600000).toISOString(),
  court:'Quadra '+tile.court,scheduledGameNumber:tiles.indexOf(tile)+1}));
const numberOrder=tiles.map(tile=>tile.kind==='groups'?{matchId:tile.id}:{finalCategory:tile.category});
numberOrder.splice(0,2,numberOrder[1],numberOrder[0]);
const allFinals = core.callOrderNumbers({scheduleWindow:{interleavedPlan:{schema:2,totalGames:119}},
  courtNames:Array.from({length:6},(_,i)=>'Quadra '+(i+1))},allMatches,allSlots,model,numberOrder);
assert.deepEqual(allMatches.map(m=>m.officialGameNumber).concat(allFinals.map(f=>f.officialGameNumber))
  .sort((a,b)=>a-b),Array.from({length:119},(_,i)=>i+1));
assert.equal(allMatches.find(match=>match.id==='tile-6').officialGameNumber,7,
  'a prioridade oficial independe do horário da quadra');
assert.equal(allMatches.find(match=>match.id==='tile-1').officialGameNumber,1,
  'a ordem explícita de chamada prevalece sobre a quadra');
assert.equal(new Set(allFinals.map(f=>f.category)).size,3);
console.log('PASS external official draw: group/category identity, repeated pairing, manual schedule conflicts');
