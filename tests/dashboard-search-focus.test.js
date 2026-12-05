'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('@playwright/test');

const root = path.join(__dirname, '..');
const dash = fs.readFileSync(path.join(root, 'js/views/dashboard.js'), 'utf8');
const store = fs.readFileSync(path.join(root, 'js/store.js'), 'utf8');
function slice(source, start, end) {
  const a = source.indexOf(start), b = source.indexOf(end, a + start.length);
  assert(a >= 0 && b > a, `source section not found: ${start}`);
  return source.slice(a, b);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.SCOREPLACE_TEST_CHROME || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
    await page.setContent(`<!doctype html><style>
      body{margin:0}#topbar{position:fixed;top:0;height:60px;background:#111;width:100%;z-index:2}
      #fbwrap-dashTourn{position:sticky;top:60px;height:60px;background:#224;z-index:1}
      .intro{height:1250px}.cards-grid{display:grid;gap:10px}
      .card{height:150px;border:1px solid #888}
      #novidades-section[data-nov-collapsed="1"] .cards-grid{display:none!important}
      .footer{height:400px}
    </style><div id="topbar"></div><main id="view-container">
      <div id="fbwrap-dashTourn"><input id="dash-search-input"><input id="dash-sort" value="order-desc"><input id="dash-gender" value="all"><input id="dash-sport" value="all"></div>
      <div class="intro">Introdução</div>
      <details><summary>Ocultos</summary><div class="card" id="hidden-hit" data-search-blob="alvo oculto">Oculto</div></details>
      <section id="novidades-section" data-nov-collapsed="1"><div class="cards-grid" id="novidades-grid">
        <div class="card" id="unmatched" data-search-blob="outro torneio">Outro</div>
        <div class="card" id="first-hit" data-search-blob="alvo primeiro">Primeiro</div>
        <div class="card" id="second-hit" data-search-blob="alvo segundo">Segundo</div>
      </div></section><div class="footer"></div></main>`);
    await page.addScriptTag({ content: slice(store, 'window._stickyFilterKeepRoom = function', '// v2.6.108: normaliza') });
    await page.addScriptTag({ content: slice(dash, 'window._setDashSearch = function', '// ⭐ 2.0.91') });
    await page.addScriptTag({ content: 'function _persistDashSport() {}\n' + slice(dash, 'window._dashApplyCanonical = function', '// v0.16.73: removidos') });
    await page.addScriptTag({ content: slice(dash, 'window._dashRerender = function', '// v2.8.46: busca da dashboard') });
    await page.addScriptTag({ content: slice(dash, 'function _buscaAbreTudo(abrir)', '// ── PRÉVIA DAS SEÇÕES FECHADAS') });
    await page.evaluate(() => {
      window._filterBarState={dashTourn:{search:''}};
      window._dashCanonLast={sort:'order-desc',gender:'all',sport:'all',search:''};
      window._dashRerenderReal=window._dashRerender;
      window.renderDashboard=()=>{};
      document.documentElement.style.setProperty('--scroll-anchor','calc(60px + 60px + 12px)');
    });
    const state = () => page.evaluate(() => ({
      y:window.scrollY,
      first:document.getElementById('first-hit').getBoundingClientRect().top,
      second:document.getElementById('second-hit').getBoundingClientRect().top,
      firstBottom:document.getElementById('first-hit').getBoundingClientRect().bottom,
      closed:!document.querySelector('details').open,
      opened:document.getElementById('novidades-section').getAttribute('data-nov-collapsed'),
      unmatched:document.getElementById('unmatched').style.display
    }));
    await page.evaluate(() => {
      window.scrollTo(0,900);
      window._filterBarState.dashTourn.search='alvo';
      document.getElementById('dash-search-input').value='alvo';
      window._setDashSearch('alvo');
    });
    let s = await state();
    assert.equal(s.opened,'0','buscar abre a seção antes de escolher o card');
    assert.equal(s.unmatched,'none','buscar esconde os cartões sem correspondência');
    assert.equal(s.closed,true,'seção details continua fechada');
    assert(Math.abs(s.first-132)<4 && s.second>s.firstBottom,
      `busca direta deve alinhar a primeira ocorrência e deixar a segunda abaixo: ${JSON.stringify(s)}`);

    await page.evaluate(() => {
      document.getElementById('second-hit').setAttribute('data-search-blob','outro segundo');
      window.scrollTo(0,900);
      window._filterBarState.dashTourn.search='primeiro';
      document.getElementById('dash-search-input').value='primeiro';
      window._setDashSearch('primeiro');
    });
    s = await state();
    assert(Math.abs(s.first-132)<4,'resultado único perto do fim não sofre clamp de scroll');
    await page.evaluate(() => {
      document.getElementById('second-hit').setAttribute('data-search-blob','alvo segundo');
      window._filterBarState.dashTourn.search='alvo';
      document.getElementById('dash-search-input').value='alvo';
      window._setDashSearch('alvo');
    });

    await page.evaluate(() => { window.scrollTo(0,350); window._applyDashSearchInPlace(false); });
    assert(Math.abs((await state()).y-350)<3,'atualização automática com busca ativa preserva rolagem');
    await page.evaluate(() => { window.scrollTo(0,420); window._dashRerenderReal(); });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
    assert(Math.abs((await state()).y-420)<3,'sort ou filtro com busca ativa preserva rolagem');
    await page.evaluate(() => {
      window.scrollTo(0,480);
      window._dashCanonLast={sort:'order-desc',gender:'all',sport:'all',search:'alvo'};
      document.getElementById('dash-sort').value='name-asc';
      window._dashApplyCanonical();
    });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
    assert(Math.abs((await state()).y-480)<3,'mudança real de ordenação com busca ativa não volta ao topo');

    await page.evaluate(() => {
      window.scrollTo(0,850);
      window._dashSearch='';
      window._dashCanonLast.search='';
      window._filterBarState.dashTourn.search='alvo';
      document.getElementById('dash-search-input').value='alvo';
      window._dashApplyCanonical();
    });
    s = await state();
    assert(Math.abs(s.first-132)<4,'barra canônica alinha o primeiro resultado');

    await page.evaluate(() => {
      window.scrollTo(0,450);
      window._filterBarState.dashTourn.search='';
      document.getElementById('dash-search-input').value='';
      window._dashApplyCanonical();
    });
    assert(Math.abs((await state()).y-450)<3,'limpar busca mantém a posição manual');
    console.log('✓ dashboard: primeira ocorrência, barra canônica, seção recolhida, atualização e limpeza');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
