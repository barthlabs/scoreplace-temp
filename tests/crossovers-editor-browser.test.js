'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('@playwright/test');
(async()=>{
  assert.match(fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8'),/js\/views\/crossovers-editor\.js\?v=/);
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:1050,height:850}});
    await page.setContent('<body style="background:#154e75;color:white;font-family:Arial,sans-serif"></body>');
    await page.addStyleTag({path:path.resolve(__dirname,'../css/phase-grid-editor.css')});
    await page.addScriptTag({path:path.resolve(__dirname,'../js/views/format2.js')});
    await page.evaluate(()=>{
      window._f2test={t:{officialGroupsByCategory:{A:Array.from({length:4},()=>[1,2,3,4]),B:Array.from({length:8},()=>[1,2,3,4])},officialGroupNamesByCategory:{A:['Azul','Verde','Amarelo','Vermelho']}},
        cfg:{eliminatoria:{}},locked:false};
      window._f2CrossoversContext=()=>window._f2test;
      window._f2ApplyCrossovers=(orders,mode,matchOrder,scope)=>{window._f2test.saved={orders,mode,matchOrder,scope};return true;};
    });
    await page.addScriptTag({path:path.resolve(__dirname,'../js/views/crossovers-editor.js')});
    await page.evaluate(()=>window._openTournamentCrossoversEditor());
    assert.equal(await page.locator('[data-close]').count(),1);
    assert.equal(await page.locator('[role="status"]').count(),1);
    assert.equal(await page.locator('.sp-cross-footer').count(),0);
    assert.equal(await page.locator('[data-close]').innerText(),'← Voltar');
    for(const width of [390,700,800,1050]){
      await page.setViewportSize({width,height:760});
      const geometry=await page.evaluate(()=>{
        const dialog=document.querySelector('.sp-cross-dialog'),box=dialog.getBoundingClientRect();
        const bad=Array.from(dialog.querySelectorAll('button,article,section,.sp-cross-title,.sp-cross-pair,.sp-cross-match-label')).filter(el=>{
          if(getComputedStyle(el).display==='none')return false;
          const rect=el.getBoundingClientRect();return rect.width>0&&(rect.left<box.left-1||rect.right>box.right+1);
        }).map(el=>el.className||el.tagName);
        return {bad,overflow:document.querySelector('.sp-cross-scroll').scrollWidth>document.querySelector('.sp-cross-scroll').clientWidth};
      });
      assert.deepEqual(geometry.bad,[],'sem elementos cortados em '+width+'px');
      assert.equal(geometry.overflow,false,'sem rolagem horizontal em '+width+'px');
    }
    await page.setViewportSize({width:390,height:500});
    const keepScroll=async(selector)=>{
      await page.locator('.sp-cross-scroll').evaluate(el=>{el.scrollTop=220;});
      const before=await page.locator('.sp-cross-scroll').evaluate(el=>el.scrollTop);
      await page.locator(selector).evaluate(el=>el.click());
      const after=await page.locator('.sp-cross-scroll').evaluate(el=>el.scrollTop);
      assert.equal(after,before,'rolagem preservada após '+selector);
    };
    await keepScroll('[data-mode="free"]');
    await keepScroll('[data-mode="structured"]');
    await keepScroll('[data-category="B"]');
    await page.locator('[data-category="B"]').focus();
    await keepScroll('[data-scope="general"]');
    assert.equal(await page.evaluate(()=>document.activeElement?.hasAttribute('data-close')),true,
      'quando a aba deixa de existir, o foco volta ao comando Voltar');
    await keepScroll('[data-scope="category"]');
    await page.locator('[data-close]').click();
    assert.equal(await page.locator('.sp-cross-dialog').count(),0,'Voltar cancela sem aplicar');
    assert.equal(await page.evaluate(()=>window._f2test.saved),undefined);
    await page.evaluate(()=>window._openTournamentCrossoversEditor());
    await page.setViewportSize({width:1050,height:850});
    if(process.env.CROSSOVERS_SCREENSHOT)await page.screenshot({path:process.env.CROSSOVERS_SCREENSHOT});
    assert.equal(await page.locator('.sp-cross-game').count(),2);
    assert.deepEqual(await page.locator('.sp-cross-group-name').allTextContents(),['Azul','Verde','Amarelo','Vermelho']);
    await page.locator('.sp-cross-group').nth(1).click();await page.locator('.sp-cross-group').nth(2).click();
    assert.deepEqual(await page.locator('.sp-cross-group-name').allTextContents(),['Azul','Amarelo','Verde','Vermelho']);
    await page.locator('.sp-cross-match').nth(2).dragTo(page.locator('.sp-cross-match').nth(0));
    assert.match(await page.locator('.sp-cross-match').first().textContent(),/J1\/J4/);
    await page.locator('[data-mode="free"]').click();
    assert.equal(await page.locator('.sp-cross-match[draggable="false"]').count(),3);
    await page.locator('[data-mode="structured"]').click();
    await page.locator('[data-category="B"]').click();
    assert.equal(await page.locator('.sp-cross-game').count(),4);
    await page.locator('[data-apply]').click();
    const saved=await page.evaluate(()=>window._f2test.saved);
    assert.deepEqual(saved.orders.A,[1,3,2,4]);assert.deepEqual(saved.orders.B,[1,2,3,4,5,6,7,8]);
    assert.deepEqual(saved.matchOrder,[2,1,0]);assert.equal(saved.mode,'structured');assert.equal(saved.scope,'category');
    await page.evaluate(()=>{window._f2test.t.officialGroupsByCategory.C=Array.from({length:4},()=>[1,2,3,4]);window._openTournamentCrossoversEditor();});
    await page.locator('[data-scope="general"]').click();
    await page.locator('[data-count="4"]').click();
    await page.locator('.sp-cross-group').nth(0).click();await page.locator('.sp-cross-group').nth(2).click();
    await page.locator('[data-apply]').click();
    const general=await page.evaluate(()=>window._f2test.saved);
    assert.deepEqual(general.orders.A,[3,2,1,4]);assert.deepEqual(general.orders.C,[3,2,1,4]);
    assert.deepEqual(general.orders.B,[1,2,3,4,5,6,7,8]);assert.equal(general.scope,'general');
    await page.evaluate(()=>{window._f2test.t.officialGroupsByCategory.C=Array.from({length:3},()=>[1,2,3,4]);window._openTournamentCrossoversEditor();});
    await page.locator('[data-category="C"]').click();
    assert.equal(await page.locator('[data-apply]').isDisabled(),true);
    assert.match(await page.locator('[role="status"]').innerText(),/Revise C/);
    await page.evaluate(()=>{delete window._f2test.t.officialGroupsByCategory.C;});
    await page.evaluate(()=>{window._f2test.locked=true;window._openTournamentCrossoversEditor();});
    assert.equal(await page.locator('[data-apply]').isDisabled(),true);
    assert.match(await page.locator('[role="status"]').innerText(),/Jogos já gerados/);
    await page.setViewportSize({width:390,height:760});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
    const form=await browser.newPage({viewport:{width:1200,height:850}});
    await form.setContent('<main id="f2-config-mount"></main>');
    for(const domain of ['standings','team-competition','phase-grid-plan'])await form.addScriptTag({path:path.resolve(__dirname,'../js/domain/'+domain+'.js')});
    for(const file of ['sport-rules','standings-core','super-eight-core','format2','tournaments-categories',
      'bracket-model','chaves','chaves-adapter','phases-engine','tournaments-utils','bracket-logic',
      'bracket-policy','tournaments-draw','schedule-poll','format2-ui','crossovers-editor'])
      await form.addScriptTag({path:path.resolve(__dirname,'../js/views/'+file+'.js')});
    await form.evaluate(()=>{
      const cfg=window.FORMAT2.defaultConfig('Beach Tennis');cfg.disputa='dupla';cfg.classifAtiva=false;
      Object.assign(cfg.eliminatoria,{ativa:true,openReiRainha:true,openingGroupSource:'formed',
        formationCategoryRules:[{category:'A',groupFormation:{mode:'size',value:4},rounds:3,destination:'elimination'}],
        formationQualificationCategoryRules:[{category:'A',perGroup:2}]});
      const t={id:'synthetic-edit',sport:'Beach Tennis',combinedCategories:['A'],fmt2:cfg,
        officialGroupsByCategory:{A:Array.from({length:4},(_,i)=>Array.from({length:4},(_,j)=>'P'+i+'-'+j))},
        officialGroupNamesByCategory:{A:['Um','Dois','Três','Quatro']},matches:[],rounds:[],groups:[]};
      window._f2MountInForm(document.getElementById('f2-config-mount'),'Beach Tennis',cfg,t);
    });
    await form.getByRole('button',{name:'Cruzamentos'}).click();
    await form.locator('.sp-cross-group').nth(1).click();await form.locator('.sp-cross-group').nth(2).click();
    await form.locator('.sp-cross-match').nth(2).click();await form.locator('.sp-cross-match').nth(0).click();
    await form.locator('[data-apply]').click();
    const persisted=await form.evaluate(()=>{const cfg=window._f2GetConfig();return {order:cfg.eliminatoria.officialGroupBracketGroupOrder.A,scope:cfg.eliminatoria.officialGroupBracketScope,
      matches:cfg.eliminatoria.openingMatchOrder,phase:window.FORMAT2.compileToPhases(cfg,{sport:'Beach Tennis',categories:['A'],officialGroupCounts:{A:4}}).phases[1].officialGroupBracketGroupOrder.A};});
    assert.deepEqual(persisted,{order:[1,3,2,4],scope:'category',matches:[2,1,0],phase:[1,3,2,4]});
    console.log('✓ tela Cruzamentos troca grupos/jogos, aplica geral ou por categoria e bloqueia pós-geração');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
