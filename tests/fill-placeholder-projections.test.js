'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('js/firebase-db.js','utf8');
const start = source.indexOf('  _mergePlaceholderReservationsIntoRoster(tournament) {');
const end = source.indexOf('  // Sair da lista de espera',start);
assert(start > 0 && end > start);
const fragment = source.slice(start,end).trim().replace(/,\s*$/, '');
const reader = vm.runInNewContext('({' + fragment + '})');
const t = { participants:[
  {manualParticipantId:'id-1',name:'Jogador 05',isPlaceholder:true,categoryId:'a',category:'Azul'}
], placeholderReservations:[
  {manualParticipantId:'id-1',name:'Jogador 05',isPlaceholder:true,categoryId:'a',category:'Azul'},
  {manualParticipantId:'id-2',name:'Jogador 05',isPlaceholder:true,categoryId:'b',category:'Branca',categories:['Branca'],genericPlaceholderReservation:false},
  {manualParticipantId:'id-3',name:'Jogador 06',isPlaceholder:true,genericPlaceholderReservation:true}
] };
reader._mergePlaceholderReservationsIntoRoster(t);
assert.equal(t.participants.length,3,'IDs diferentes com o mesmo nome são reservas diferentes');
assert.equal(t.participants[1].categoryId,'b');
assert.equal(t.participants[1].category,'Branca');
assert.equal(t.participants[1].genericPlaceholderReservation,false);
assert.equal(t.participants[2].genericPlaceholderReservation,true);
reader._mergePlaceholderReservationsIntoRoster(t);
assert.equal(t.participants.length,3,'reabrir o torneio não duplica reservas');
const server = fs.readFileSync('functions/index.js','utf8');
assert(/const categoryId = String\(entry\.categoryId \|\| ''\)\.trim\(\)/.test(server));
assert(/genericPlaceholderReservation: !categoryId/.test(server));
assert(/category:categoryLabel/.test(server));
console.log('✓ projeção cliente: categoria, identidade e reabertura sem duplicatas');
