'use strict';
const assert = require('assert');
const { window: W, load } = require('./headless.js');
load('format2.js');
const normalize = W.FORMAT2.normalize;
for (const cfg of [
  {disputa:'individual',classifAtiva:true,teamCompetition:{enabled:false}},
  {disputa:'dupla',parceria:'fixa',classifAtiva:false,eliminatoria:{openReiRainha:true}}
]) {
  const input = {...cfg,tieResolution:'referee_draw'};
  const first = normalize(input);
  assert.equal(first.tieResolution,'referee_draw');
  const second = normalize(JSON.parse(JSON.stringify(first)));
  assert.equal(second.tieResolution,'referee_draw');
}
for (const cfg of [
  {disputa:'dupla',parceria:'fixa',classifAtiva:true},
  {disputa:'individual',classifAtiva:true,teamCompetition:{enabled:true}}
]) {
  assert.doesNotThrow(()=>normalize({...cfg,tieResolution:'referee_draw'}),
    'documento incompatível ainda precisa abrir para correção');
  assert.equal(normalize({...cfg,tieResolution:'referee_draw'}).tieResolution,'referee_draw',
    'a leitura não altera silenciosamente a regra persistida');
}
console.log('✓ roundtrip do modo de sorteio presencial no configurador');
