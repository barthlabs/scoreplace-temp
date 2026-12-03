// Gera screenshots de loja (telas do app) com usuário/dados FAKE genéricos.
// Headless Chromium (Playwright, mesmo do prerender) → PNGs em store-assets/.
// Sem dados reais: todas as telas usam uma sessão e um torneio de demonstração locais.
// Uso: node tools/store-shots.js   (JAVA/ANDROID não necessários)
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('@playwright/test');

const ROOT = path.resolve(__dirname, '..');
// DEVICE=play (default, Google Play) | apple (iPhone 6.9" 1290x2796) | ipad (13" 2064x2752)
const DEV = process.env.DEVICE || 'play';
const CFG = ({
  play:  { ctx: { viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, colorScheme: 'dark', userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' }, dir: '' },
  apple: { ctx: { viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, colorScheme: 'dark', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' }, dir: 'apple' },
  ipad:  { ctx: { viewport: { width: 1032, height: 1376 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'dark', userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' }, dir: 'ipad' },
})[DEV];
const OUT = path.join(ROOT, 'store-assets', CFG.dir);
fs.mkdirSync(OUT, { recursive: true });
const DEMO_TOURNAMENT = (() => {
  const source = require(path.join(ROOT, 'tests/fixtures/prod-tournaments.json'))
    .find(t => t.id === 'tour_1787057094560');
  if (!source) throw new Error('Torneio de demonstração não encontrado');
  const t = JSON.parse(JSON.stringify(source));
  const names = new Set();
  const collect = value => {
    if (typeof value === 'string') value.split('/').forEach(part => {
      const name = part.trim();
      if (name && !/^(bye|a definir|aguardando|vencedor|—|-|–|\?)$/i.test(name)) names.add(name);
    });
  };
  t.matches.forEach(m => [m.p1, m.p2, m.winner].forEach(collect));
  t.participants.forEach(p => [p.name, p.displayName, p.p1Name, p.p2Name].forEach(collect));
  const replacements = [...names].sort((a,b) => b.length - a.length)
    .map((name,i) => [name, 'Demo ' + String(i + 1).padStart(2,'0')]);
  const scrub = value => {
    if (typeof value === 'string') {
      for (const [name, demo] of replacements) value = value.split(name).join(demo);
      return value;
    }
    if (Array.isArray(value)) return value.map(scrub);
    if (value && typeof value === 'object') {
      for (const key of Object.keys(value)) value[key] = scrub(value[key]);
    }
    return value;
  };
  scrub(t);
  t.id = 'tour_1700000000000_00000000000000000000000000000000';
  t.name = 'Copa Demonstração';
  t.organizerName = 'Equipe Demonstração';
  t.organizerEmail = 'demo@scoreplace.app';
  t.creatorUid = 'demo-uid';
  t.organizerId = 'demo-uid';
  t.venue = 'Arena Demonstração';
  t.venuePlaceId = '';
  t.venueLat = null;
  t.venueLon = null;
  t.coverPhotoData = null;
  t.venuePhotoUrl = null;
  t.isPublic = false;
  return t;
})();
const PORT = 9878;
const MIME = { '.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon','.woff2':'font/woff2' };

function serve() {
  return http.createServer((req, res) => {
    let u = decodeURIComponent((req.url || '/').split('?')[0]);
    if (u === '/') u = '/index.html';
    const fp = path.join(ROOT, u);
    if (!fp.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
    fs.readFile(fp, (err, data) => {
      if (err) { res.writeHead(404); res.end('nf'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
      res.end(data);
    });
  }).listen(PORT);
}

// injeta sessão fake (usuário genérico) + flag nativa + esconde "instalar app"
const FAKE_SESSION = (platform) => {
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => platform };
  const AS = window.AppStore;
  AS.currentUser = { uid: 'demo-uid', email: 'demo@scoreplace.app', displayName: 'Bruno Demo',
    photoURL: '', plan: 'free', friends: ['a','b','c','d','e'], preferredSports: ['Beach Tennis','Padel'],
    notifyLevel: 'todas', gender: 'masculino', city: 'São Paulo',
    preferredLocations: [ { label: 'Arena Beach Sports', lat: -23.561, lng: -46.656 }, { label: 'Clube de Tênis Central', lat: -23.588, lng: -46.632 } ] };
  window.currentUser = AS.currentUser;
  window._authStateResolved = true;
  const st = document.createElement('style');
  st.textContent = '[data-install-app-btn]{display:none!important}';
  document.head.appendChild(st);
  // tema ESCURO (a cara do app) — força independente do prefers-color-scheme
  document.documentElement.setAttribute('data-theme', 'dark');
  try { localStorage.setItem('scoreplace_theme', 'dark'); } catch (e) {}
};

const goHash = async (page, hash) => {
  await page.evaluate((h) => { location.hash = h; if (typeof window.handleRoute === 'function') window.handleRoute(); }, hash);
  await page.waitForTimeout(900);
  await page.evaluate(() => { document.querySelectorAll('[data-install-app-btn]').forEach(b => b.remove()); window.scrollTo(0, 0); });
};

async function shot(page, name) {
  await page.waitForTimeout(300);
  const p = path.join(OUT, name);
  await page.screenshot({ path: p });
  console.log('  ✓', name);
}

async function main() {
  const server = serve();
  const browser = await chromium.launch();
  const ctx = await browser.newContext(CFG.ctx);
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('  [pageerror]', String(e).slice(0, 120)));

  console.log('carregando app…');
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.AppStore && window._t && window.renderBracket, null, { timeout: 20000 });
  await page.evaluate(FAKE_SESSION, DEV === 'play' ? 'android' : 'ios');
  await page.evaluate(t => {
    window.AppStore.tournaments = [t];
    window.AppStore.publicDiscovery = [];
  }, DEMO_TOURNAMENT);

  // ---- 1. INÍCIO (dashboard) ----
  console.log('01 dashboard');
  await goHash(page, '#dashboard');
  await shot(page, 'phone-01-inicio.png');

  // ---- 2. NOVO TORNEIO ----
  console.log('02 novo torneio');
  await goHash(page, '#novo-torneio');
  await shot(page, 'phone-02-novo-torneio.png');

  // ---- 3. CHAVEAMENTO (torneio local fictício) ----
  console.log('03 chaveamento');
  const brId = await page.evaluate(() => {
    const AS = window.AppStore;
    const pools = [].concat(AS.tournaments || [], AS.publicDiscovery || []);
    const hasBr = t => (Array.isArray(t.matches) && t.matches.length) || (Array.isArray(t.rounds) && t.rounds.length) || (Array.isArray(t.groups) && t.groups.length);
    // prefere ELIMINATÓRIA SIMPLES pura (sem grupos), com mais jogos (chave cheia)
    const elim = pools.filter(t => hasBr(t) && /elimina/i.test(t.format || '') && !/grupo/i.test(t.format || '')).sort((a, b) => (b.matches ? b.matches.length : 0) - (a.matches ? a.matches.length : 0));
    const t = (elim[0] || pools.filter(hasBr)[0]);
    if (!t) return null;
    return t.id;
  });
  if (brId) {
    await page.evaluate((id) => { const vc = document.getElementById('view-container'); window.renderBracket(vc, id); }, brId);
    await page.waitForTimeout(1200);
    await page.evaluate(() => {
      const firstRound = document.querySelector('.bracket-scroll-container');
      window.scrollTo(0, firstRound ? firstRound.getBoundingClientRect().top + window.scrollY - 225 : 0);
    });
    await shot(page, 'phone-03-chaveamento.png');
  } else { console.log('  (sem torneio com bracket)'); }

  // ---- 4. PLACAR AO VIVO (abre o live scoring de um jogo anonimizado) ----
  console.log('04 placar ao vivo');
  if (brId) {
    const mid = await page.evaluate((id) => {
      const t = [].concat(window.AppStore.tournaments || [], window.AppStore.publicDiscovery || []).find(x => x.id === id);
      const all = window._collectAllMatches ? window._collectAllMatches(t) : (t.matches || []);
      const m = all.find(x => x && x.id && x.p1 && x.p2 && !/bye/i.test(String(x.p1) + String(x.p2)));
      if (m && typeof window._openLiveScoring === 'function') { window._openLiveScoring(id, m.id); return m.id; }
      return null;
    }, brId);
    await page.waitForTimeout(1600);
    await page.evaluate(() => { document.querySelectorAll('[data-install-app-btn]').forEach(b => b.remove()); });
    await shot(page, 'phone-04-placar-ao-vivo.png');
    console.log('  match:', mid);
    // fecha o overlay do placar (senão cobre as próximas telas)
    await page.evaluate(() => {
      if (typeof window._closeLiveScoring === 'function') { try { window._closeLiveScoring(); } catch (e) {} }
      ['live-scoring-overlay', 'casual-match-overlay'].forEach(id => { const el = document.getElementById(id); if (el) el.remove(); });
    });
    await page.waitForTimeout(400);
  }

  // ---- 5. PLACE (locais preferidos) ----
  console.log('05 place');
  await goHash(page, '#place');
  await page.waitForTimeout(1800); // deixa o auto-geolocate falhar (headless) e cair na seção preferidos
  await page.evaluate(() => { document.querySelectorAll('[data-install-app-btn]').forEach(b => b.remove()); window.scrollTo(0, 0); });
  await shot(page, 'phone-05-place.png');

  // ---- 6. ESTATÍSTICAS (torneios fake → stats populado) ----
  console.log('06 estatísticas');
  await goHash(page, '#dashboard');
  await page.evaluate(() => {
    const AS = window.AppStore;
    const you = AS.currentUser.displayName;
    // registros no schema do matchHistory persistente (players[].uid === uid)
    const rec = (i, type, win, myP, oP, myG, oG, myS, oS) => ({
      matchType: type, winnerTeam: win ? 1 : 2, sport: (i % 3 === 0 ? 'Padel' : 'Beach Tennis'),
      finishedAt: '2026-06-' + String(10 + i).padStart(2, '0') + 'T10:00:00Z',
      players: [{ uid: 'demo-uid', team: 1, name: you }, { uid: 'opp' + i, team: 2, name: 'Jogador ' + String(i).padStart(2, '0') }],
      stats: { team1: { points: myP, games: myG, sets: myS }, team2: { points: oP, games: oG, sets: oS } }
    });
    const recs = [
      rec(1, 'casual', true, 24, 18, 6, 3, 1, 0), rec(2, 'casual', true, 28, 22, 7, 5, 1, 0),
      rec(3, 'casual', false, 16, 24, 3, 6, 0, 1), rec(4, 'casual', true, 24, 15, 6, 2, 1, 0),
      rec(5, 'tournament', true, 24, 20, 6, 4, 1, 0), rec(6, 'tournament', true, 24, 17, 6, 3, 1, 0),
      rec(7, 'tournament', false, 19, 24, 4, 6, 0, 1), rec(8, 'tournament', true, 24, 21, 6, 4, 1, 0),
      rec(9, 'tournament', true, 22, 20, 7, 5, 1, 0)
    ];
    try { localStorage.setItem('scoreplace_casual_history_v2', JSON.stringify(recs)); } catch (e) {}
    if (typeof window._showPlayerStats === 'function') window._showPlayerStats(you);
  });
  await page.waitForTimeout(1400);
  await page.evaluate(() => { document.querySelectorAll('[data-install-app-btn]').forEach(b => b.remove()); });
  await shot(page, 'phone-06-estatisticas.png');

  await browser.close();
  server.close();
  console.log('OK — PNGs em store-assets/');
}

main().catch(e => { console.error('FALHOU:', e); process.exit(1); });
