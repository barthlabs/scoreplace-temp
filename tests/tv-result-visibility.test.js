'use strict';
const assert=require('node:assert/strict');
const policy=require('../js/domain/tv-result-visibility');
const historical='tour_1795032904592_b767e74d477070775d1086045c6bfe12';
const hidden={version:1,hidden:[{phaseIndex:0,category:'Fem C'}]};
assert.deepEqual(policy.normalize(hidden),hidden);
for(const id of ['tour_1790000000000_0123456789abcdef0123456789abcdef','tour_1790000000001_0123456789abcdef0123456789abcdef']){
 const resolved=policy.effective({id,tvResultVisibility:hidden},true);
 assert.equal(policy.visible(resolved,{category:'Fem C'}),false,'fase ausente vale zero');
 assert.equal(policy.visible(resolved,{phaseIndex:1,category:'Fem C'}),true);
 assert.equal(policy.visible(resolved,{phaseIndex:0,category:'fem C'}),true,'categoria é exata');
 assert.equal(policy.visible(resolved,{phaseIndex:0,category:'Fem C nova'}),true,'filtro órfão não oculta renomeada');
}
assert.equal(policy.visible(policy.effective({id:historical},true),{category:'Fem C'}),false);
assert.equal(policy.visible(policy.effective({id:historical},false),{category:'Fem C'}),true);
assert.equal(policy.visible(policy.effective({id:historical,tvResultVisibility:policy.empty()},true),{category:'Fem C'}),true);
for(const input of [null,undefined,[],{}, {version:1,hidden:[{phaseIndex:12,category:'A'}]},
 {version:1,hidden:[{phaseIndex:0,category:'A'},{phaseIndex:0,category:'A'}]},
 {version:1,hidden:[{phaseIndex:0,category:' A'}]}]){
 assert.throws(()=>policy.normalize(input));
 assert.equal(policy.visible(policy.effective({id:historical,tvResultVisibility:input},true),{category:'Fem C'}),false,'inválido falha fechado');
}
console.log('PASS seleção editorial da TV: dois IDs, legado, fase, categoria e inválido.');
