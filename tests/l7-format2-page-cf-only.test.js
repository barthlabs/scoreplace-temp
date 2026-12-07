/* O formato é configurado no formulário comum de criação/edição. A rota antiga
 * só redireciona; a callable antiga continua exportada sem poder de escrita. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const router = read('js/router.js');
const ui = read('js/views/format2-ui.js');
const editor = read('js/views/create-tournament.js');
const server = read('functions-autodraw/index.js');
const route = router.slice(router.indexOf("case 'formato':"), router.indexOf("case 'participants':"));
assert.match(route, /_legacyFormatLinkTarget\s*=\s*String\(cleanParam\)/);
assert.ok(route.includes("window.location.replace('#novo-torneio/' + cleanParam)"));
assert.doesNotMatch(route, /renderFormatoPage/);
assert.match(editor, /window\.renderCreateTournamentPage = function \(container, editId\)/);
assert.match(editor, /_f2MountInEditForm\(\)/);
assert.match(editor, /_isUserOrgOrCoHost\(_routeTournament/);
assert.match(editor, /_legacyFormatLinkTarget = null/);
assert.match(ui, /window\._f2MountInForm = function/);
assert.match(ui, /window\._f2GetConfig = function/);
assert.doesNotMatch(ui, /renderFormatoPage|_f2ApplyPage|_callCF\('applyTournamentFormat'/);
assert.match(server, /exports\.applyTournamentFormat = onCall\(async \(\) => \{\s*throw new HttpsError\('failed-precondition'/);
const retired = server.slice(server.indexOf('exports.applyTournamentFormat = onCall'), server.indexOf('function _buildPhaseTieRuntime('));
assert.doesNotMatch(retired, /_gravaTorneio|runTransaction|compileToPhases|\.set\(|\.update\(/);
console.log('✓ formato usa a ficha única; rota antiga redireciona e callable não escreve');
