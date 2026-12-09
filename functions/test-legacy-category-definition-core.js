'use strict';
const C = require('./legacy-category-definition-core');
let pass = 0, fail = 0;
function ok(name, value) { if (value) pass++; else { fail++; console.error('✗ ' + name); } }
function bad(name, fn) { try { fn(); ok(name, false); } catch (_) { ok(name, true); } }

const legacy = { combinedCategories: ['Fem A', 'Masc B'] };
const resolved = C.resolve(legacy, [{ sourceKey: 'a', entry: { uid: 'u1', category: 'Fem A' } }]);
ok('projeta rótulos legados em IDs determinísticos', resolved.shouldPersist && resolved.definitions.length === 2 && resolved.definitions[0].id === C.idForLabel('Fem A'));
ok('projeção não inventa critérios ou exclusividade', resolved.definitions.every((definition) => definition.dimension === 'custom' && definition.exclusivityGroup === null && Object.keys(definition.criteria).length === 0));
ok('ponte aceita o rótulo legado e devolve somente ID', resolved.categoryIdForLegacyLabel('Fem A') === C.idForLabel('Fem A'));
const general = C.resolve({}, [{ sourceKey: 'a', entry: { uid: 'u1' } }]);
ok('elenco antigo sem categoria ganha Geral explícita', general.defaultCategoryId && general.categoryIdForLegacyLabel('') === general.defaultCategoryId);
const typed = C.resolve({ categoryDefinitions: [{ id: 'fem-a', label: 'Fem A', dimension: 'skill', exclusivityGroup: 'skill', criteria: {} }] }, []);
ok('definição tipada existente não é regravada', !typed.shouldPersist && typed.source === 'existing');
const storedLegacyDefinitions = [{ id: 'legacy-fem-a', label: 'Fem A', enabled: true,
  exclusivityGroup: 'skill', criteria: { skill: { allowed: ['A'] } } }];
const storedLegacyJson = JSON.stringify(storedLegacyDefinitions);
const compatible = C.normalizePersistedDefinitions(storedLegacyDefinitions);
ok('leitura completa dimensão ausente como custom sem regravar o original', compatible[0].dimension === 'custom' &&
  JSON.stringify(storedLegacyDefinitions) === storedLegacyJson);
ok('compatibilidade preserva critérios e exclusividade', compatible[0].criteria.skill.allowed[0] === 'A' &&
  compatible[0].exclusivityGroup === 'skill' && compatible[0].enabled === true);
for (const missing of [undefined, null, '']) {
  const candidate = [{ id: 'cat-a', label: 'Categoria A', dimension: missing }];
  ok('dimension ausente ' + String(missing) + ' usa custom', C.normalizePersistedDefinitions(candidate)[0].dimension === 'custom');
}
bad('dimensão explicitamente inválida continua rejeitada', () => C.normalizePersistedDefinitions([
  { id: 'cat-a', label: 'Categoria A', dimension: 'Age' }
]));
bad('campo desconhecido continua rejeitado', () => C.normalizePersistedDefinitions([
  { id: 'cat-a', label: 'Categoria A', injected: true }
]));
const existingResolution = C.resolve({ combinedCategories: ['Fem A'], categoryDefinitions: storedLegacyDefinitions }, []);
ok('resolver existente preserva ID e não agenda migração', existingResolution.source === 'existing' &&
  existingResolution.shouldPersist === false && existingResolution.definitions[0].id === 'legacy-fem-a' &&
  JSON.stringify(storedLegacyDefinitions) === storedLegacyJson);
const projected = C.projectedDefinitions({ combinedCategories: ['Fem A', 'Masc B'] }, []).definitions;
const preserved = C.preserveExistingByLabel(storedLegacyDefinitions, projected);
ok('rótulo existente mantém ID e esquema cru; rótulo novo usa custom', preserved.length === 2 &&
  preserved[0].id === 'legacy-fem-a' && !Object.prototype.hasOwnProperty.call(preserved[0], 'dimension') &&
  preserved[1].dimension === 'custom');
const removedCategoryReservationId = C.projectedDefinitions({ combinedCategories: ['Fem A'] }, []).definitions[0].id;
ok('ID projetado de reserva legada permanece determinístico', removedCategoryReservationId === C.idForLabel('Fem A'));
bad('bloqueia rótulos diferentes que colidem após normalização', () => C.resolve({ combinedCategories: ['Fem A', 'fem a'] }, []));
console.log((fail ? '❌' : '✅') + ' legacy-category-definition-core: ' + pass + ' ok, ' + fail + ' falharam');
process.exit(fail ? 1 : 0);
