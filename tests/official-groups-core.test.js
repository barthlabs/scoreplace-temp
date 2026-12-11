'use strict';
const assert=require('node:assert/strict');
const core=require('../functions/vendor/official-groups-core');
const slots=require('../functions/vendor/participant-slot-core');
const drawn=require('../functions/vendor/has-drawn-bracket');
const autodraw=require('../functions-autodraw/draw-core').hasDrawnBracket;
for(const key of ['matches','rounds','groups'])for(const count of [0,1]){
  const t={[key]:count?[{}]:[]};assert.equal(drawn(t),autodraw(t),key+count);
}
const source={officialGroupsByCategory:{A:[{players:['Ana','Bia','Cris','Dora']}],B:[{players:['Eva','Fabi','Gabi','Hana']}]},
  camisOfficialGroups:{A:[{players:['Ana','Bia','Cris','Dora']}],B:[{players:['Eva','Fabi','Gabi','Hana']}]},
  officialGroupNamesByCategory:{A:['Grupo 1'],B:['Grupo 2']},participants:[
    ...['Ana','Bia','Cris','Dora'].map(name=>({name,category:'A'})),
    ...['Eva','Fabi','Gabi','Hana'].map(name=>({name,category:'B'}))]};
const replaced=core.replacement(source,'A','Ana','Nova',{groupIndex:0,slotIndex:0}).patch;
assert.equal(replaced.officialGroupsByCategory.A[0].players[0],'Nova');
assert.equal(replaced.camisOfficialGroups.A[0].players[0],'Nova');
assert.equal(source.officialGroupsByCategory.A[0].players[0],'Ana');
assert.deepEqual(replaced.officialGroupsByCategory.B,source.officialGroupsByCategory.B);
assert.throws(()=>core.replacement(source,'A','Ana','Bia'),/existe/);
assert.throws(()=>core.replacement(source,'A','Ana','Nova',{groupIndex:0,slotIndex:1}),/posição/);
assert.throws(()=>core.current({...source,camisOfficialGroups:{A:[['X']]}}),/divergem/);
const saved=core.saveCategory(source,'B',core.current(source).B,['Grupo 2'],
  [['Hana','Gabi','Fabi','Eva']],['Grupo Novo']);
assert.equal(saved.officialGroupsByCategory.B[0].players[0],'Hana');
assert.equal(saved.officialGroupsByCategory.A[0].players[0],'Ana');
assert.throws(()=>core.saveCategory(source,'A',[['Outra']],['Grupo 1'],source.officialGroupsByCategory.A,['Grupo 1']),/mudaram/);
const historical={...source,officialGroupsByCategory:{A:[['Ana','Bia','Cris','Dora']]},camisOfficialGroups:null};
assert.deepEqual(core.current(historical).A[0],['Ana','Bia','Cris','Dora']);
assert.throws(()=>core.replacement(historical,'A','Ana','Nova'),/somente leitura/);
assert.throws(()=>core.saveCategory(historical,'A',[['Ana','Bia','Cris','Dora']],['Grupo 1'],[['Ana','Bia','Cris','Dora']],['Grupo 1']),/somente leitura/);
const change={from:{uid:'old'},to:{manualParticipantId:'new'},oldName:'Ana',newName:'Nova',category:'A',categoryId:'A'};
const group={category:'A',players:['Ana','Bia'],playersUids:['old',null],playersSlotIds:['uid:old','manual:other']};
const patched=slots.patchTree(group,change);
assert.deepEqual(patched.players,['Nova','Bia']);
assert.deepEqual(patched.playersUids,[null,null]);
assert.deepEqual(patched.playersSlotIds,['manual:new','manual:other']);
console.log('✓ mapas oficiais, concorrência por categoria e IDs posicionais');
