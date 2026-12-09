'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('js/views/create-tournament.js','utf8');
const start=source.indexOf('function _ensureEstimatedBaselines('),end=source.indexOf('function setupCreateTournamentModal()',start);
const nodes={
  'tourn-start-date':{value:'2026-12-19'},'tourn-end-date':{value:'2026-12-19'},
  'tourn-start-time':{value:'08:00'},'tourn-end-time':{value:'20:00'},
  'estimated-games-window-days':{innerHTML:'',insertAdjacentHTML(){}}
};
let recalcs=0;
const window={_getCreateFormCategoryData(){return {combinedCategories:['A']};},_f2RecalcRoundsFromWindow(){recalcs++;},_recalcDuration(){}};
vm.runInNewContext(source.slice(start,end),{window,document:{getElementById(id){return nodes[id] || null;}},Date,Set,Object,Array,String,Number,Math,JSON});
window._estimatedGameHoursState={saved:{mode:'organizer',days:[{day:'2026-12-19',startTime:'08:00',endTime:'20:00'}],categoryWindows:[{category:'A',day:'2026-12-19',startTime:'08:00',endTime:'20:00'}]},valuesByDay:{},categoryByKey:{},distributionByCategory:{},globalStartBaseline:'08:00',globalEndBaseline:'20:00',mode:'organizer',touched:false,locked:false};
nodes['tourn-start-time'].value='09:00';
assert.equal(window._estimatedGameHoursState.touched,false,'digitação não altera agenda antes de change');
window._confirmTournamentWindowChange('startTime');
assert.equal(window._readEstimatedGameHours().categoryWindows[0].startTime,'09:00');
assert.equal(window._readEstimatedGameHours().days[0].startTime,'09:00');
nodes['tourn-start-time'].value='10:00';window._confirmTournamentWindowChange('startTime');
assert.equal(window._readEstimatedGameHours().categoryWindows[0].startTime,'10:00');
nodes['tourn-end-time'].value='21:00';window._confirmTournamentWindowChange('endTime');
assert.equal(window._readEstimatedGameHours().categoryWindows[0].endTime,'21:00');
assert.ok(recalcs>=3);
const originalZone=process.env.TZ;
for(const zone of ['America/Sao_Paulo','Europe/Athens']){
  process.env.TZ=zone;nodes['tourn-end-date'].value='2026-12-19';window._addSuggestedDay();
  assert.equal(nodes['tourn-end-date'].value,'2026-12-20');
}
process.env.TZ=originalZone;
nodes['tourn-start-time'].value='';
window._estimatedGameHoursState={saved:null,valuesByDay:{},categoryByKey:{},globalStartBaseline:'',globalEndBaseline:'23:59',mode:'organizer',touched:true,locked:false};
assert.match(window._readEstimatedGameHours().error,/horário final|horário geral|horário/i,'início vazio não é gravado como dia válido');
console.log('Mudança geral desloca janelas vinculadas e soma dia corretamente em dois fusos');
