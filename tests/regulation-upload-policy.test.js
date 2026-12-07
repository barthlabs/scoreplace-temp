'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const policy = require('../js/domain/regulation-upload-policy');
const old = 'tour_1795032904592_b767e74d477070775d1086045c6bfe12';
const synthetic = ['tour_1790000000000_0123456789abcdef0123456789abcdef', 'tour_1790000000001_0123456789abcdef0123456789abcdef'];
for (const id of synthetic) {
  const t = {arbitros:[{uid:'ref',status:'confirmed'},{uid:'inv',status:'invited'}]};
  assert.equal(policy.effective(t,id),'organization');
  assert.equal(policy.canUpload(t,id,'ref',false),false);
  t.regulationUploadPolicy='organization_referees';
  assert.equal(policy.canUpload(t,id,'ref',false),true);
  assert.equal(policy.canUpload(t,id,'inv',false),false);
  assert.equal(policy.canUpload(t,id,'stranger',false),false);
  assert.equal(policy.canUpload(t,id,'owner',true),true);
  t.regulationUploadPolicy='invalid';
  assert.equal(policy.effective(t,id),null);
  assert.equal(policy.canUpload(t,id,'owner',true),false);
}
const legacy={arbitros:[{uid:'ref',status:'confirmed'}]};
assert.equal(policy.canUpload(legacy,old,'ref',false),true);
legacy.regulationUploadPolicy='organization';
assert.equal(policy.canUpload(legacy,old,'ref',false),false);
for (const file of ['js/views/rules.js','functions/tournament-regulation.js']) {
  const source=fs.readFileSync(path.join(__dirname,'..',file),'utf8');
  const authorization=file.startsWith('js/') ? source.slice(0,source.indexOf('window._releaseRegulationBlob'))
    : source.slice(source.indexOf('function authorize(t)'),source.indexOf('async function inspect(tx)'));
  assert(!authorization.includes(old),file+' não deve escolher permissão por ID');
}
console.log('PASS política de upload do regulamento: dois IDs, legado, valor explícito e falha fechada.');
