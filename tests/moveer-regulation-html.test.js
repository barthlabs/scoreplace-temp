'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {chromium}=require('@playwright/test');
const root=path.resolve(__dirname,'..');
const base=path.join(root,'assets/regulamentos/moveer-2026');
const pdf=Buffer.from('%PDF-1.4\nMOVEER synthetic\n%%EOF');
const sha=crypto.createHash('sha256').update(pdf).digest('hex');
(async()=>{
 const browser=await chromium.launch();
 try {
  const page=await browser.newPage({viewport:{width:390,height:850}});
  await page.route('https://scoreplace.test/**',route=>{
   const url=new URL(route.request().url());
   if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<main id="view"></main>'});
   const file=path.join(root,url.pathname);
   if(!file.startsWith(base)||!fs.existsSync(file))return route.abort();
   return route.fulfill({contentType:file.endsWith('.ttf')?'font/ttf':'text/html',body:fs.readFileSync(file)});
  });
  await page.goto('https://scoreplace.test/');
  await page.addScriptTag({path:path.join(root,'js/views/rules.js')});
  await page.evaluate(({sha,base64,size})=>{
   const t={id:'tour_1795032904592_b767e74d477070775d1086045c6bfe12',arbitros:[{uid:'ref',status:'confirmed'},{uid:'inv',status:'invited'}]};
   const r={version:1,revision:'00000000-0000-4000-8000-000000000001',contentType:'application/pdf',fileName:'Regulamento_MOVEER_Fim_de_Ano_Final_v2.pdf',sizeBytes:size,sha256:sha,storagePath:'tournamentRegulations/'+t.id+'/00000000-0000-4000-8000-000000000001.pdf'};
   window.AppStore={currentUser:null};window._souOrganizador=()=>false;window._renderBackHeader=()=>'';
   window.FirestoreDB={loadTournamentRegulationFile:async()=>({regulation:r,base64})};
   window._renderMoveerRegulationHtml(document.querySelector('#view'),t,r,'');
   window._moveerTest={t,r};
  },{sha,base64:pdf.toString('base64'),size:pdf.length});
  await page.locator('[data-regulation-reader] article.regulation-document').waitFor();
  assert.equal(await page.locator('iframe[data-regulation-document]').count(),0);
  assert.equal(await page.locator('[data-regulation-upload]').count(),0);
  assert.deepEqual(await page.locator('.moveer-regulation-actions').locator('a,button').allTextContents(),['Baixar','Imprimir']);
  assert.equal(await page.locator('[data-regulation-download]').getAttribute('download'),'Regulamento_MOVEER_Fim_de_Ano_Final_v2.pdf');
  assert(await page.locator('[data-regulation-reader] h2').count()>=18);
  assert.equal(await page.locator('[data-regulation-reader] table').count(),2);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'sem rolagem horizontal na largura do celular');
  const font=await page.locator('[data-regulation-reader] article').evaluate(el=>getComputedStyle(el).fontFamily);
  assert.match(font,/Carlito/);
  await page.locator('[data-regulation-print]').click();
  await page.locator('iframe[title="Impressão do regulamento"]').waitFor({state:'attached'});
  assert.equal(await page.locator('iframe[data-regulation-document]').count(),0);
  await page.setViewportSize({width:1200,height:850});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.evaluate(()=>{AppStore.currentUser={uid:'ref'};const {t,r}=_moveerTest;document.querySelector('#view').innerHTML=_regulationControls(t,r)});
  assert.equal(await page.locator('[data-regulation-upload]').count(),1,'árbitro confirmado pode substituir');
  await page.evaluate(()=>{const {t,r}=_moveerTest;document.querySelector('#view').innerHTML=_regulationControls({...t,id:'tour_1790000000000_0123456789abcdef0123456789abcdef'},r)});
  assert.equal(await page.locator('[data-regulation-upload]').count(),0,'árbitro de outro torneio não ganha o controle MOVEER');
  await page.evaluate(()=>{AppStore.currentUser={uid:'inv'};const {t,r}=_moveerTest;document.querySelector('#view').innerHTML=_regulationControls(t,r)});
  assert.equal(await page.locator('[data-regulation-upload]').count(),0,'árbitro convidado não pode substituir');
  console.log('PASS MOVEER HTML: texto e tabelas, largura responsiva, Carlito, baixar/imprimir e papéis.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
