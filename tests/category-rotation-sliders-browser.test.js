'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('@playwright/test');
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage();
  await page.setContent('<section id="category-capacity-section"><input id="tourn-max-per-category" value="16">'+
   '<div id="category-capacity-grid"><label>Alpha <input data-category="Alpha" value="16"></label>'+
   '<label>Beta <input data-category="Beta" value="16"></label></div></section><main id="f2-config-mount"></main>');
  for(const file of ['sport-rules','standings-core','super-eight-core','format2','tournaments-categories','bracket-model','chaves','chaves-adapter','phases-engine','tournaments-utils','format2-ui'])
   await page.addScriptTag({path:require.resolve('../js/views/'+file+'.js')});
  const mount=async(single=false)=>{await page.evaluate(single=>{
   const c=window.FORMAT2.defaultConfig('Beach Tennis');c.disputa=single?'individual':'dupla';c.parceria=single?null:'fixa';
   c.rodadas.modo='todos';c.classifAtiva=true;c.eliminatoria.ativa=false;c.grupos=2;c.groupFormation={mode:'count',value:2};
   c.classificationSchedule={gamesPerUnit:3,mode:'structured'};
   c.eliminatoria.scoring={type:'sets',setsToWin:1,gamesPerSet:7,fixedSet:true,tiebreakEnabled:false};
   const t={id:'synthetic-sliders',sport:'Beach Tennis',testModeEnabled:true,combinedCategories:['Alpha','Beta'],matches:[],rounds:[],groups:[],
    participants:['Alpha','Beta'].flatMap(category=>Array.from({length:16},(_,i)=>({uid:category+i,displayName:category+' '+i,category}))),
    scoring:{type:'sets',setsToWin:1,gamesPerSet:4,fixedSet:false,tiebreakEnabled:false},fmt2:c};
   window.fixture=t;window.beforeScoring=JSON.stringify(t.scoring);
   window._f2MountInForm(document.querySelector('main'),t.sport,c,t);window.beforeElimScoring=JSON.stringify(window._f2GetConfig().eliminatoria.scoring);
  },single);
   assert.equal(await page.locator('[data-rotation-phase="0"] input[type="range"]').count(),4);
   assert.equal(await page.locator('#f2-slider-common-0').isChecked(),false);
   assert.equal(await page.evaluate(()=>_f2GetConfig().parceria),single?null:'fixa','abrir sem interagir preserva o contrato');
   await page.locator('#f2-slider-common-0').check();
  };
  const set=async(id,value)=>{
   await page.locator('#'+id).evaluate((el,n)=>{el.value=String(n);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));},value);
  };
  await mount();
  for(let i=0;i<2;i++)assert.equal(await page.locator('[data-rotation-phase="0"] [data-slider-category="'+i+'"] [data-slider-capacity] input').count(),1,
   'capacidade de cada categoria fica junto dos próprios sliders');
  for(let i=0;i<2;i++)for(const key of ['groups','size','games','qualifiers']){
   const el=page.locator('#f2-rotation-'+key+'-'+i);assert.equal(await el.getAttribute('type'),'range');assert(await el.isVisible());
  }
  assert(await page.locator('input[data-category="Alpha"]').evaluate(el=>!!(el.compareDocumentPosition(document.querySelector('#f2-rotation-groups-0')) & Node.DOCUMENT_POSITION_FOLLOWING)),'vagas ficam acima dos sliders da categoria');
  await set('f2-rotation-groups-0',4);assert.equal(await page.locator('#f2-rotation-size-0').inputValue(),'4');
  await set('f2-rotation-size-0',8);assert.equal(await page.locator('#f2-rotation-groups-0').inputValue(),'2');
  assert.equal(await page.locator('input[data-category="Alpha"]').inputValue(),'16','rerender preserva a capacidade');
  assert.equal(await page.locator('input[data-category="Alpha"]').count(),1,'não duplica o controle de capacidade');
  await page.locator('#f2-rotation-partners-0').check();await set('f2-rotation-games-0',7);
  assert.match(await page.locator('#f2-rotation-preview-0').innerText(),/^Super Oito ativado/);
  assert.equal(await page.evaluate(()=>window._f2RotationConfigError()),'');
  await set('f2-rotation-size-0',4);
  assert.equal(await page.locator('#f2-rotation-games-0').inputValue(),'7','alterar a população não reduz jogos silenciosamente');
  assert.match(await page.evaluate(()=>window._f2RotationConfigError()),/Alpha/);
  assert.doesNotMatch(await page.locator('#f2-rotation-preview-0').innerText(),/Rei e Rainha|Super Oito/,'configuração inválida mostra o erro');
  await set('f2-rotation-games-0',2);
  assert.match(await page.locator('#f2-rotation-preview-0').innerText(),/^Fase de grupos/);
  await set('f2-rotation-games-0',3);
  assert.match(await page.locator('#f2-rotation-preview-0').innerText(),/^Rei e Rainha/);
  await page.locator('#f2-rotation-partners-0').uncheck();await set('f2-rotation-games-0',4);
  assert.match(await page.locator('#f2-rotation-preview-0').innerText(),/^Fase de grupos/);
  await set('f2-rotation-size-0',8);await set('f2-rotation-games-0',8);
  assert.match(await page.locator('#f2-rotation-preview-0').innerText(),/^Super Oito ativado/);
  await set('f2-rotation-size-0',8);await page.locator('#f2-rotation-partners-0').uncheck();await set('f2-rotation-games-0',14);
  assert.match(await page.locator('#f2-rotation-preview-0').innerText(),/^Super Oito ativado/);
  assert.equal(await page.evaluate(()=>window._f2RotationConfigError()),'');
  let cfg=await page.evaluate(()=>window._f2GetConfig());
  const a=cfg.rotationCategoryRules.find(r=>r.category==='Alpha');assert.equal(a.rounds,14);assert.equal(a.allowRepeatPartners,true);
  assert.deepEqual(a.groupFormation,{mode:'size',value:8});
  assert.equal(JSON.stringify(cfg.eliminatoria.scoring),await page.evaluate(()=>beforeElimScoring));
  assert.equal(await page.evaluate(()=>JSON.stringify(fixture.scoring)===beforeScoring),true);
  await page.evaluate(c=>window._f2MountInForm(document.querySelector('main'),fixture.sport,c,{...fixture,fmt2:c}),cfg);
  assert.equal(await page.locator('#f2-rotation-games-0').inputValue(),'14');assert.equal(await page.locator('#f2-rotation-partners-0').isChecked(),false);
  // Uma segunda classificatória usa seu próprio escopo; nenhuma fase nova é criada pelo widget.
  await page.evaluate(()=>{
   const c=window._f2GetConfig();c.eliminatoria.ativa=true;c.eliminatoria.openReiRainha=true;c.classificados=2;c.classifScope='per_group';
   c.rotationCategoryRules.forEach(r=>{r.destination='elimination';});
   window.beforePrimary=JSON.stringify(c.rotationCategoryRules);
   window._f2MountInForm(document.querySelector('main'),fixture.sport,c,{...fixture,fmt2:c});
  });
  assert(await page.locator('#f2-rotation-groups-1-0').isVisible());
  await set('f2-rotation-games-1-0',3);
  cfg=await page.evaluate(()=>window._f2GetConfig());assert.equal(JSON.stringify(cfg.rotationCategoryRules),await page.evaluate(()=>beforePrimary));
  assert.equal(cfg.eliminatoria.formationCategoryRules.find(r=>r.category==='Alpha').rounds,3);
  await mount(true);
  for(let i=0;i<2;i++)for(const key of ['groups','size','games','qualifiers'])assert(await page.locator('#f2-rotation-'+key+'-'+i).isVisible(),
    'o mesmo conjunto é visível em disputa simples');
  await set('f2-rotation-groups-0',2);await set('f2-rotation-games-0',3);
  assert.equal(await page.evaluate(()=>window._f2GetConfig().disputa),'individual','slider de simples não converte o esporte para duplas');
  assert.match(await page.locator('#f2-rotation-preview-0').innerText(),/^Fase de grupos/);
  await mount();
  await page.evaluate(()=>{
   fixture.participants.push(...Array.from({length:8},(_,i)=>({uid:'Beta-extra'+i,displayName:'Beta extra '+i,category:'Beta'})));
   window._f2MountInForm(document.querySelector('main'),fixture.sport,fixture.fmt2,fixture);
  });
  await page.locator('#f2-slider-common-0').check();
  await set('f2-rotation-games-1',5);
  await page.locator('#f2-slider-common-0').uncheck();
  await set('f2-rotation-groups-0',2);
  assert.equal(await page.evaluate(()=>_f2GetConfig().rotationCategoryRules[1].groupFormation.value),2);
  assert.equal(await page.locator('#f2-rotation-size-1').count(),0,'modo comum tem apenas um conjunto de sliders');
  await page.locator('#f2-slider-priority-0').check();
  assert.equal(await page.locator('#f2-rotation-size-0').inputValue(),'8');
  assert.equal(await page.evaluate(()=>_f2GetConfig().rotationCategoryRules[1].groupFormation.value),8);
  assert.match(await page.locator('#f2-rotation-preview-1').innerText(),/3 grupos/);
  await set('f2-rotation-games-0',7);
  assert.equal(await page.evaluate(()=>_f2GetConfig().rotationCategoryRules[1].rounds),7);
  await page.locator('#f2-slider-common-0').check();
  assert.equal(await page.locator('#f2-rotation-games-0').inputValue(),'3');
  assert.equal(await page.locator('#f2-rotation-games-1').inputValue(),'5','personalização anterior permanece ao voltar do modo comum');
  await page.locator('#f2-slider-common-0').uncheck();
  cfg=await page.evaluate(()=>window._f2GetConfig());
  await page.evaluate(c=>window._f2MountInForm(document.querySelector('main'),fixture.sport,c,{...fixture,fmt2:c}),cfg);
  assert.equal(await page.locator('#f2-slider-common-0').isChecked(),false);
  assert.match(await page.locator('#f2-rotation-preview-1').innerText(),/3 grupos/);
  await mount();
  await page.evaluate(()=>{
   fixture.participants.push(...Array.from({length:4},(_,i)=>({uid:'Alpha-extra'+i,displayName:'Alpha extra '+i,category:'Alpha'})));
   window._f2MountInForm(document.querySelector('main'),fixture.sport,fixture.fmt2,fixture);
  });
  await page.locator('#f2-slider-common-0').check();
  await set('f2-rotation-groups-0',3);await set('f2-rotation-games-0',4);
  assert.equal(await page.evaluate(()=>window._f2RotationConfigError()),'');
  assert.match(await page.locator('#f2-rotation-preview-0').innerText(),/^Fase de grupos.*6–7 pessoas por grupo/);
  await page.addStyleTag({path:require.resolve('../css/components.css')});
  await page.evaluate(()=>{
    window._f2RestoreSliderCapacities();
    const section=document.querySelector('#category-capacity-section');
    section.insertAdjacentHTML('afterbegin','<input id="tourn-gender-categories" value="">');
    document.querySelector('#category-capacity-grid').innerHTML=
      '<label>Alpha <input data-category="Alpha" value="16"></label>'+
      '<label>Beta <input data-category="Beta" value="16"></label>'+
      '<label>Gamma <input data-category="Gamma" value="0"></label>';
    window.capacityFixture={allCombinedCategories:['Alpha','Beta','Gamma'],combinedCategories:['Alpha','Beta'],excludedCategories:['Gamma']};
    window._getCreateFormCategoryData=()=>window.capacityFixture;
    window._f2MountInForm(document.querySelector('main'),fixture.sport,fixture.fmt2,fixture);
    window._f2RefreshRotationCategories();
  });
  const zero=page.locator('[data-rotation-phase="0"] [data-zero-capacity-category="Gamma"]');
  assert.equal(await zero.count(),1,'categoria zerada tem fieldset próprio');
  assert.equal(await zero.locator('legend').innerText(),'Gamma');
  assert.equal(await zero.locator('[data-slider-kind]').count(),0,'categoria zerada não mostra sliders');
  assert.equal(await zero.locator('input[data-category="Gamma"]').inputValue(),'0');
  assert.match(await zero.locator('.sp-capacity-cell').innerText(),/Vagas/);
  assert.equal(await zero.locator('input[data-category="Gamma"]').evaluate(el=>Math.round(el.getBoundingClientRect().height)),74,
    'a caixa de vagas zerada tem a mesma altura das demais');
  const capacityPositions=await page.evaluate(()=>{
    const rect=category=>{
      const label=document.querySelector('[data-rotation-phase="0"] input[data-category="'+category+'"]').closest('label');
      const input=label.querySelector('input');return {labelX:label.getBoundingClientRect().x,inputW:input.getBoundingClientRect().width};
    };return {active:rect('Alpha'),zero:rect('Gamma')};
  });
  assert(Math.abs(capacityPositions.active.labelX-capacityPositions.zero.labelX)<1 &&
    Math.abs(capacityPositions.active.inputW-capacityPositions.zero.inputW)<1,
    'Vagas e a caixa de quantidade alinham com as categorias ativas');
  assert.equal(await page.locator('input[data-category="Gamma"]').count(),1,'o input zerado não é clonado');
  assert(await zero.evaluate(el=>el.compareDocumentPosition(document.querySelector('[data-rotation-phase="0"] [data-slider-category="1"]')) & Node.DOCUMENT_POSITION_PRECEDING),
    'categoria zerada fica após os fieldsets ativos');
  await page.locator('#f2-slider-common-0').uncheck();
  assert.equal(await zero.locator('input[data-category="Gamma"]').count(),1,'modo comum preserva o slot zerado');
  await page.evaluate(()=>{
    capacityFixture.combinedCategories=['Alpha','Beta','Gamma'];capacityFixture.excludedCategories=[];
    document.querySelector('input[data-category="Gamma"]').value='8';
    window._f2RefreshRotationCategories();
  });
  assert.equal(await page.locator('[data-zero-capacity-category="Gamma"]').count(),0,'capacidade positiva reativa a categoria');
  assert.equal(await page.locator('[data-rotation-phase="0"] [data-slider-category="0"] input[data-category="Gamma"]').inputValue(),'8',
    'categoria reativada volta ao slot comum de vagas');
  await page.evaluate(()=>{
    capacityFixture.combinedCategories=['Alpha','Gamma'];capacityFixture.excludedCategories=['Beta'];
    document.querySelector('input[data-category="Beta"]').value='0';
    window._f2RefreshRotationCategories();
  });
  assert.equal(await page.locator('[data-zero-capacity-category="Beta"] input[data-category="Beta"]').inputValue(),'0',
    'outra categoria zerada desce para depois das ativas');
  assert.equal(await page.locator('input[data-category="Beta"]').count(),1);
  await page.evaluate(()=>window._f2SliderCommon(0,false));
  assert.deepEqual(await page.evaluate(()=>window._f2GetConfig().rotationCategoryRules.map(rule=>rule.category)),['Alpha','Gamma'],
    'categoria zerada fica fora das regras esportivas');
  await page.evaluate(()=>{
    capacityFixture.excludedCategories=['Órfã'];capacityFixture.combinedCategories=['Alpha','Beta','Gamma'];
    window._f2RefreshRotationCategories();
  });
  assert.equal(await page.locator('[data-zero-capacity-category]').count(),0,'excluída órfã não cria fieldset');
  await page.evaluate(()=>{
    const c=window.FORMAT2.defaultConfig('Beach Tennis');
    c.disputa='dupla';c.parceria='fixa';c.classifAtiva=false;c.eliminatoria.ativa=true;c.eliminatoria.openReiRainha=true;
    const t={...fixture,id:'synthetic-direct-opening',fmt2:c,combinedCategories:['Alpha','Beta'],
      participants:['Alpha','Beta'].flatMap(category=>Array.from({length:16},(_,i)=>
        ({uid:category+'-direct-'+i,displayName:category+' '+i,category}))),matches:[],rounds:[],groups:[]};
    window.fixture=t;window._f2MountInForm(document.querySelector('main'),t.sport,c,t);
  });
  assert.equal(await page.locator('[data-rotation-phase="0"]').count(),0,
    'sem classificatória anterior não há sliders da fase principal');
  assert(await page.locator('[data-rotation-phase="1"]').isVisible(),
    'a rodada de abertura possui controles próprios dentro da eliminatória');
  assert.match(await page.locator('#f2-rotation-preview-1-0').innerText(),/^Rei e Rainha/);
  await set('f2-rotation-size-1-0',8);
  let direct=await page.evaluate(()=>window._f2GetConfig());
  assert.equal(direct.classifAtiva,false);
  assert.equal(direct.eliminatoria.openReiRainha,true);
  assert.equal(direct.eliminatoria.formationCategoryRules[0].groupFormation.value,8);
  assert.match(await page.locator('#f2-rotation-preview-1-0').innerText(),/^Super Oito/);
  await set('f2-rotation-size-1-0',4);
  await set('f2-rotation-qualifiers-1-0',3);
  assert.equal(await page.locator('[data-rotation-phase="1"] .sp-opening-pairing-choice').count(),0,
    'com corte ímpar não há escolha de formação de duplas');
  await set('f2-rotation-qualifiers-1-0',4);
  assert.equal(await page.locator('[data-rotation-phase="1"] .sp-opening-pairing-choice').count(),1,
    'com quatro classificados a formação das duplas aparece junto do corte');
  assert(await page.locator('#f2-rotation-qualifiers-1-0').evaluate(el=>!!(el.compareDocumentPosition(document.querySelector('.sp-opening-pairing-choice')) & Node.DOCUMENT_POSITION_FOLLOWING)),
    'a escolha fica depois de Classificados por grupo');
  await set('f2-rotation-qualifiers-1-0',2);
  direct=await page.evaluate(()=>window._f2GetConfig());
  assert.equal(direct.eliminatoria.formationQualificationCategoryRules[0].perGroup,2);
  assert.equal(await page.locator('[data-rotation-phase="1"] .sp-opening-pairing-choice').count(),0,
    'com dois classificados o controle inteiro desaparece');
  assert.doesNotMatch(await page.locator('#f2-config-mount').innerHTML(),/window\._f2Formacao\('equilibrio'\)/,
    'com uma dupla por grupo o editor não oferece equilíbrio');
  await page.evaluate(()=>window._f2SliderCommon(1,true));
  assert.equal(await page.locator('#f2-slider-priority-1').count(),1,
    'modo comum explica qual medida do grupo fica fixa');
  assert.match(await page.locator('.sp-slider-priority-choice').last().innerText(),/Quando o número de vagas mudar/);
  await page.evaluate(()=>{window._f2ClassifAtiva(true);window._f2ClassifAtiva(false);});
  direct=await page.evaluate(()=>window._f2GetConfig());
  assert.equal(direct.classifAtiva,false);
  assert.equal(direct.eliminatoria.formationCategoryRules[0].groupFormation.value,4);
  assert.equal(direct.eliminatoria.formationQualificationCategoryRules[0].perGroup,2,
    'desligar a classificatória anterior preserva o corte da abertura');
  console.log('✓ Chromium: quatro sliders em duas linhas, modo comum padrão e personalização por categoria/fase, vínculo, erro sem truncamento, persistência, pontuação e simples');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
