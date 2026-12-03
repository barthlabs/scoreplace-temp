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
assert.equal(matches.filter(match=>match.officialGameNumber===1).length,2);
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
console.log('PASS external official draw: group/category identity, repeated pairing, manual schedule conflicts');
