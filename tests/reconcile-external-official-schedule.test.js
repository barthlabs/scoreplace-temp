'use strict';
const assert=require('node:assert/strict');
const core=require('../scripts/reconcile-external-official-schedule-core');

const baseGame=(id,number,players)=>({id,bracket:'group',category:'Fem C',groupIdx:0,
  officialGroupLabel:'G1',sourceGameNumber:number,team1:players.slice(0,2),
  team2:players.slice(2),team1SlotIds:players.slice(0,2).map(x=>x.toLowerCase()),
  team2SlotIds:players.slice(2).map(x=>x.toLowerCase()),team1Uids:[null,null],team2Uids:[null,null],
  p1:players.slice(0,2).join(' / '),p2:players.slice(2).join(' / '),scoreP1:null,scoreP2:null});
const snapshot=(docs)=>({size:docs.length,docs:docs.map((doc,i)=>({id:doc.id,
  updateTime:{seconds:100,nanoseconds:i},data:()=>doc.data}))});
const game31=baseGame('official-fem-c-g1-031',31,['A','B','C','D']);
const game30=baseGame('official-fem-c-g1-030',30,['E','F','G','H']);
const matches=()=>snapshot([game31,game30].map(jogo=>({id:jogo.id,data:{jogo:structuredClone(jogo)}})));
const registrations=()=>snapshot('abcdefgh'.split('').map(id=>({id,data:{}})));
const root=()=>({exists:true,updateTime:{seconds:100,nanoseconds:0},data:()=>({status:'closed',
  _canonicalDraw:true,scheduleWindow:{days:[{day:'2026-12-06',startTime:'09:00',endTime:'20:00'}],
    interleavedPlan:{schema:2,blocks:[{sequence:1},{sequence:2}]}},
  externalOfficialDraw:{finalReservations:[]},history:[]})});
const manifest={schema:1,day:'2026-12-06',timeZone:'America/Sao_Paulo',
  expected:{games:2,finals:0,registrations:8,status:'closed',planSchema:2},
  replacements:[{from:{category:'Fem C',group:'G1',number:30,technicalId:game30.id},
    to:{category:'Feminina C',group:'GRUPO 1',number:53}}],finals:[],games:[
    {category:'Feminina C',group:'GRUPO 1',number:31,team1:'A / B',team2:'C / D',time:'09:00',court:1},
    {category:'Feminina C',group:'GRUPO 1',number:53,team1:'E / F',team2:'G / H',time:'09:30',court:1}
  ]};
const model={technicalPositions:(t,games)=>games.map((game,i)=>({matchIds:[game.id],sequence:i+1})),
  expand:plan=>plan.blocks.map(block=>({...block,kind:'groups'})),
  positionKey:item=>String(item.sequence),toPlan:(plan,tiles)=>({...plan,blocks:tiles}),assertPlan:()=>{}};
const engine={ScoreplacePhaseGridPlan:model,ScoreplaceMatchDay:{eventZone:()=> 'America/Sao_Paulo',
  dayTimeMs:(day,time)=>Date.parse(day+'T'+time+':00-03:00')},
  _schGradeEstimada:t=>({complete:true,slots:t.matches.map(game=>({matchId:game.id,
    iso:game.scheduledAt,court:game.court,durationMs:30*60000}))})};

const result=core.candidate(root(),matches(),registrations(),manifest,engine,'source');
assert.equal(result.schedule[0].game.officialGameNumber,31);
assert.equal(result.schedule[1].game.officialGameNumber,53);
assert.equal(result.schedule[1].game.id,game30.id,'número PDF não muda o ID técnico');
assert.equal(result.schedule[1].game.scheduledGameNumber,2);
assert.equal(result.schedule[1].game.scheduledAt,'2026-12-06T12:30:00.000Z');
assert.equal(core.assertAllowedGameChanges(matches(),result.games,manifest),true,
  'somente agenda e substituição declarada mudam');
const illicit=result.games.map(game=>structuredClone(game));
illicit[0].scoreP1=7;
assert.throws(()=>core.assertAllowedGameChanges(matches(),illicit,manifest),/campo esportivo fora da agenda: scoreP1/);
const changed=registrations();changed.docs[0].updateTime.nanoseconds++;
assert.notEqual(core.stateHash(root(),matches(),changed),core.stateHash(root(),matches(),registrations()));
const bad=matches();bad.docs[0].data().jogo.id='outro';
assert.throws(()=>core.candidate(root(),bad,registrations(),manifest,engine,'source'),/ID técnico divergente/);
assert.deepEqual(core.norm({missing:undefined,value:null}),{value:null});
assert.throws(()=>core.norm({value:NaN}),/não serializável/);
assert.throws(()=>core.norm([undefined]),/undefined em array/);
assert.throws(()=>core.slotsValid([game31,game30],[
  {matchId:game31.id,iso:'2026-12-06T12:00:00.000Z',court:'Quadra 1',durationMs:1800000},
  {matchId:game30.id,iso:'2026-12-06T12:00:00.000Z',court:'Quadra 1',durationMs:1800000}
],8),/colisão/);
console.log('✓ Reconciliação externa: número original, ID técnico, CAS e conflitos');
