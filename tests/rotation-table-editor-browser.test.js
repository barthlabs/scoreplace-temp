'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage();
    await page.setContent('<main id="f2-config-mount"></main>');
    const root=path.resolve(__dirname,'..');
    for(const domain of ['standings','team-competition','phase-grid-plan'])
      await page.addScriptTag({path:path.join(root,'js/domain',domain+'.js')});
    for(const file of ['sport-rules','standings-core','super-eight-core','format2','tournaments-categories',
      'bracket-model','chaves','chaves-adapter','phases-engine','tournaments-utils','bracket-logic','bracket-policy',
      'tournaments-draw','schedule-poll','format2-ui'])
      await page.addScriptTag({path:path.join(root,'js/views',file+'.js')});
    await page.evaluate(()=>{
      window._t=key=>({'format2.rotationTableTitle':'Tabela de confrontos',
        'format2.fixedEightTable':'Tabela fixa A–H para grupos de oito (5 ou 7 rodadas)'})[key] || key;
      const cfg=FORMAT2.defaultConfig('Beach Tennis');
      cfg.parceria='rotation_groups_8';cfg.rodadas.n=5;
      window.fixture={id:'synthetic-a',sport:'Beach Tennis',participants:[],matches:[],rounds:[],groups:[],fmt2:cfg};
      _f2MountInForm(document.querySelector('main'),fixture.sport,cfg,fixture);
    });
    const toggle=page.locator('#f2-fixed-eight-table');
    assert.equal(await toggle.count(),1,'escolha aparece uma vez no rodízio');
    await toggle.check();
    assert.equal(await page.evaluate(()=>_f2GetConfig().rotationTable),'fixed_eight_ah');
    assert.equal(await page.evaluate(()=>_f2RotationConfigError()),'');
    await page.evaluate(()=>_f2SliderPartnership(true));
    assert.equal(await page.evaluate(()=>_f2GetConfig().parceria),'rotation_groups');
    assert(await toggle.isChecked(),'tabela fixa permanece escolhida no rodízio por categoria');
    assert.equal(await page.evaluate(()=>_f2RotationConfigError()),'',
      'a escolha continua válida ao alternar o modo');
    await page.evaluate(()=>_f2TeamForm('rotation_groups_8'));
    assert(await toggle.isChecked(),'tabela fixa permanece ao voltar ao rodízio de oito');
    await page.evaluate(()=>_f2TeamForm('montadas'));
    assert.equal(await page.evaluate(()=>_f2GetConfig().rotationTable),undefined,
      'sair do rodízio remove a tabela fixa');
    await page.evaluate(()=>_f2TeamForm('rotation_groups_8'));
    await toggle.check();
    await page.evaluate(()=>_f2MountInForm(document.querySelector('main'),fixture.sport,_f2GetConfig(),fixture));
    assert(await page.locator('#f2-fixed-eight-table').isChecked(),'escolha reaparece ao abrir');
    await page.evaluate(()=>_f2MountInForm(document.querySelector('main'),fixture.sport,_f2GetConfig(),
      {...fixture,matches:[{phaseIndex:0}]}));
    assert(await page.locator('#f2-fixed-eight-table').isDisabled(),'fase sorteada congela a escolha');
    console.log('PASS editor: escolha única, salva, reabre e congela após sorteio.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
