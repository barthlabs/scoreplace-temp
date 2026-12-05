const assert = require('node:assert/strict');
const preview = require('../js/domain/scheduled-elimination-preview.js');

const groups = Array.from({length:116}, (_, index) => ({
  id:'g'+index, kind:'groups', phaseIndex:0, category:index%2?'Fem B':'Fem C',
  day:'2026-12-05', startTime:'09:00', court:index%6+1, games:1
}));
const finals = [
  {id:'fem-b',kind:'elimination',phaseIndex:1,category:'Fem B',day:'2026-12-05',startTime:'16:00',court:3,games:1,
    display:{sources:[{groupNumber:1,ranks:[1,2]},{groupNumber:2,ranks:[1,2]}]}},
  {id:'fem-c',kind:'elimination',phaseIndex:1,category:'Fem C',day:'2026-12-05',startTime:'16:00',court:4,games:1,
    display:{sources:[{groupNumber:1,ranks:[1,2]},{groupNumber:2,ranks:[1,2]}]}},
  {id:'fem-a',kind:'elimination',phaseIndex:1,category:'Fem A',day:'2026-12-05',startTime:'19:00',court:3,games:1,
    display:{sources:[{groupNumber:1,ranks:[1,2]},{groupNumber:2,ranks:[1,2]}]}}
];
const tiles=groups.concat(finals);
global.ScoreplacePhaseGridPlan={
  expand:()=>tiles,describeProjectedTiles:(_t,items)=>items,
  numbered:()=>Object.fromEntries(tiles.map((tile,index)=>[tile.id,index+1])),
  eliminationLabels:()=>({'fem-b':'Final','fem-c':'Final','fem-a':'Final'}),
  gameStarts:tile=>[Number(tile.startTime.slice(0,2))*60+Number(tile.startTime.slice(3))],
  matchupSides:tile=>tile.display.sources.map(source=>'Vencedor do Grupo G'+source.groupNumber)
};
const tournament={currentPhaseIndex:0,courtNames:Array.from({length:6},(_,i)=>'Quadra '+(i+1)),
  scheduleWindow:{interleavedPlan:{schema:2}},externalOfficialDraw:{finalReservations:[
    {category:'Fem B',officialGameNumber:59},{category:'Fem C',officialGameNumber:60},
    {category:'Fem A',officialGameNumber:119}]}};
const matches=groups.map((tile,index)=>({id:tile.id,category:tile.category,phaseIndex:0,
  scheduledGameNumber:index+1,officialGameNumber:index+1}));
global._phasesEngine={prevPhaseGroups:()=>[{category:'Fem B',groupIdx:0,
  matches:[{id:'played',winner:'Dupla vencedora'}]}]};
global._computeMonarchStandings=()=>[{name:'Dupla calculada 1'},{name:'Dupla calculada 2'}];
global.ScoreplaceCourtOccupancy={isFinished:game=>!!game.winner};
const projected=preview.build(tournament,matches,[]);
assert.equal(matches.length+projected.length,119,'116 partidas e três finais visíveis na agenda');
assert.deepEqual(projected.map(game=>game.officialNumber),[59,60,119]);
assert(projected.every(game=>game.blocked && game.a==='Vencedor do Grupo G1' && game.b==='Vencedor do Grupo G2'));
assert(!projected.some(game=>/Dupla calculada/.test(game.a+' '+game.b)),
  'sem partida materializada, a origem estrutural prevalece sobre classificação calculável');
assert(projected.every(game=>Number.isFinite(game.scheduledAt) && game.court>=1 && game.court<=6));
assert.equal(preview.build({scheduleWindow:{}},matches,[]).length,0,'sem plano v2 não cria prévias');
const materialized=matches.concat({id:'final-b-real',category:'Fem B',phaseIndex:1,
  scheduledGameNumber:900,officialGameNumber:59});
assert.deepEqual(preview.build(tournament,materialized,[]).map(game=>game.category),['Fem C','Fem A'],
  'partida real com número interno diferente substitui apenas a final da sua categoria');
const legacyFinal=matches.concat({id:'final-b-legacy',category:'Fem B',officialGameNumber:59});
assert.deepEqual(preview.build(tournament,legacyFinal,[]).map(game=>game.category),['Fem C','Fem A'],
  'número oficial da mesma categoria substitui a prévia mesmo sem phaseIndex');
assert.equal(preview.build({...tournament,currentPhaseIndex:1},matches,[]).length,0,
  'fase seguinte não duplica reservas já encerradas');
console.log('✓ Finais projetadas: 119 posições, G1/G2 por categoria e substituição sem duplicata');
