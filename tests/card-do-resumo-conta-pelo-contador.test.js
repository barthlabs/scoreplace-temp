'use strict';

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

const coreSource = fs.readFileSync(path.join(root, 'functions-autodraw/tournament-summary-core.js'), 'utf8');
assert.match(coreSource, /H\.activeRegistrationsCount/,
  'a contagem de inscrições continua separada do total de competidores do detalhe');
const { buildSummary, helpersComInscricoes } = require('../functions-autodraw/tournament-summary-core');

const helpers = {
  progress: () => ({ total: 0, completed: 0, pct: 0 }),
  competitors: t => ({ people: t.participants.length + (t.placeholderReservations || []).length, teams: t.participants.length / 2 }),
  waitlistPeople: t => (t.waitlist || []).length
};
const canonicalRoot = {
  name: 'Neon', categories: ['A'], participants: [{ uid: 'confirmed' }], waitlist: [],
  canonicalRegistrationMigration: { fingerprint: 'native', registrationCount: 2 }
};
const canonicalHelpers = helpersComInscricoes(canonicalRoot, helpers, [
  { registrationId: 'r1', participantKey: 'p1', status: 'confirmed' },
  { registrationId: 'r2', participantKey: 'p2', status: 'pending' }
]);
const transient = { ...canonicalRoot, participants: [{ uid: 'confirmed' }], waitlist: [],
  placeholderReservations: [{ id: 'placeholder' }] };
const summary = buildSummary(canonicalRoot, 'neon', canonicalHelpers, transient);
assert.equal(summary.competitorsCount, 2, 'total público vem do helper oficial e inclui a reserva');
assert.equal(summary.waitlistCount, 0);
assert.equal(summary.participantsCount, 2, 'contador legado de inscrições mantém o significado anterior');
assert.equal(summary.competitorsCountVersion, 2);
assert.equal(summary.categoryCount, 1);

const semProjection = buildSummary(canonicalRoot, 'neon', canonicalHelpers);
assert.equal(semProjection.competitorsCount, null);
assert.equal(semProjection.waitlistCount, null);
assert.equal(semProjection.participantsCount, null);
assert.equal(Object.hasOwn(semProjection, 'competitorsCountVersion'), false,
  'fingerprint sem projeção nunca recebe certificação v2');

const legado = buildSummary({ name: 'Outro', categories: ['A', 'B'], participants: [{}, {}] }, 'outro', helpers);
assert.equal(legado.participantsCount, 2);
assert.equal(legado.competitorsCount, 2);
assert.equal(legado.categoryCount, 2);
assert.deepEqual(legado.categoryNames, ['A', 'B'], 'categoria legada continua preservando a lista existente');
assert.equal(legado.competitorsCountVersion, 2);
const categories = buildSummary({ name: 'Com categorias', categories: [],
  categoryDefinitions: [{ label: 'A' }, { label: 'B', enabled: true }, { label: 'C', enabled: false }],
  participants: [] }, 'categories', helpers);
assert.equal(categories.categoryCount, 2, 'categoria canônica ativa prevalece sobre categories legado');
assert.deepEqual(categories.categoryNames, ['A', 'B']);

const todos = fs.readFileSync(path.join(root, 'js/views/todos-torneios.js'), 'utf8');
assert.match(todos, /competitorsCountVersion === 2[\s\S]*competitorsCount/);
assert.doesNotMatch(todos, /participantsCount/, 'lista administrativa não usa contador legado de inscrições');

const dashboard = fs.readFileSync(path.join(root, 'js/views/dashboard.js'), 'utf8');
assert.match(dashboard, /typeof t\.participantsCount === 'number' && isFinite\(t\.participantsCount\) \? t\.participantsCount : null/,
  'enquete não transforma total de inscritos desconhecido em zero');
assert.match(dashboard, /_pTotalLabel = _pTotal == null \? '—' : _pTotal/,
  'enquete mostra estado pendente em vez de denominador falso');

console.log('✅ resumo e card usam contagens v2 certificadas');
