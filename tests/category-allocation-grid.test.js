'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('js/views/phase-grid-editor.js','utf8');
const state={mode:'organizer',saved:{days:[{day:'2026-12-19',startTime:'09:00',endTime:'20:00'},{day:'2026-12-20',startTime:'09:00',endTime:'20:00'}],categoryWindows:[],categoryDistribution:[],categoryCourts:[],categoryOpenings:[{category:'A',day:'2026-12-19',startTime:'09:00',courts:[1]}]},valuesByDay:{},categoryByKey:{},courtsByKey:{},distributionByCategory:{},globalStartBaseline:'09:00',globalEndBaseline:'20:00',locked:false};
const window={ScoreplacePhaseGridPlan:{minutes(value){const [h,m]=String(value).split(':').map(Number);return h*60+m;}},_estimatedGameHoursState:state,
  _getCreateFormCategoryData(){return {combinedCategories:['A','B','C','D']};}};
const document={getElementById(id){return id==='tourn-court-count'?{value:'6'}:null;},addEventListener(){}};
vm.runInNewContext(source,{window,document,Date,Set,Array,Object,Number,String,Math,JSON,encodeURIComponent,decodeURIComponent});
let html=window._categoryAllocationGridHtml({categories:['A','B','C','D'],days:['2026-12-19','2026-12-20'],courtCount:6,state});
assert.match(html,/Grade de categorias/);assert.match(html,/category-grid-lane/);
assert.doesNotMatch(html,/Cruzar grupos exige/,'erro esportivo não ocupa a grade');
let refreshed=0;window._phaseGridSuggest=()=>{refreshed++;return {tiles:[]};};window._renderEstimatedGameHours=()=>{};window._estimatedGameDays=()=>['2026-12-19','2026-12-20'];
window._categoryGridAdd({dataset:{category:encodeURIComponent('A')}});
assert.equal(state.categoryByKey['A\0'+'2026-12-19'].startTime,'09:00');
assert.equal(state.categoryByKey['A\0'+'2026-12-19'].endTime,'20:00');
html=window._categoryAllocationGridHtml({categories:['A','B','C','D'],days:['2026-12-19','2026-12-20'],courtCount:6,state});
assert.match(html,/Quadra 6/);
assert.match(html,/style="top:0px;left:0%;width:100%;height:/,'09:00 aparece exatamente na primeira linha do dia');
state.courtsByKey['A\0'+'2026-12-19']=[1,2];
window._categoryGridMoveControl({dataset:{field:'day'},value:'2026-12-20',closest(){return {dataset:{category:encodeURIComponent('A'),day:'2026-12-19'},querySelector(){return {value:'09:00'};}};}});
assert.equal(state.categoryByKey['A\0'+'2026-12-19'],null);
assert.equal(state.categoryByKey['A\0'+'2026-12-20'].startTime,'09:00');
assert.deepEqual(state.courtsByKey['A\0'+'2026-12-20'],[1,2]);
assert.equal(state.courtsByKey['A\0'+'2026-12-19'],null);
assert.equal(state.openingsByCategory.A.day,'2026-12-20');
assert.equal(state.saved.categoryOpenings.length,1);
window._phaseCallOrderState={tiles:[{category:'A',day:'2026-12-20',startTime:'09:00',duration:45,games:2,court:1},{category:'A',day:'2026-12-20',startTime:'09:00',duration:45,games:2,court:2}]};
html=window._categoryAllocationGridHtml({categories:['A','B','C','D'],days:['2026-12-19','2026-12-20'],courtCount:6,state});
assert.match(html,/4 jogos · 2 quadras · 09:00–09:45/);
assert.ok(refreshed>=2);
['B','C','D'].forEach(category=>window._categoryGridAdd({dataset:{category:encodeURIComponent(category)}}));
const assigned=['B','C','D'].map(category=>state.courtsByKey[category+'\0'+'2026-12-19']);
assert.ok(assigned.every(courts=>courts && courts.length>=1));
const parallelState={mode:'organizer',saved:{days:[{day:'2026-12-19',startTime:'09:00',endTime:'20:00'}],categoryWindows:[],categoryCourts:[]},
  valuesByDay:{},categoryByKey:{},courtsByKey:{},distributionByCategory:{},globalStartBaseline:'09:00',globalEndBaseline:'20:00',locked:false};
for(const category of ['A','B','C','D']) parallelState.categoryByKey[category+'\0'+'2026-12-19']={category,day:'2026-12-19',startTime:'09:00',endTime:'20:00'};
window._estimatedGameHoursState=parallelState;
window._phaseCallOrderState=null;
let previewCourts=[];
window._phaseGridSuggest=()=>{
  const tiles=[];
  for(const category of ['A','B','C','D']){
    const courts=window._estimatedGameHoursState.courtsByKey[category+'\0'+'2026-12-19'] || [];
    previewCourts.push(...courts);
    for(const court of courts) tiles.push({category,day:'2026-12-19',startTime:'09:00',duration:35*Math.ceil(6/courts.length),games:Math.ceil(6/courts.length),court});
  }
  return {tiles};
};
const before=JSON.stringify(parallelState);
html=window._categoryAllocationGridHtml({categories:['A','B','C','D'],days:['2026-12-19'],courtCount:6,state:parallelState});
assert.equal(JSON.stringify(parallelState),before,'prévia não altera a agenda salva');
assert.deepEqual([...new Set(previewCourts)].sort(),[1,2,3,4,5,6]);
assert.match(html,/6 jogos · 2 quadras · 09:00–10:45/);
assert.match(html,/6 jogos · 1 quadra · 09:00–12:30/);
assert.doesNotMatch(html,/Término a calcular/);
assert.equal((html.match(/style="top:0px;left:\d+%;width:25%;height:/g)||[]).length,4,'quatro categorias às 09:00 ficam lado a lado');
window._phaseCallOrderState={tiles:[{category:'A',day:'2026-12-19',startTime:'09:00',duration:75,court:1}]};
window._categoryGridAfterControl({value:'A',closest(){return {dataset:{category:encodeURIComponent('B'),day:'2026-12-19'}};}});
assert.equal(parallelState.categoryByKey['B\0'+'2026-12-19'].startTime,'10:45');
assert.equal(parallelState.timingOrders[0].boundary,'after_end');
assert.equal(parallelState.timingOrders[0].before,'A');
window._phaseCallOrderState={tiles:[
  {category:'A',day:'2026-12-19',startTime:'09:00',duration:75,court:1},
  {category:'B',day:'2026-12-19',startTime:'10:45',duration:45,court:2},
  {category:'C',day:'2026-12-19',startTime:'09:00',duration:45,court:3},
  {category:'D',day:'2026-12-19',startTime:'09:00',duration:45,court:4}
]};
html=window._categoryAllocationGridHtml({categories:['A','B','C','D'],days:['2026-12-19'],courtCount:6,state:parallelState});
assert.match(html,/style="top:168px;left:0%;width:100%;height:/,'bloco depois do término ocupa toda a largura');
window._phaseGridSuggest=()=>({tiles:[{category:'A',day:'2026-12-19',startTime:'09:00',duration:60,court:1},
  {category:'B',day:'2026-12-19',startTime:parallelState.categoryByKey['B\0'+'2026-12-19'].startTime,duration:30,court:2}]});
window._categoryGridRefresh();
assert.equal(parallelState.categoryByKey['B\0'+'2026-12-19'].startTime,'10:00','recalcula o início após a duração da anterior mudar');
parallelState.categoryByKey['B\0'+'2026-12-19'].startTime='09:00';
parallelState.timingOrders=[];
const oneCourtState=JSON.parse(JSON.stringify(parallelState));
window._estimatedGameHoursState=oneCourtState;
window._phaseCallOrderState=null;
window._phaseGridSuggest=()=>({error:'Cruzar grupos exige classificatória em grupos com rodízio.'});
html=window._categoryAllocationGridHtml({categories:['A','B','C','D'],days:['2026-12-19'],courtCount:2,state:oneCourtState});
assert.match(html,/4 categorias começam às 09:00/,'excesso de categorias não muda horário nem sobrepõe quadras');
assert.doesNotMatch(html,/Cruzar grupos exige/,'falha de formato fica fora dos cartões');
assert.match(html,/Início 09:00/,'sem projeção, não inventa duração');
window._estimatedGameHoursState=parallelState;
let droppedTime;
window._categoryGridRefresh=()=>{droppedTime=parallelState.categoryByKey['A\0'+'2026-12-19'].startTime;};
function drop(clientY,target,category='A'){window._categoryGridDrop({preventDefault(){},currentTarget:{dataset:{day:'2026-12-19'},getBoundingClientRect(){return {top:100};}},target,clientY,dataTransfer:{getData(){return JSON.stringify({category,day:'2026-12-19'});}}});}
drop(143.2,{closest(){return null;}});
assert.equal(droppedTime,'09:27','fora do raio magnético, conserva o minuto escolhido');
drop(111.2,{closest(){return null;}});
assert.equal(droppedTime,'09:00','próximo ao início do dia, atrai para 09:00');
drop(120,{closest(){return {dataset:{time:'09:00'}};}});
assert.equal(droppedTime,'09:00','drop no marcador 09:00 conserva exatamente 09:00');
window._categoryGridDragTiles=[{category:'A',day:'2026-12-19',startTime:'09:00',duration:75,court:1}];
drop(213.6,{closest(){return null;}},'B');
assert.equal(parallelState.categoryByKey['B\0'+'2026-12-19'].startTime,'10:15','perto do fim atrai para depois da categoria');
assert.equal(parallelState.timingOrders[0].boundary,'after_end','a ordem magnética persiste');
drop(111.2,{closest(){return null;}},'B');
assert.equal(parallelState.categoryByKey['B\0'+'2026-12-19'].startTime,'09:00','perto do início alinha categorias');
assert.equal(parallelState.timingOrders.length,0,'alinhamento substitui ordem posterior');
const reservedState=JSON.parse(JSON.stringify(parallelState));
reservedState.categoryByKey['C\0'+'2026-12-19']=null;reservedState.categoryByKey['D\0'+'2026-12-19']=null;
reservedState.courtsByKey={['A\0'+'2026-12-19']:[1,2],['B\0'+'2026-12-19']:null};
window._estimatedGameHoursState=reservedState;
html=window._categoryAllocationGridHtml({categories:['A','B','C','D'],days:['2026-12-19'],courtCount:2,state:reservedState});
assert.match(html,/deixam 1 categoria sem quadra livre/,'quadras fixadas não deixam a outra categoria usar todas implicitamente');
window._estimatedGameHoursState=parallelState;
let drawWarning;
window._findTournamentById=()=>({id:'tour-draft',currentPhaseIndex:0,editorDraftV1:{issues:['group_cross_incomplete']}});
window.showAlertDialog=(...args)=>{drawWarning=args;};
assert.equal(window._openMonarchPreDrawReview('tour-draft'),false);
assert.match(drawWarning[1],/classificatória em duplas com rodízio/);
const historical=JSON.parse(JSON.stringify(parallelState));historical.locked=true;
window._estimatedGameHoursState=historical;
html=window._categoryAllocationGridHtml({categories:['A','B','C','D'],days:['2026-12-19'],courtCount:6,state:historical});
assert.match(html,/data-field="afterCategory"[^>]*disabled/,'agenda já sorteada não oferece ordem editável');
const historicalBefore=JSON.stringify(historical);
drop(213.6,{closest(){return null;}},'B');
assert.equal(JSON.stringify(historical),historicalBefore,'arrasto não altera agenda histórica bloqueada');
console.log('Grade de categorias: dias, arrasto/controle, duração e dados preservados');
