'use strict';
const assert = require('node:assert/strict');
const policy = require('../js/domain/regulation-upload-policy');
for (const id of ['tour_1795032904592_b767e74d477070775d1086045c6bfe12','tour_1790000000000_0123456789abcdef0123456789abcdef']) {
  for (const stored of [undefined,'organization','organization_referees','invalid']) {
    const t={arbitros:[{uid:'ref',status:'confirmed'},{uid:'inv',status:'invited'}]};
    if(stored!==undefined)t.regulationUploadPolicy=stored;
    assert.equal(policy.effective(t,id),'organization_referees');
    assert.equal(policy.canUpload(t,id,'ref',false),true);
    assert.equal(policy.canUpload(t,id,'inv',false),false);
    assert.equal(policy.canUpload(t,id,'stranger',false),false);
    assert.equal(policy.canUpload(t,id,'owner',true),true);
    assert.equal(policy.canUpload(t,id,null,true),false);
  }
}
console.log('PASS regulamento: organização e árbitros confirmados em qualquer torneio, ignorando política legada.');
