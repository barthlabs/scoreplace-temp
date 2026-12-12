'use strict';
const assert = require('node:assert/strict');
const { window:W, load } = require('./headless');
load('bracket-logic.js');
const categories = ['Categoria A','Categoria B'];
const athletes = Object.fromEntries(categories.map(cat => [cat,
  Array.from({length:24}, (_,i) => cat + ' Atleta ' + (i+1))]));
const official = Object.fromEntries(categories.map(cat => [cat,
  Array.from({length:6}, (_,i) => athletes[cat].slice(i*4,i*4+4).reverse())]));
const t = { id:'cult-new-tournament', name:'Cult', format:'Fase de Grupos + Eliminatórias',
  participants:categories.flatMap(cat => athletes[cat].map(name => ({name,displayName:name,category:cat}))),
  officialGroupsByCategory:official, rounds:[], matches:[], equilibrado:false };
W._computeStandings = (_t, cat) => athletes[cat].map(name => ({name}));
for (const cat of categories) W._generateReiRainhaRoundForPlayers(t, cat, 1, {ts:1,rnd:() => .5});
const groups = t.rounds.flatMap(round => round.monarchGroups || []);
assert.equal(groups.length, 12, '48 atletas em 2 categorias formam 12 grupos');
for (const cat of categories) {
  const drawn = groups.filter(group => group.matches[0].category === cat);
  assert.equal(drawn.length, 6);
  assert.deepEqual(drawn.map(group => Array.from(group.players || [])), official[cat],
    'a ordem oficial é aplicada pelo formato, sem ID específico do Camis');
}
const secondOrder = official['Categoria A'].map(group => group.slice().reverse());
const other = { ...t, id:'second-tournament', rounds:[], matches:[],
  officialGroupsByCategory:{ 'Categoria A':secondOrder } };
W._generateReiRainhaRoundForPlayers(other, 'Categoria A', 1, {ts:1,rnd:() => .5});
assert.deepEqual(other.rounds.flatMap(round => round.monarchGroups || []).map(group => Array.from(group.players || [])),
  secondOrder, 'outro torneio usa apenas a sua própria ordem oficial');
assert.deepEqual(groups.filter(group => group.matches[0].category === 'Categoria A')
  .map(group => Array.from(group.players || [])), official['Categoria A'],
  'gerar outro torneio não altera os grupos do primeiro');
const invalid = { ...t, rounds:[], matches:[], officialGroupsByCategory:{ ...official,
  'Categoria A':official['Categoria A'].slice(1) } };
assert.throws(() => W._generateReiRainhaRoundForPlayers(invalid, 'Categoria A', 1, {ts:1,rnd:() => .5}),
  /officialGroupsByCategory do torneio cult-new-tournament.*divergem das inscrições/,
  'um elenco oficial divergente é bloqueado com a origem do erro');
const formed={...t,rounds:[],matches:[],officialGroupNamesByCategory:{'Categoria A':Array.from({length:6},(_,i)=>'Grupo '+(i+1))},fmt2:{eliminatoria:{openingGroupSource:'formed'}}};
W._generateReiRainhaRoundForPlayers(formed,'Categoria A',1,{ts:1,rnd:() => .5});
assert.equal(formed.rounds.flatMap(round=>round.monarchGroups || [])[0].name,'R1 Grupo 1');
assert.deepEqual(formed.rounds.flatMap(round=>round.monarchGroups || []).map(group=>Array.from(group.players || [])),official['Categoria A'],
  'a escolha grupos formados preserva os integrantes oficiais');
const sequence=seed=>{const next={...formed,rounds:[],matches:[]};W._generateReiRainhaRoundForPlayers(next,'Categoria A',1,{ts:1,rnd:()=>seed});return Array.from(next.rounds.flatMap(round=>round.monarchGroups || [])[0].matches,m=>[m.p1,m.p2]);};
assert.deepEqual(sequence(.1),sequence(.9),'a fonte aleatória não muda a ordem dos confrontos em grupos formados');
const structured={...formed,rounds:[],matches:[],fmt2:{eliminatoria:{openingGroupSource:'formed',openingMatchOrderMode:'structured',openingMatchOrder:[2,0,1]}}};
W._generateReiRainhaRoundForPlayers(structured,'Categoria A',1,{ts:1,rnd:()=>0});
assert.deepEqual(Array.from(structured.rounds.flatMap(round=>round.monarchGroups||[])[0].matches,m=>m.p1),
  [official['Categoria A'][0][0]+' / '+official['Categoria A'][0][3],
    official['Categoria A'][0][0]+' / '+official['Categoria A'][0][1],
    official['Categoria A'][0][0]+' / '+official['Categoria A'][0][2]],
  'a ordem estruturada persiste mesmo com fonte aleatória disponível');
const freeSequence=seed=>{const next={...formed,rounds:[],matches:[],fmt2:{eliminatoria:{openingGroupSource:'formed',openingMatchOrderMode:'free'}}};
  W._generateReiRainhaRoundForPlayers(next,'Categoria A',1,{ts:1,rnd:()=>seed});
  return Array.from(next.rounds.flatMap(round=>round.monarchGroups||[])[0].matches,m=>m.p1);};
assert.notDeepEqual(freeSequence(0),freeSequence(.9),'sorteio livre muda a sequência sem redistribuir os atletas');
assert.deepEqual(new Set(freeSequence(0)),new Set(sequence(.1).map(pair=>pair[0])),
  'sorteio livre conserva os três confrontos possíveis');
const firstGroup=official['Categoria A'][0];
assert.deepEqual(sequence(.1),[
  [firstGroup[0]+' / '+firstGroup[1],firstGroup[2]+' / '+firstGroup[3]],
  [firstGroup[0]+' / '+firstGroup[2],firstGroup[1]+' / '+firstGroup[3]],
  [firstGroup[0]+' / '+firstGroup[3],firstGroup[1]+' / '+firstGroup[2]]
],'J1/J2 × J3/J4; J1/J3 × J2/J4; J1/J4 × J2/J3');
assert.throws(()=>W._generateReiRainhaRoundForPlayers({...formed,rounds:[],matches:[],officialGroupsByCategory:{}},'Categoria A',1,{ts:1,rnd:() => .5}),
  /Cadastre os grupos oficiais da categoria Categoria A/,
  'grupos formados não caem silenciosamente em sorteio quando o elenco falta');
const quartet=['Ana','Bea','Cris','Duda'];
const expectedPartners=['Ana / Bea','Ana / Cris','Ana / Duda'];
const base=W._buildMonarchGroup({roundNum:1,roundIndex:0,gi:0,players:quartet,category:'Categoria A',ts:1});
assert.deepEqual(Array.from(base.matches,m=>m.p1),expectedPartners,'sem rnd mantém a ordem histórica');
const shuffled=W._buildMonarchGroup({roundNum:1,roundIndex:0,gi:0,players:quartet,
  category:'Categoria A',ts:1,groupName:'Grupo 1',rnd:()=>0});
assert.deepEqual(Array.from(shuffled.players),quartet,'o sorteio não altera integrantes');
assert.deepEqual(new Set(Array.from(shuffled.matches,m=>m.p1)),new Set(expectedPartners),'cada parceria acontece uma vez');
assert.notDeepEqual(Array.from(shuffled.matches,m=>m.p1),Array.from(base.matches,m=>m.p1),'ordem dos confrontos muda');
assert.equal(shuffled.name,'R1 Grupo 1');
assert.deepEqual(Array.from(shuffled.matches,m=>m.label),[1,2,3].map(n=>'R1 Grupo 1 • Jogo '+n+' (Categoria A)'));
assert.deepEqual(Array.from(shuffled.matches,m=>m.id.match(/-([0-2])-Categoria_A-/)?.[1]),['0','1','2']);
const draw={...t,rounds:[],matches:[],fmt2:{eliminatoria:{openingGroupSource:'draw'}}};
W._generateReiRainhaRoundForPlayers(draw,'Categoria A',1,{ts:1,rnd:() => .5});
assert.notDeepEqual(draw.rounds.flatMap(round=>round.monarchGroups || []).map(group=>Array.from(group.players || [])),official['Categoria A'],
  'sortear grupos ignora um elenco oficial antigo');
console.log('✓ Rei/Rainha reutiliza grupos oficiais em torneio de 48 atletas e 2 categorias');
