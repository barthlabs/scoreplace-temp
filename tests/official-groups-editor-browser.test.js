'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('@playwright/test');

(async()=>{
  const browser=await chromium.launch();
  try {
    const page=await browser.newPage();
    await page.setContent('<input id="edit-tournament-id" value="event-1">');
    await page.evaluate(()=>{
      const names=Array.from({length:8},(_,i)=>'Atleta '+(i+1));
      const t={id:'event-1',combinedCategories:['Fem A'],participants:names.map(name=>({name,category:'Fem A'})),
        officialGroupsByCategory:{'Fem A':[names.slice(0,4),names.slice(4)]}};
      window.AppStore={tournaments:[t],addTournament:async patch=>{
        Object.assign(t,patch);window.savedPatch=patch;return t.id;
      }};
      window._getTournamentCategories=t=>t.combinedCategories;
      window._computeStandings=(t,category)=>t.participants.filter(p=>p.category===category).map(p=>({name:p.name}));
    });
    await page.addScriptTag({path:path.resolve(__dirname,'../js/views/official-groups-editor.js')});
    await page.evaluate(()=>window._openOfficialGroupsEditor());
    const dialog=page.getByRole('dialog',{name:'Montar grupos formados'});
    assert.equal(await dialog.locator('.sp-og-group').count(),2);
    await dialog.getByRole('textbox',{name:'Nome do grupo 1'}).fill('Grupo Azul');
    await dialog.getByRole('button',{name:'Atleta 1'}).click();
    await dialog.getByRole('button',{name:'Atleta 5'}).click();
    await dialog.getByRole('button',{name:'Salvar grupos desta categoria'}).click();
    const saved=await page.evaluate(()=>window.savedPatch.officialGroupsByCategory['Fem A']);
    assert.deepEqual(await page.evaluate(()=>window.savedPatch.officialGroupNamesByCategory['Fem A']),['Grupo Azul','Grupo 2']);
    assert.equal(saved[0][0],'Atleta 5');
    assert.equal(saved[1][0],'Atleta 1');
    await page.evaluate(()=>window._openOfficialGroupsEditor());
    assert.equal(await page.getByRole('textbox',{name:'Nome do grupo 1'}).inputValue(),'Grupo Azul');
    await dialog.getByRole('button',{name:'Atleta 5'}).dragTo(dialog.getByRole('button',{name:'Atleta 6'}));
    assert.equal(await dialog.locator('.sp-og-group').first().locator('.sp-og-person').first().innerText(),'Atleta 6');
    assert.equal(await dialog.locator('.sp-og-group').last().locator('.sp-og-person').nth(1).innerText(),'Atleta 5');
    await page.evaluate(()=>{window.AppStore.tournaments[0].matches=[{id:'jogo'}];window._openOfficialGroupsEditor();});
    assert.match(await page.getByRole('dialog').innerText(),/grupos bloqueados/);
    assert.equal(await page.getByRole('button',{name:'Salvar grupos desta categoria'}).isDisabled(),true);
    await page.evaluate(()=>{const t=window.AppStore.tournaments[0];t.matches=[];t.officialGroupsByCategory={};window._openOfficialGroupsEditor();});
    const empty=page.getByRole('dialog');
    assert.equal(await empty.locator('.sp-og-pool-list .sp-og-person').count(),8);
    assert.equal(await empty.getByRole('button',{name:'Salvar grupos desta categoria'}).isDisabled(),true);
    await empty.locator('.sp-og-pool-list').getByRole('button',{name:'Atleta 1'}).dragTo(empty.locator('.sp-og-group').first().locator('.sp-og-person').first());
    assert.equal(await empty.locator('.sp-og-group').first().locator('.sp-og-person').first().innerText(),'Atleta 1');
    console.log('✓ montagem manual: leitura, troca, gravação e bloqueio após jogos');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
