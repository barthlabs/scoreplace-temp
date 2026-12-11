'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('@playwright/test');
const {scenario,D}=require('./universal-phase-grid.test');

(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage();
    page.on('pageerror',error=>console.error('Browser:',error));
    await page.setContent('<input id="tourn-court-count" value="6"><input id="tourn-game-duration" value="15">'+
      '<input id="tourn-call-time" value="2"><input id="tourn-warmup-time" value="3"><input type="checkbox" checked id="setup-first-round-only">'+
      '<input type="checkbox" checked id="tourn-custom-category-capacity"><input id="tourn-max-by-category"><input id="tourn-max-participants">'+
      '<input id="select-sport" value="Beach Tennis"><section id="phase-call-order-editor"></section>');
    const scripts=['domain/standings','domain/team-competition','domain/phase-grid-plan','views/sport-rules','views/standings-core','views/super-eight-core',
      'views/format2','views/tournaments-categories','views/bracket-model','views/bracket-logic','views/bracket-policy','views/chaves',
      'views/chaves-adapter','views/phases-engine','views/tournaments-utils','views/tournaments-draw','views/schedule-poll'];
    for(const file of [...scripts,'views/phase-grid-editor'])
      await page.addScriptTag({path:path.resolve(__dirname,'../js/'+file+'.js')});
    for(const t of [scenario(['Quadro B','Quadro C'],[16,32],[8,8],[5,5],[4,2]),scenario(['Geral'],[8],[4],[3]),
      scenario(['Geral'],[8],[8],[7])]) {
      await page.evaluate(({t,D})=>{
        document.querySelector('#tourn-max-by-category').value=JSON.stringify(t.maxParticipantsByCategory);
        _phaseCallOrderState={tournament:t,tiles:[],locked:false};
        _estimatedGameHoursState={mode:'organizer',valuesByDay:{},categoryByKey:Object.fromEntries(t.combinedCategories.map(category=>
          [category+'\0'+D[0].day,{category,day:D[0].day,startTime:D[0].startTime,endTime:D[0].endTime}])),saved:{days:D}};
        _estimatedGameDays=()=>D.map(d=>d.day);
        _f2GetConfig=()=>t.fmt2;
        _getCreateFormCategoryData=()=>({combinedCategories:t.combinedCategories});
        _renderPhaseGridEditor();
      },{t,D});
      await page.getByRole('button',{name:'Gerar proposta de grade'}).click();
      const overlay=page.getByRole('dialog');
      await overlay.waitFor({timeout:3000}).catch(async error=>{throw new Error((await page.locator('body').innerText()).slice(0,1000)+' '+error.message);});
      let plan=await page.evaluate(()=>_readPhaseGridPlan());
      if (t.combinedCategories.length===2) {
        const open=overlay.getByRole('button',{name:'Distribuir grupos nas quadras'});
        await open.click();
        assert.equal(await overlay.locator('[data-assignment]').count(),6);
        const first=overlay.locator('[data-assignment="0"]');
        await first.getByLabel('Nome do grupo').fill('B1 matinal');
        await first.getByLabel('Entrada').fill('2');
        await overlay.getByRole('button',{name:'Aplicar distribuição'}).click();
        assert.match(await overlay.locator('#phase-grid-message').innerText(),/quadra/);
        assert.deepEqual(await page.evaluate(()=>_readPhaseGridPlan()),plan);
        await first.getByLabel('Entrada').fill('1');
        await first.getByRole('button',{name:'Quadra 2',exact:true}).click();
        await first.getByRole('button',{name:'Quadra 2',exact:true}).click();
        await overlay.getByRole('button',{name:'Aplicar distribuição'}).click();
        plan=await page.evaluate(()=>_readPhaseGridPlan());
        assert.equal(plan.groupAssignments[0].label,'B1 matinal');
        assert.equal(await overlay.locator('[aria-label*="B1 matinal"]').count(),10);
        await open.click();
        await first.getByLabel('Início do grupo').fill('08:00');
        await overlay.getByRole('button',{name:'Aplicar distribuição'}).click();
        plan=await page.evaluate(()=>_readPhaseGridPlan());
        assert.equal(plan.editorVersion,3);
        assert.equal(plan.groupAssignments[0].startTime,'08:00');
        await open.click();
        assert.equal(await first.getByLabel('Início do grupo').inputValue(),'08:00');
        await first.getByLabel('Nome do grupo').fill('descartar');
        await overlay.getByRole('button',{name:'Cancelar',exact:true}).click();
        assert.deepEqual(await page.evaluate(()=>_readPhaseGridPlan()),plan);
      }
      const series=t.fmt2.rotationCategoryRules[0].groupFormation.value===4;
      const expected=series?6:t.combinedCategories.length===2?68:14;
      assert.equal(plan.totalGames,expected);
      assert.equal(await overlay.locator('.phase-grid-series').count(),series?2:0);
      assert.equal(await overlay.locator('.phase-grid-single').count(),series?0:expected);
      await overlay.getByRole('button',{name:'Voltar à edição'}).click();
      await page.evaluate(({t,plan,D})=>{
        _phaseCallOrderState={tournament:{...t,scheduleWindow:{days:D,interleavedPlan:plan}},plan,day:D[0],
          tiles:ScoreplacePhaseGridPlan.expand(plan,t),locked:true};
        _renderPhaseGridEditor();
      },{t,plan,D});
      await page.getByRole('button',{name:'Abrir grade em tela ampla'}).click();
      assert.equal(await overlay.locator('.phase-grid-tile').count(),plan.blocks.length);
      if (t.combinedCategories.length===2) assert.equal(await overlay.locator('[aria-label*="B1 matinal"]').count(),10);
      await overlay.getByRole('button',{name:'Voltar à edição'}).click();
      if (t.combinedCategories.length===2) {
        await page.evaluate(()=>{
          const saved=_phaseCallOrderState.tournament;
          window._findTournamentById=()=>saved;
          if (!_requiresMonarchPreDrawReview(saved) || !_openMonarchPreDrawReview('demo')) throw new Error('Revisão pré-sorteio indisponível');
        });
        await overlay.getByRole('button',{name:'Distribuir grupos nas quadras'}).click();
        assert.equal(await overlay.locator('[data-assignment="0"] input[type=text]').inputValue(),'B1 matinal');
        await overlay.getByRole('button',{name:'Voltar sem sortear'}).click();
      }
    }
    await datedReview(browser,scripts);
    console.log('✓ Chromium: editor de grade abre, enumera e reabre 68 jogos, duas séries de quatro e Super 8 em duas quadras.');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

async function datedReview(browser,scripts) {
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.setContent('<input id="tourn-start-date" type="date"><input id="tourn-end-date" type="date"><input id="tourn-start-time" value="09:00"><input id="tourn-end-time" value="20:00"><input id="tourn-court-count" value="2">'+
    '<input id="tourn-game-duration" value="15"><input id="tourn-call-time" value="2"><input id="tourn-warmup-time" value="3"><input type="checkbox" checked id="setup-first-round-only">'+
    '<input type="checkbox" checked id="tourn-custom-category-capacity"><input id="tourn-max-by-category"><input id="tourn-max-participants"><input id="select-sport" value="Beach Tennis">'+
    '<div id="estimated-games-window-section"><div id="estimated-games-window-days"></div></div>'+
    '<section id="phase-call-order-editor"></section>');
  const load=file=>page.addScriptTag({path:path.resolve(__dirname,'../js/'+file+'.js')});
  for(const file of [...scripts,'views/create-tournament']) await load(file);
  await page.evaluate(()=>{
    const original=window._requiresMonarchPreDrawReview;
    window.legacyCalls=0;
    window._requiresMonarchPreDrawReview=t=>{window.legacyCalls++;return original(t);};
  });
  await load('views/phase-grid-editor');
  await page.evaluate(()=>{window.firstReview=window._requiresMonarchPreDrawReview;});
  await load('views/phase-grid-editor');
  assert.equal(await page.evaluate(()=>window.firstReview===window._requiresMonarchPreDrawReview),true);
  assert.equal(await page.evaluate(()=>_requiresMonarchPreDrawReview({scheduleWindow:{mode:'participants',days:[]}})),false);
  assert.equal(await page.evaluate(()=>window.legacyCalls),1);
  assert.deepEqual(await page.evaluate((days)=>[
    _categoryAgendaAutoOnEdit({mode:'organizer',autoCourtPriority:false,days},false),
    _categoryAgendaAutoOnEdit({mode:'organizer',autoCourtPriority:false,days},true),
    _categoryAgendaAutoOnEdit({mode:'participants',days:[]},false)
  ],D),[true,false,false], 'um torneio antigo abre a agenda automática sem converter a configuração bloqueada');

  async function setDates(value) {
    await page.locator('#tourn-start-date').fill(value);
    await page.locator('#tourn-end-date').fill(value);
    return page.evaluate(()=>{_renderEstimatedGameHours(true);return _estimatedGameHoursState.mode;});
  }
  assert.equal(await setDates(''),'participants');
  await page.locator('#tourn-start-date').fill('2026-12-01');
  await page.locator('#tourn-end-date').fill('2027-02-15');
  assert.equal(await page.evaluate(()=>{_renderEstimatedGameHours(true);return _readEstimatedGameHours().mode;}),'participants');
  assert.equal(await setDates(D[0].day),'organizer');
  await page.evaluate(({days,t})=>{
    document.querySelector('#tourn-court-count').value='6';
    document.querySelector('#tourn-max-by-category').value=JSON.stringify(t.maxParticipantsByCategory);
    window.previousCategoryReader=window._getCreateFormCategoryData;
    window.previousPhaseState=window._phaseCallOrderState;
    window._getCreateFormCategoryData=()=>({combinedCategories:t.combinedCategories});
    window._phaseCallOrderState={tournament:t,tiles:[],locked:false};
    window._f2GetConfig=()=>t.fmt2;
    window._estimatedGameHoursState.saved={mode:'organizer',days,autoCourtPriority:false,categoryWindows:[]};
    window._estimatedGameHoursState.categoryByKey={};
    window._estimatedGameHoursState.autoCourtPriority=_categoryAgendaAutoOnEdit(_estimatedGameHoursState.saved,false);
    _renderEstimatedGameHours();
  },{days:D,t:scenario(['Categoria A','Categoria B'],[16,16],[4,4],[3,3],[2,2])});
  assert.equal(await page.locator('.category-grid-priority-item').count(),2,
    'edição legada sem alocação preenche a pilha de categorias');
  assert.equal(await page.locator('.category-grid-palette, .category-grid-scheduled-panel').count(),0,
    'a edição legada deixa de oferecer paleta e alocação manual');
  assert(await page.locator('.category-grid-block').count()>0,
    'a pilha automática preenche a grade de horários');
  const initialCourtLimit=page.locator('.category-grid-block-courts select[data-category="Categoria%20B"]').first();
  assert(await initialCourtLimit.count()>0,'a grade oferece o limite de quadras no bloco da categoria');
  await initialCourtLimit.selectOption('2');
  assert.deepEqual(await page.evaluate(()=>[
    _readEstimatedGameHours().categoryCourtLimits,
    _captureEstimatedGameHoursDraft().categoryCourtLimits]),
  [[{category:'Categoria B',maxCourts:2}],[{category:'Categoria B',maxCourts:2}]],
  'o limite de duas quadras persiste no valor validado e no rascunho');
  await page.evaluate(()=>{_estimatedGameHoursState.courtLimitsByCategory={};_renderEstimatedGameHours();});
  assert.equal(await page.locator('.category-grid-priority').count(),1,'há uma única pilha antes dos dias');
  assert.equal(await page.locator('.category-grid-day-stack').count(),1,'a pilha tem um box para a data');
  assert.equal(await page.locator('.category-grid-priority-item select, .category-grid-priority-item input[type=time], .category-grid-priority-item button').count(),0,
    'cada ficha contém só o nome e o toggle');
  assert.match(await page.locator('.category-grid-day h5').first().innerText(),/12\/01\/2026/,
    'a data aparece na grade no idioma da interface');
  await page.evaluate(()=>{
    document.documentElement.lang='pt-BR';
    const state=window._estimatedGameHoursState;
    state.saved={...state.saved,categoryDistribution:[
      {category:'Categoria A',mode:'spread'},{category:'Categoria B',mode:'spread'}]};
    state.distributionByCategory={'Categoria A':'compact','Categoria B':'compact'};
    state.touched=false;
    window._phaseCallOrderState.tournament.scheduleWindow=state.saved;
    window._phaseCallOrderState.tiles=[];
    _renderEstimatedGameHours();
  });
  assert.match(await page.locator('.category-grid-day h5').first().innerText(),/01\/12\/2026/,
    'a data da grade acompanha a língua da interface');
  assert.deepEqual(await page.evaluate(()=>{
    const plan=window._phaseGridSuggest({quiet:true,previewOnly:true});
    return [plan?.error,...['Categoria A','Categoria B'].map(category=>(plan.tiles || []).filter(tile=>
      tile.category===category && tile.kind==='groups' && tile.startTime==='08:00').length)];
  }),[undefined,4,2],'a prévia usa os toggles concentrados exibidos, mesmo com política antiga salva');
  assert.equal(await page.locator('.category-grid-priority-item').first().locator('strong').innerText(),'Categoria A');
  assert.equal(await page.locator('.category-grid-category-mode input:checked').count(),0);
  await page.locator('.category-grid-category-mode input[data-category="Categoria%20B"]').check();
  assert.equal(await page.evaluate(()=>_phaseCallOrderState.tournament.scheduleWindow.categoryDistribution
    .find(row=>row.category==='Categoria B')?.mode),'spread',
    'o toggle chega à prévia de jogos e quadras');
  await page.evaluate(()=>{
    document.querySelector('#tourn-court-count').value='2';
    window._getCreateFormCategoryData=window.previousCategoryReader;
    window._phaseCallOrderState=window.previousPhaseState;
    window._estimatedGameHoursState.saved=null;
    window._estimatedGameHoursState.categoryByKey={};
    window._estimatedGameHoursState.autoSeededCategories={};
  });
  await page.evaluate(()=>{_estimatedGameHoursState.autoCourtPriority=false;_estimatedGameHoursState.touched=true;_renderEstimatedGameHours();});
  assert.equal(await page.getByText('Horário de cada categoria',{exact:true}).count(),0);
  await page.evaluate(()=>{
    window.previousCategoryReader=window._getCreateFormCategoryData;
    window._getCreateFormCategoryData=()=>({combinedCategories:['Categoria A']});
    window._renderEstimatedGameHours();
  });
  await page.locator('.category-grid-source[data-category="Categoria%20A"]').click();
  await page.locator('.category-grid-scheduled-panel > summary').click();
  await page.locator('.category-grid-card').first().locator('.category-grid-settings > summary').click();
  await page.locator('.category-grid-card select[data-category]').first().selectOption('spread');
  assert.deepEqual(await page.evaluate(()=>{
    const selected=_readEstimatedGameHours();
    return [selected.categoryWindows[0].category,selected.categoryWindows[0].day,
      selected.categoryDistribution[0].mode];
  }),['Categoria A',D[0].day,'spread'],'a configuração de categoria chega ao modelo persistido');
  await page.evaluate(()=>{
    window._getCreateFormCategoryData=()=>({combinedCategories:['Categoria A','Categoria B']});
    window._renderEstimatedGameHours();
  });
  const categoryCourts=page.locator('.estimated-games-category-courts').first();
  await page.locator('.category-grid-card').first().locator('.category-grid-settings > summary').click();
  await categoryCourts.locator('summary').click();
  await categoryCourts.locator('input[data-court="2"]').uncheck();
  assert.deepEqual(await page.evaluate(()=>_readEstimatedGameHours().categoryCourts),
    [{category:'Categoria A',day:D[0].day,courts:[1]}],
    'o editor entrega as quadras permitidas da categoria');
  await page.locator('.category-grid-card').first().locator('.category-grid-settings > summary').click();
  await categoryCourts.locator('summary').click();
  await categoryCourts.locator('input[data-court="2"]').check();
  assert.deepEqual(await page.evaluate(()=>_readEstimatedGameHours().categoryCourts),[],
    'marcar todas remove a linha redundante de restrição');
  const openingRow=page.locator('.estimated-games-opening').first();
  await openingRow.locator('input[data-field=enabled]').check();
  await openingRow.locator('input[data-field=startTime]').fill('10:00');
  await openingRow.locator('input[data-field=startTime]').dispatchEvent('change');
  await openingRow.locator('summary').click();
  await openingRow.locator('input[data-court="2"]').check();
  assert.deepEqual(await page.evaluate(()=>_readEstimatedGameHours().categoryOpenings),
    [{category:'Categoria A',day:D[0].day,startTime:'10:00',courts:[1,2]}],
    'o editor entrega a abertura simultânea configurada');
  await openingRow.locator('input[data-field=enabled]').uncheck();
  assert.deepEqual(await page.evaluate(()=>_readEstimatedGameHours().categoryOpenings),[],
    'desativar a abertura remove a decisão persistida');
  await page.getByRole('button',{name:'Alinhar categorias'}).click();
  assert.deepEqual(await page.evaluate(()=>_readEstimatedGameHours().categoryTimingGroups),
    [{day:D[0].day,categories:['Categoria A','Categoria B'],align:'start'}],
    'o editor persiste a decisão de largada conjunta');
  await page.locator('.estimated-games-timing-group select[data-field=align]').selectOption('end');
  assert.equal(await page.evaluate(()=>_readEstimatedGameHours().categoryTimingGroups[0].align),'end');
  await page.evaluate(()=>{
    window._getCreateFormCategoryData=window.previousCategoryReader;
    window._renderEstimatedGameHours();
  });
  assert.match(await page.evaluate(()=>_readEstimatedGameHours().error),/Revise o dia e as categorias/,
    'categoria removida invalida a relação sem apagá-la silenciosamente');
  await page.evaluate(()=>_removeCategoryTimingGroup(0));
  assert.equal(await page.evaluate(()=>_readEstimatedGameHours().mode),'organizer');
  await page.evaluate(()=>{
    window._getCreateFormCategoryData=()=>({combinedCategories:['Categoria A','Categoria B']});
    window._renderEstimatedGameHours();
  });
  await page.getByRole('button',{name:'Definir ordem'}).click();
  assert.deepEqual(await page.evaluate(()=>_readEstimatedGameHours().categoryTimingOrders),
    [{day:D[0].day,before:'Categoria A',after:'Categoria B',boundary:'start'}],
    'o editor grava a ordem relativa sem depender do nome do torneio');
  await page.locator('.estimated-games-order-row select[data-field=boundary]').selectOption('end');
  assert.equal(await page.evaluate(()=>_readEstimatedGameHours().categoryTimingOrders[0].boundary),'end');
  await page.evaluate(()=>{
    window._getCreateFormCategoryData=window.previousCategoryReader;
    window._renderEstimatedGameHours();
  });
  assert.match(await page.evaluate(()=>_readEstimatedGameHours().error),/Revise o dia e as categorias/,
    'categoria removida invalida a ordem sem apagá-la silenciosamente');
  await page.evaluate(()=>_removeCategoryTimingOrder(0));
  assert.equal(await page.evaluate(()=>_readEstimatedGameHours().mode),'organizer');
  await page.evaluate(()=>{
    _getCreateFormCategoryData=()=>({combinedCategories:['Categoria A','Categoria B','Categoria C']});
    document.getElementById('tourn-end-date').value='2026-12-02';
    _estimatedGameHoursState.selectedDays=['2026-12-01','2026-12-02'];
    _estimatedGameHoursState.autoCourtPriority=true;
    _estimatedGameHoursState.distributionByCategory={};
    _renderEstimatedGameHours();
  });
  assert.equal(await page.locator('.estimated-games-openings, .estimated-games-timing, .estimated-games-order').count(),0,
    'o modo automático remove controles manuais incompatíveis');
  assert.equal(await page.locator('.category-grid-priority-item').count(),3);
  assert.equal(await page.locator('.category-grid-palette, .category-grid-allocation, .category-grid-auto-toggle').count(),0,
    'a lista substitui a paleta e os controles globais de distribuição');
  assert.deepEqual(await page.evaluate(()=>_readEstimatedGameHours().categoryPriority.map(row=>row.categories)),
    [['Categoria A'],['Categoria B','Categoria C']],
    'a lista começa na ordem de cadastro e distribui as categorias pelos dias');
  assert.equal(await page.locator('.category-grid-day-stack').count(),2,'cada data tem seu box de categorias');
  assert.equal(await page.locator('.category-grid-priority-item select, .category-grid-priority-item input[type=time], .category-grid-priority-item button').count(),0,
    'a pilha omite dia, horário, previsão e botões');
  assert.equal(await page.locator('.category-grid-day h5').count(),2,'as duas grades aparecem abaixo da pilha');
  await page.locator('.category-grid-category-mode input[data-category="Categoria%20B"]').check();
  await page.locator('.category-grid-priority-item[data-category="Categoria%20C"]').focus();
  await page.keyboard.press('ArrowUp');
  assert.deepEqual(await page.evaluate(()=>_readEstimatedGameHours().categoryPriority.map(row=>row.categories)),
    [['Categoria A'],['Categoria C','Categoria B']],
    'reordenar a pilha atualiza a ordem usada pela grade');
  await page.evaluate(()=>{
    const lane=document.querySelector('.category-grid-lane[data-day="2026-12-02"]');
    window._categoryGridDrop({preventDefault(){},currentTarget:lane,target:lane,clientY:lane.getBoundingClientRect().top+8,
      dataTransfer:{getData(){return JSON.stringify({category:'Categoria A',day:'2026-12-01'});}}});
  });
  assert.equal(await page.locator('.category-grid-priority-item[data-category="Categoria%20A"][data-day="2026-12-02"]').count(),1,
    'arrastar na grade atualiza o dia na pilha');
  await page.evaluate(()=>{
    const target=document.querySelector('.category-grid-priority-item[data-category="Categoria%20C"]');
    window._categoryGridPriorityDrop({preventDefault(){},currentTarget:target,
      dataTransfer:{getData(){return JSON.stringify({category:'Categoria B',day:'2026-12-02'});}}});
  });
  assert.deepEqual(await page.evaluate(()=>_readEstimatedGameHours().categoryPriority.map(row=>row.categories)),
    [[],['Categoria B','Categoria C','Categoria A']],
    'soltar na pilha altera a ordem dentro do box da data');
  await page.evaluate(()=>{
    const box=document.querySelector('.category-grid-day-stack[data-day="2026-12-01"]');
    window._categoryGridPriorityDayDrop({preventDefault(){},currentTarget:box,target:box,
      dataTransfer:{getData(){return JSON.stringify({category:'Categoria C',day:'2026-12-02'});}}});
  });
  assert.deepEqual(await page.evaluate(()=>_readEstimatedGameHours().categoryPriority.map(row=>row.categories)),
    [['Categoria C'],['Categoria B','Categoria A']],
    'arrastar um card para o box de outra data muda seu dia na grade');
  assert.deepEqual(await page.evaluate(()=>{
    const live=_readEstimatedGameHours(),draft=_captureEstimatedGameHoursDraft();
    return [live.autoCourtPriority,live.categoryCourts,live.categoryOpenings,draft.autoCourtPriority,
      live.categoryDistribution.find(row=>row.category==='Categoria B').mode,
      draft.categoryDistribution.find(row=>row.category==='Categoria B').mode,
      live.categoryAllocation,draft.categoryAllocation];
  }),[true,[],[],true,'spread','spread',[],[]],
  'ordem e distribuição são persistidas sem alocação manual de quadras');
  await page.evaluate(()=>{
    const lane=document.querySelector('.category-grid-lane[data-day="2026-12-02"]');
    const rect=lane.getBoundingClientRect();
    const start=ScoreplacePhaseGridPlan.minutes(_readEstimatedGameHours().days.find(row=>row.day==='2026-12-02').startTime);
    window._categoryGridDrop({preventDefault(){},currentTarget:lane,target:lane,
      clientX:rect.left+rect.width*.8,clientY:rect.top+(12*60-start)*1.6,
      dataTransfer:{getData(){return JSON.stringify({category:'Categoria B',day:'2026-12-02'});}}});
  });
  assert.equal(await page.evaluate(()=>_readEstimatedGameHours().categoryWindows.find(row=>
    row.category==='Categoria B').startTime),'12:00','o arrasto posiciona a categoria ao meio-dia');
  assert.equal(await page.getByRole('button',{name:'Gerar proposta de grade'}).count(),1);
  assert.equal(await setDates(''),'participants');
  await page.evaluate(()=>_setEstimatedScheduleMode('participants'));
  assert.equal(await setDates(D[0].day),'participants');
  assert.deepEqual(await page.evaluate(()=>_estimatedGameHoursState.distributionByCategory),{},
    'a troca de modo limpa a preferência de distribuição em edição');
  assert.deepEqual(await page.evaluate(()=>_readEstimatedGameHours().categoryDistribution),[],
    'ao alternar para participantes, a tela descarta a distribuição escolhida no modo organizador');
  assert.deepEqual(await page.evaluate(()=>_readEstimatedGameHours().categoryTimingGroups),[],
    'ao alternar para participantes, a tela descarta o alinhamento');
  assert.deepEqual(await page.evaluate(()=>_readEstimatedGameHours().categoryTimingOrders),[],
    'ao alternar para participantes, a tela descarta a ordem entre categorias');
  assert.deepEqual(await page.evaluate(()=>_readEstimatedGameHours().categoryCourts),[],
    'ao alternar para participantes, a tela descarta as quadras restritas');
  assert.deepEqual(await page.evaluate(()=>_readEstimatedGameHours().categoryOpenings),[],
    'ao alternar para participantes, a tela descarta a abertura configurada');
  const prepare=page.getByRole('button',{name:'Definir horários e preparar grade de quadras'});
  assert.equal(await prepare.count(),1);
  await prepare.click();
  assert.equal(await page.evaluate(()=>_estimatedGameHoursState.mode),'organizer');
  await page.evaluate(()=>{
    window._estimatedGameHoursState={saved:{mode:'participants',days:[]},categoryByKey:{},valuesByDay:{}};
  });
  assert.equal(await setDates(D[0].day),'participants');

  const rotating=scenario(['A'],[8],[8],[7]);
  const team=scenario(['Times'],[16],[4],[3],null,'fixa');
  team.fmt2.rodadas={modo:'todos',turnos:'ida'};
  team.fmt2.teamCompetition={enabled:true,teamCount:8,teamNames:Array.from({length:8},(_,i)=>'Equipe '+i),
    schedule:{enabled:true,mode:'structured',teamsPerGroup:2,gamesPerPairByCategory:{Times:3},
      groupFormationByCategory:{Times:{mode:'count',value:2}}}};
  const roster=JSON.parse(JSON.stringify(rotating));
  delete roster.maxParticipantsByCategory;
  roster.participants=Array.from({length:8},(_,i)=>({uid:'atleta-'+i,category:'A'}));
  const singles=scenario(['A'],[8],[4],[3],null,'single');
  const direct=JSON.parse(JSON.stringify(singles));
  direct.fmt2.classifAtiva=false;
  Object.assign(direct.fmt2.eliminatoria,{ativa:true,origem:'inscritos',terceiro:true});
  const dialog=page.getByRole('dialog');
  async function open(t,days=D) {
    await page.evaluate(({t,days})=>{
      t.id='teste-grade-datada';t.scheduleWindow={mode:'organizer',days};
      window.fixture=t;window.events=[];window.alerts=[];
      window._findTournamentById=()=>t;
      window.showAlertDialog=(title,message)=>window.alerts.push(message);
      window.FirestoreDB={_ehSandbox:()=>true,_callFn:(name,data)=>{
        window.events.push(name);window.received=data;
        return new Promise((resolve,reject)=>{window.finishSave=resolve;window.rejectSave=reject;});
      }};
      window.generateDrawFunction=tid=>{
        if (!window._monarchDrawReviewApproved[tid]) throw Error('Sorteio sem aprovação');
        window.events.push('draw');
        window._phaseGridDrawFinished(tid);
      };
      window.showFinalReviewPanel(t.id);
    },{t,days});
  }
  for(const [t,count] of [[rotating,14],[roster,14],[team,12],[scenario(['A'],[8],[4],[3]),6],[singles,12],[direct,8]]) {
    await open(t);
    await dialog.waitFor({timeout:3000});
    assert.equal(await page.evaluate(()=>_phaseCallOrderState.plan.totalGames),count);
    assert.deepEqual(await page.evaluate(()=>window.events),[]);
    assert.equal(await page.evaluate(()=>!!window.fixture.scheduleWindow.interleavedPlan),false);
    await dialog.getByRole('button',{name:'Voltar sem sortear'}).click();
    assert.deepEqual(await page.evaluate(()=>window.events),[]);
    assert.equal(await page.evaluate(()=>!!window.fixture.scheduleWindow.interleavedPlan),false);
  }
  assert.equal(await page.evaluate(()=>{
    const t=window.fixture;
    return [{matches:[{}]},{rounds:[{}]},{groups:[{}]},{rodadas:[{}]},{_nJogos:1},{_nPartes:{matches:1}},{currentPhaseIndex:1}]
      .every(mark=>!window._requiresMonarchPreDrawReview({...t,...mark}));
  }),true);

  await open(rotating,[{...D[0],endTime:'08:01'}]);
  assert.equal(await dialog.count(),1);
  assert.equal(await page.evaluate(()=>window.alerts.length),0);
  assert(await dialog.locator('.phase-grid-overflow').count()>0);
  assert.match(await dialog.locator('#phase-grid-message').innerText(),/agenda ainda não cabe/);
  assert.deepEqual(await page.evaluate(()=>window.events),[]);
  await dialog.getByRole('button',{name:'Salvar grade e sortear'}).click();
  assert.deepEqual(await page.evaluate(()=>window.events),[],'grade inviável não inicia a publicação');
  await dialog.getByRole('button',{name:'Voltar sem sortear'}).click();

  await open(rotating,[{...D[0],startTime:'23:50',endTime:'23:51'}]);
  await dialog.waitFor();
  const extraDay='2026-12-02';
  await page.evaluate(day=>_phaseGridDay(day),extraDay);
  assert.equal(await page.evaluate(()=>_phaseCallOrderState.activeDay),extraDay);
  assert(await dialog.locator('.phase-grid-overflow').count()>0,'continuação visível na aba do dia excedente');
  assert(await dialog.locator('.phase-grid-lane .phase-grid-tile').count()>0);
  await dialog.getByRole('button',{name:'Voltar sem sortear'}).click();

  for(const outcome of ['reject','invalid','ok']) {
    await open(rotating);
    if (outcome==='ok') {
      await dialog.getByRole('button',{name:'Distribuir grupos nas quadras'}).click();
      await dialog.getByLabel('Nome do grupo').fill('Grupo matinal');
      await dialog.getByRole('button',{name:'Aplicar distribuição'}).click();
    }
    await dialog.getByRole('button',{name:'Salvar grade e sortear'}).click();
    await page.waitForFunction(()=>window.events.length===1);
    await page.evaluate(()=>_phaseGridSaveAndDraw());
    assert.deepEqual(await page.evaluate(()=>window.events),['updateTournamentConfiguration']);
    assert.equal(await page.evaluate(()=>!!window.fixture.scheduleWindow.interleavedPlan),false);
    await page.evaluate(outcome=>{
      if (outcome==='reject') window.rejectSave(Error('Falha de gravação simulada'));
      else window.finishSave({ok:outcome==='ok'});
    },outcome);
    if (outcome==='ok') {
      await page.waitForFunction(()=>window.events.includes('draw'));
      assert.deepEqual(await page.evaluate(()=>window.events),['updateTournamentConfiguration','draw']);
      assert.equal(await page.evaluate(()=>window.received.patch.scheduleWindow.interleavedPlan.groupAssignments[0].label),'Grupo matinal');
    } else {
      await page.waitForFunction(()=>!window._phaseCallOrderState.saving);
      assert.match(await dialog.locator('#phase-grid-message').innerText(),/não concluído/);
      assert.deepEqual(await page.evaluate(()=>window.events),['updateTournamentConfiguration']);
      assert.equal(await page.evaluate(()=>!!window.fixture.scheduleWindow.interleavedPlan),false);
      await dialog.getByRole('button',{name:'Voltar sem sortear'}).click();
    }
  }
  assert.deepEqual(errors,[]);
  console.log('✓ Chromium: data, escolha explícita, revisão de grupos, Super 8, equipes, simples e eliminatória, cancelamento, bloqueios e confirmação única antes de sortear.');
}
