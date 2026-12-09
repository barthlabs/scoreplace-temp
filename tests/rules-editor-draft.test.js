'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { rodarNoEmulador } = require('./emulador');
const root = path.join(__dirname, '..');
const port = 8126;
const project = 'demo-scoreplace';

if (!process.env.FIRESTORE_EMULATOR_HOST) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sp-editor-draft-rules-'));
  const config = path.join(dir, 'firebase.json');
  fs.writeFileSync(config, JSON.stringify({ firestore:{ rules:path.join(root,'firestore.rules') },
    emulators:{ firestore:{ host:'127.0.0.1',port }, ui:{enabled:false},singleProjectMode:true } }));
  try {
    const output = rodarNoEmulador(['emulators:exec','--only','firestore','--config',config,
      '--project',project,'node tests/rules-editor-draft.test.js'], { cwd:root,encoding:'utf8',
      stdio:['ignore','pipe','pipe'],env:{...process.env,PATH:'/opt/homebrew/opt/openjdk/bin:'+process.env.PATH} });
    assert.match(output,/editor draft rules: OK/);
    console.log('editor draft rules: OK');
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
} else {
  (async()=>{
    const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
    const env = await initializeTestEnvironment({ projectId:project,
      firestore:{host:'127.0.0.1',port,rules:fs.readFileSync(path.join(root,'firestore.rules'),'utf8')} });
    try {
      const id='tour_1234567890123_'+'d'.repeat(32), p='tournaments/'+id;
      const original={id,creatorUid:'organizer',status:'closed',name:'Publicado',
        editorDraftV1:{version:1,revision:'fresh',fields:{name:'Novo'},fmt2:{},issues:['format_incomplete']}};
      await env.withSecurityRulesDisabled(async ctx=>ctx.firestore().doc(p).set(original));
      const ref=env.authenticatedContext('organizer').firestore().doc(p);
      await assertSucceeds(ref.update({name:'Nome publicado'}));
      await assertFails(ref.update({editorDraftV1:{...original.editorDraftV1,revision:'stale'}}));
      const removed={...original}; delete removed.editorDraftV1;
      await assertFails(ref.set(removed));
      await assertSucceeds(ref.update({name:'Outro nome'}));
      let saved;
      await env.withSecurityRulesDisabled(async ctx=>{ saved=await ctx.firestore().doc(p).get(); });
      assert.equal(saved.data().editorDraftV1.revision,'fresh');
      console.log('editor draft rules: OK');
    } finally { await env.cleanup(); }
  })().catch(err=>{console.error(err);process.exitCode=1;});
}
