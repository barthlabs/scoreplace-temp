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
    await page.evaluate(()=>{window.ScoreplacePhaseGridPlan={minutes(value){const [h,m]=value.split(':').map(Number);return h*60+m;},
      gameStarts(tile){const at=this.minutes(tile.startTime);return tile.games===3?[at,at+35,at+60]:[at];},groupLabel(tile){return String(tile.groupNumber);}};});
    await page.addScriptTag({path:path.resolve(__dirname,'../js/views/phase-grid-editor.js')});
    await page.evaluate(()=>{
      window._getCreateFormCategoryData=()=>({combinedCategories:['Feminino B','Feminino BC']});
      window._estimatedGameDays=()=>['2026-12-19'];
      window._estimatedGameHoursState={mode:'organizer',saved:{days:[{day:'2026-12-19',startTime:'09:00',endTime:'19:00'}],categoryWindows:[],categoryCourts:[]},
        valuesByDay:{},categoryByKey:{['Feminino B\0'+'2026-12-19']:{category:'Feminino B',day:'2026-12-19',startTime:'09:00',endTime:'19:00'}},
        courtsByKey:{},globalStartBaseline:'09:00',globalEndBaseline:'19:00',locked:false};
      window._phaseCallOrderState={tiles:[1,2,3,4].map(groupNumber=>({category:'Feminino B',day:'2026-12-19',phaseIndex:0,
        kind:'groups',groupNumber,startTime:'09:00',duration:85,games:3,court:groupNumber})).concat([1,2,3,4].map((_,index)=>({category:'Feminino B',
        day:'2026-12-19',phaseIndex:1,kind:'elimination',startTime:index<2?'10:25':'11:00',duration:35,games:1,court:index%2+1,
        display:{stage:index<2?'Semifinal':index===2?'Final':'3º lugar'}})))};
      window._phaseGridSuggest=()=>({tiles:[]});
      window._renderEstimatedGameHours=()=>{};
      window.renderGrid=()=>{document.getElementById('grid').innerHTML=window._categoryAllocationGridHtml({categories:['Feminino B','Feminino BC'],
        days:['2026-12-19'],courtCount:6,state:window._estimatedGameHoursState});};
      window.renderGrid();
    });
    assert.equal(await page.locator('.category-grid-court-heads span').count(),6);
    assert.equal(await page.locator('.category-grid-scheduled-panel').evaluate(node=>node.open),false,
      'os cartões de ajustes começam recolhidos para deixar as quadras visíveis');
    assert.equal(await page.locator('.category-grid-lane .category-grid-block').count(),3,
      'abertura, semifinais e decisões aparecem em blocos legíveis');
    assert.equal(await page.locator('.category-grid-block-elimination').count(),2);
    assert.deepEqual(await page.locator('.category-grid-block-elimination').evaluateAll(nodes=>
      nodes.map(node=>Number(node.dataset.court))),[1,1],
    'semifinais e decisões usam apenas as quadras 1 e 2');
    assert.equal(await page.locator('.category-grid-block').first().getAttribute('draggable'),'true',
      'o bloco inteiro é arrastável');
    assert.equal(await page.locator('.category-grid-block-remove').count(),3,'o X aparece no próprio bloco');
    assert.match(await page.locator('.category-grid-phase-elimination').textContent(),/Eliminatória · 4 jogos/);
    assert.equal(await page.locator('.category-grid-court-count input').getAttribute('max'),'4');
    await page.evaluate(()=>{window._phaseCallOrderState=null;window._categoryGridAdd({dataset:{category:encodeURIComponent('Feminino BC')}});window.renderGrid();});
    assert.equal(await page.locator('.category-grid-scheduled-panel').evaluate(node=>node.open),false,
      'incluir outra categoria não cobre a grade com cartões altos');
    assert.deepEqual(await page.evaluate(()=>[window._estimatedGameHoursState.courtsByKey['Feminino B\0'+'2026-12-19'],
      window._estimatedGameHoursState.courtsByKey['Feminino BC\0'+'2026-12-19']]),[[1,2,3],[4,5,6]]);
    await page.locator('.category-grid-scheduled-panel > summary').click();
    const handle=page.locator('.category-grid-card').first().locator('.category-grid-resize');
    const box=await handle.boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();await page.mouse.move(box.x+box.width/2+100,box.y+box.height/2);await page.mouse.up();
    assert.deepEqual(await page.evaluate(()=>[window._estimatedGameHoursState.courtsByKey['Feminino B\0'+'2026-12-19'],
      window._estimatedGameHoursState.courtsByKey['Feminino BC\0'+'2026-12-19']]),[[1,2,3,4],[5,6]],
      'arrastar a lateral muda a divisão de 3+3 para 4+2');
    assert.equal(await page.locator('.category-grid-scheduled-panel').evaluate(node=>node.open),true,
      'os ajustes permanecem abertos após atualização da grade');
    await page.locator('.category-grid-scheduled-panel > summary').click();
    await page.evaluate(()=>{
      const lane=document.querySelector('.category-grid-lane'),rect=lane.getBoundingClientRect();
      window._categoryGridDrop({preventDefault(){},currentTarget:lane,target:lane,clientX:rect.left+rect.width*4.5/6,
        clientY:rect.top,dataTransfer:{getData(){return JSON.stringify({category:'Feminino BC',day:'2026-12-19'});}}});
      window.renderGrid();
    });
    assert.deepEqual(await page.evaluate(()=>window._estimatedGameHoursState.openingsByCategory['Feminino BC'].courts),[5,6]);
    assert.deepEqual(await page.evaluate(()=>window._estimatedGameHoursState.courtsByKey['Feminino BC\0'+'2026-12-19']),[5,6],
      'as quadras escolhidas valem para todos os jogos da categoria, não só a abertura');
    await page.evaluate(()=>{
      window._phaseCallOrderState={tiles:[5,6].map((court,index)=>({category:'Feminino BC',day:'2026-12-19',phaseIndex:0,
        kind:'groups',groupNumber:index+1,startTime:'09:00',duration:85,games:3,court}))};window.renderGrid();
    });
    const masculine=await page.locator('.category-grid-block[data-category="Feminino%20BC"][data-court="5"]').first().boundingBox();
    const laneAfter=await page.locator('.category-grid-lane').first().boundingBox();
    assert(Math.abs((masculine.x-laneAfter.x)/laneAfter.width-4/6)<0.01,'jogo solto na quinta coluna aparece na quadra 5');
    await page.locator('.category-grid-block[data-category="Feminino%20BC"] .category-grid-block-remove').click();
    await page.evaluate(()=>window.renderGrid());
    assert.equal(await page.locator('.category-grid-block[data-category="Feminino%20BC"]').count(),0,
      'o X retira os blocos da categoria da grade');
    await page.evaluate(()=>{window._phaseCallOrderState={tiles:[{category:'Feminino B',day:'2026-12-19',phaseIndex:0,
      kind:'groups',groupNumber:1,startTime:'09:00',duration:85,games:3,court:1}]};window.renderGrid();});
    await page.locator('.category-grid-block[data-category="Feminino%20B"] .category-grid-block-remove').click();
    await page.evaluate(()=>{window._phaseCallOrderState={tiles:[{category:'Feminino B',day:'2026-12-19',phaseIndex:0,
      kind:'groups',groupNumber:1,startTime:'09:00',duration:85,games:3,court:1}]};window.renderGrid();});
    assert.equal(await page.locator('.category-grid-block').count(),0,
      'prévia antiga não repovoa a grade depois de retirar todas as categorias');
    await page.evaluate(()=>{window._categoryGridAdd({dataset:{category:encodeURIComponent('Feminino B')}});
      window._phaseCallOrderState={tiles:[{category:'Feminino B',day:'2026-12-19',phaseIndex:0,
        kind:'groups',groupNumber:1,startTime:'09:00',duration:85,games:3,court:1}]};window.renderGrid();});
    const lane=page.locator('.category-grid-lane');
    const laneBox=await lane.boundingBox();
    await page.locator('.category-grid-block').first().dragTo(lane,{targetPosition:{x:laneBox.width*2.5/6,y:288}});
    assert(Math.abs(await page.evaluate(()=>ScoreplacePhaseGridPlan.minutes(
      window._estimatedGameHoursState.categoryByKey['Feminino B\0'+'2026-12-19'].startTime))-720)<=2,
      'arrastar pelo corpo do bloco muda o horário da categoria para perto de 12:00');
    await page.evaluate(()=>{
      const source=document.querySelector('.category-grid-source');
      window._categoryGridDragStart({target:source,dataTransfer:{setData(){},effectAllowed:''}});
      document.dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,clientX:500,clientY:895}));
    });
    await page.waitForTimeout(180);
    assert(await page.evaluate(()=>document.scrollingElement.scrollTop)>0,
      'arrastar até a borda inferior rola a página para revelar as quadras');
    await page.evaluate(()=>document.dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,clientX:500,clientY:4})));
    await page.waitForTimeout(180);
    assert.equal(await page.evaluate(()=>document.scrollingElement.scrollTop),0,
      'a borda superior permite voltar ao início enquanto a categoria é arrastada');
    await page.evaluate(()=>window._categoryGridDragEnd());
    await page.evaluate(()=>{
      window._getCreateFormCategoryData=()=>({combinedCategories:['Feminino B','Feminino BC','Terceira categoria']});
      window.renderGrid=()=>{document.getElementById('grid').innerHTML=window._categoryAllocationGridHtml({
        categories:window._getCreateFormCategoryData().combinedCategories,days:['2026-12-19'],courtCount:6,
        state:window._estimatedGameHoursState});};
      window.renderGrid();
    });
    assert.equal(await page.locator('.category-grid-scheduled-panel').evaluate(node=>node.open),false);
    await page.locator('.category-grid-source[data-category="Terceira%20categoria"]').dragTo(page.locator('.category-grid-lane'),
      {targetPosition:{x:laneBox.width*5.5/6,y:48}});
    assert.deepEqual(await page.evaluate(()=>window._estimatedGameHoursState.openingsByCategory['Terceira categoria'].courts),[6],
      'a terceira categoria pode ser solta na quadra 6 com os cartões recolhidos');
    console.log('✓ Chromium: seis colunas físicas, duas livres, limite de quatro e ajuste 3+3 → 4+2.');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
