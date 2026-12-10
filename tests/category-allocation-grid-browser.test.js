'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('@playwright/test');

(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage({viewport:{width:1280,height:900}});
    await page.setContent('<style>:root{--bg-card:#205d88;--bg-dark:#164467;--border-color:#90b4ce;--primary-color:#e8f2ff;--text-main:white;--text-muted:#d8e8f4}</style>'+
      '<input id="tourn-court-count" value="6"><div id="grid"></div>');
    await page.addStyleTag({path:path.resolve(__dirname,'../css/phase-grid-editor.css')});
    await page.evaluate(()=>{window.ScoreplacePhaseGridPlan={minutes(value){const [h,m]=value.split(':').map(Number);return h*60+m;}};});
    await page.addScriptTag({path:path.resolve(__dirname,'../js/views/phase-grid-editor.js')});
    await page.evaluate(()=>{
      window._getCreateFormCategoryData=()=>({combinedCategories:['Feminino B','Feminino BC']});
      window._estimatedGameDays=()=>['2026-12-19'];
      window._estimatedGameHoursState={mode:'organizer',saved:{days:[{day:'2026-12-19',startTime:'09:00',endTime:'19:00'}],categoryWindows:[],categoryCourts:[]},
        valuesByDay:{},categoryByKey:{['Feminino B\0'+'2026-12-19']:{category:'Feminino B',day:'2026-12-19',startTime:'09:00',endTime:'19:00'}},
        courtsByKey:{},globalStartBaseline:'09:00',globalEndBaseline:'19:00',locked:false};
      window._phaseCallOrderState={tiles:[1,2,3,4].map(groupNumber=>({category:'Feminino B',day:'2026-12-19',phaseIndex:0,
        kind:'groups',groupNumber,startTime:'09:00',duration:85,games:3,court:groupNumber})).concat([1,2,3,4].map(court=>({category:'Feminino B',
        day:'2026-12-19',phaseIndex:1,kind:'elimination',startTime:'10:25',duration:35,games:1,court})))};
      window._phaseGridSuggest=()=>({tiles:[]});
      window._renderEstimatedGameHours=()=>{};
      window.renderGrid=()=>{document.getElementById('grid').innerHTML=window._categoryAllocationGridHtml({categories:['Feminino B','Feminino BC'],
        days:['2026-12-19'],courtCount:6,state:window._estimatedGameHoursState});};
      window.renderGrid();
    });
    assert.equal(await page.locator('.category-grid-court-heads span').count(),6);
    const initial=await page.evaluate(()=>{const lane=document.querySelector('.category-grid-lane').getBoundingClientRect();
      const card=document.querySelector('.category-grid-position').getBoundingClientRect();return {lane:lane.width,card:card.width};});
    assert(Math.abs(initial.card/initial.lane-4/6)<0.002,'cartão ocupa quatro colunas e deixa duas visivelmente livres');
    assert.equal(await page.locator('.category-grid-court-count input').getAttribute('max'),'4');
    await page.evaluate(()=>{window._phaseCallOrderState=null;window._categoryGridAdd({dataset:{category:encodeURIComponent('Feminino BC')}});window.renderGrid();});
    assert.deepEqual(await page.evaluate(()=>[window._estimatedGameHoursState.courtsByKey['Feminino B\0'+'2026-12-19'],
      window._estimatedGameHoursState.courtsByKey['Feminino BC\0'+'2026-12-19']]),[[1,2,3],[4,5,6]]);
    const handle=page.locator('.category-grid-card').first().locator('.category-grid-resize');
    const box=await handle.boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();await page.mouse.move(box.x+box.width/2+100,box.y+box.height/2);await page.mouse.up();
    assert.deepEqual(await page.evaluate(()=>[window._estimatedGameHoursState.courtsByKey['Feminino B\0'+'2026-12-19'],
      window._estimatedGameHoursState.courtsByKey['Feminino BC\0'+'2026-12-19']]),[[1,2,3,4],[5,6]],
      'arrastar a lateral muda a divisão de 3+3 para 4+2');
    await page.evaluate(()=>{
      const lane=document.querySelector('.category-grid-lane'),rect=lane.getBoundingClientRect();
      window._categoryGridDrop({preventDefault(){},currentTarget:lane,target:lane,clientX:rect.left+rect.width*4.5/6,
        clientY:rect.top,dataTransfer:{getData(){return JSON.stringify({category:'Feminino BC',day:'2026-12-19'});}}});
      window.renderGrid();
    });
    assert.deepEqual(await page.evaluate(()=>window._estimatedGameHoursState.openingsByCategory['Feminino BC'].courts),[5,6]);
    const masculine=await page.locator('.category-grid-card[data-category="Feminino%20BC"]').locator('..').boundingBox();
    const laneAfter=await page.locator('.category-grid-lane').boundingBox();
    assert(Math.abs((masculine.x-laneAfter.x)/laneAfter.width-4/6)<0.01,'cartão solto na quinta coluna aparece nas quadras 5 e 6');
    console.log('✓ Chromium: seis colunas físicas, duas livres, limite de quatro e ajuste 3+3 → 4+2.');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
