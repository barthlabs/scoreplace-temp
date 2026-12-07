'use strict';
const assert=require('node:assert/strict');
const core=require('../js/views/super-eight-core.js');
const draw=require('../functions-autodraw/draw-core.js');
const letters='ABCDEFGH'.split('');
const annex=[
 ['AH/BD','CG/EF'],['BH/CE','AD/FG'],['CH/DF','BE/AG'],
 ['DH/EG','CF/AB'],['EH/AF','DG/BC'],['FH/BG','AE/CD'],['GH/AC','BF/DE']
];
for(const rounds of [5,7]){
 const actual=core.buildFixedEightTable(letters,rounds).rounds.map(round=>round.map(game=>game.map(team=>team.join('')).join('/')));
 assert.deepEqual(actual,annex.slice(0,rounds),'ordem de rodadas, jogos, duplas e lados deve reproduzir o Anexo I');
 const partners=Object.fromEntries(letters.map(x=>[x,new Set()]));
 const opponents=Object.fromEntries(letters.map(x=>[x,{}]));
 core.buildFixedEightTable(letters,rounds).rounds.flat().forEach(([left,right])=>{
  for(const team of [left,right]){partners[team[0]].add(team[1]);partners[team[1]].add(team[0]);}
  left.forEach(a=>right.forEach(b=>{opponents[a][b]=(opponents[a][b]||0)+1;opponents[b][a]=(opponents[b][a]||0)+1;}));
 });
 letters.forEach(a=>{
  assert.equal(partners[a].size,rounds);
  assert.equal(Object.keys(opponents[a]).length,7);
  assert(Math.max(...Object.values(opponents[a]))<=2,
   'cada atleta enfrenta a mesma pessoa no máximo duas vezes em '+rounds+' rodadas');
  if(rounds===7) assert(Object.values(opponents[a]).every(n=>n===2));
 });
}
for (const rounds of [1,2,3,4,6]) assert.throws(()=>core.buildFixedEightTable(letters,rounds),/cinco ou sete/);
for(const rounds of [5,7]){
 const pool=letters.map(letter=>({uid:'uid-'+letter,displayName:letter}));
 const generated=draw._window._phasesEngine.genGroupsFromPool(pool,{
  gruposCount:1, groupFormation:{mode:'count',value:1},
  classification:{partnerRotation:'unique_8',rotationRounds:rounds,rotationTable:'fixed_eight_ah'}
 },'moveer-integration');
 assert.equal(generated.matches.length,rounds*2);
 const byName=Object.fromEntries(generated.groups[0].superEightLetters.map(entry=>[entry.name,entry.letter]));
 const actual=Array.from({length:rounds},(_,index)=>generated.matches.filter(match=>match.round===index+1)
  .map(match=>match.team1.map(name=>byName[name]).join('')+'/'+match.team2.map(name=>byName[name]).join('')));
 assert.deepEqual(actual,annex.slice(0,rounds),'o motor de fases deve materializar o Anexo I na ordem correta');
 const encounters=new Map();
 for(const match of generated.matches) for(const a of match.team1Uids) for(const b of match.team2Uids){
  const pair=[a,b].sort().join('|');
  encounters.set(pair,(encounters.get(pair)||0)+1);
 }
 assert(Math.max(...encounters.values())<=2,
  'o sorteio materializado respeita o máximo de dois encontros por adversário');
}
console.log('PASS MOVEER rodízio: Anexo I exato, 5/7 parceiros distintos e adversários.');
