'use strict';
const assert = require('node:assert/strict');
const { sync } = require('../scripts/sync-operation-legacy-gate-targeted');

const names = ['a', 'b', 'c', 'd', 'e', 'f'];
const old = '2026-12-01T00:00:00Z';
const fresh = '2026-12-02T00:00:00Z';
const base = { normal:names.map(name => ({name,updateTime:old})), recovery:[{},{},{},{}] };
const live = names.map(name => ({name,state:'ACTIVE',buildConfig:{entryPoint:name},updateTime:name==='a'?fresh:old}));
const receipt = {entries:{a:{backendCommit:'sha',result:'success',mode:'only',deployedAt:'2026-12-02T00:01:00Z'}}};
const result = sync(base,receipt,live,['a'],'sha');
assert.equal(result.normal[0].updateTime,fresh);
assert.equal(result.normal[1].updateTime,old);
assert.equal(base.normal[0].updateTime,old);
assert.throws(() => sync(base,receipt,live,['b'],'sha'),/Function fora do escopo mudou/);
assert.throws(() => sync(base,{entries:{}},live,['a'],'sha'),/recibo direcionado inválido/);
assert.throws(() => sync(base,receipt,live,['a','a'],'sha'),/escopo ou manifesto inválido/);
console.log('✓ sincronização direcionada da trava regional');
