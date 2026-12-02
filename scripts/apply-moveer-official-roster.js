#!/usr/bin/env node
'use strict';

// Prévia por padrão. --apply exige o hash calculado para a planilha e o estado atual.
const fs = require('node:fs');
const crypto = require('node:crypto');
const XLSX = require('xlsx');
const admin = require('../functions/node_modules/firebase-admin');
const { credentialPath } = require('./firebase-service-account-token');
const { nameKey } = require('../functions/manual-name-key-core');
const boundary = require('../functions/canonical-registration-boundary-core');
const { canonical } = require('../functions-autodraw/tournament-rehearsal');

const ID = 'tour_1795032904592_b767e74d477070775d1086045c6bfe12';
const COUNTS = { 'Fem A':16, 'Fem B':16, 'Fem C':16, 'Masc A':8, 'Masc B':8, 'Masc C':8, 'Masc PROFESSORES':8 };
const LABELS = { 'Feminina A':'Fem A', 'Feminina B':'Fem B', 'Feminina C':'Fem C',
  'Masculina A':'Masc A', 'Masculina B':'Masc B', 'Masculina C':'Masc C',
  'PROFESSORES':'Masc PROFESSORES' };
const args = process.argv.slice(2);
const source = (args.find(x => x.startsWith('--file=')) || '').slice(7);
const apply = args.includes('--apply');
const expected = (args.find(x => x.startsWith('--expected=')) || '').slice(11);
if (!source || (apply && !/^[a-f0-9]{64}$/.test(expected))) {
  throw Error('Use --file=<planilha.xlsx>; para gravar, acrescente --apply --expected=<hash da prévia>.');
}
const sha = v => crypto.createHash('sha256').update(v).digest('hex');
const norm = v => String(v || '').trim().normalize('NFKC');
const fail = message => { throw Error(message); };
const bytes = fs.readFileSync(source), sourceHash = sha(bytes);
const workbook = XLSX.read(bytes, { type:'buffer' });
if (workbook.SheetNames.length !== 1) fail('planilha com abas inesperadas');
const data = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], { header:1, defval:'' });
const official = new Map(Object.keys(COUNTS).map(label => [label, new Map()]));
for (const row of data.slice(2)) {
  for (const offset of [0,6]) {
    const ordinal = row[offset], event = norm(row[offset+1]), categoryText = norm(row[offset+2]), name = norm(row[offset+3]);
    if (!ordinal && !event && !categoryText && !name) continue;
    if (!Number.isInteger(ordinal) || event !== 'MOVEER FINALS' || !LABELS[categoryText] || !name)
      fail('linha oficial inválida');
    const category = LABELS[categoryText], group = official.get(category);
    if (ordinal < 1 || ordinal > COUNTS[category] || group.has(ordinal)) fail('vaga oficial duplicada ou fora da categoria');
    group.set(ordinal, name);
  }
}
for (const [category, slots] of official) {
  if (slots.size !== COUNTS[category] || [...slots.keys()].some(x => !Number.isInteger(x)))
    fail(`${category}: quantidade de vagas divergente`);
}
const allNames = [...official.values()].flatMap(slots => [...slots.values()]);
if (allNames.length !== 80 || new Set(allNames.map(name => name.toLocaleLowerCase('pt-BR'))).size !== 80)
  fail('nomes oficiais duplicados ou faltantes');

const credential = JSON.parse(fs.readFileSync(credentialPath(process.env), 'utf8'));
admin.initializeApp({ credential:admin.credential.cert(credential), projectId:'scoreplace-app' });
const db = admin.firestore(), ref = db.collection('tournaments').doc(ID);

function plan(root, docs) {
  if (!root.exists) fail('torneio ausente');
  const t = root.data();
  if (t.name !== 'Moveer FINALS' || t.creatorUid !== 'B17n7JCXYOfqahlcLZ0fKxGGyUu1' ||
      t.isPublic !== false || t.organizerOnly !== true || t.status !== 'closed' ||
      (t.matches || []).length || (t.rounds || []).length || (t.groups || []).length ||
      t._canonicalDraw || t.pendingDraw || t.tournamentStarted || docs.size !== 80)
    fail('alvo ou estado pré-sorteio divergente');
  const categories = new Map((t.categoryDefinitions || []).map(x => [x.id,x.label]));
  if (Object.keys(COUNTS).some(label => ![...categories.values()].includes(label))) fail('categorias divergentes');
  const current = docs.docs.map(doc => doc.data());
  boundary.verifiedRoster(t, current);
  const patches = [], projected = [];
  const seen = new Set();
  for (const doc of docs.docs) {
    const item = doc.data(), category = categories.get(item.categoryId), ordinal = item.importSlotOrdinal;
    const key = `${category}:${ordinal}`;
    if (!official.has(category) || !Number.isInteger(ordinal) || seen.has(key) ||
        item.importSlotCategory !== item.categoryId || item.participantKind !== 'manual' || item.participantUid ||
        item.status !== 'confirmed' || item.validationState !== 'approved') fail('inscrição atual inesperada');
    seen.add(key);
    const name = official.get(category).get(ordinal);
    if (!name) fail(`vaga ${key} não existe na planilha`);
    const next = { ...item, manualDisplayName:name, manualNameKey:nameKey(name), isPlaceholder:false };
    projected.push(next);
    if (item.manualDisplayName !== name || item.manualNameKey !== next.manualNameKey || item.isPlaceholder !== false)
      patches.push({ ref:doc.ref, before:item.manualDisplayName, after:name,
        patch:{ manualDisplayName:name, manualNameKey:next.manualNameKey, isPlaceholder:false,
          updatedAt:admin.firestore.FieldValue.serverTimestamp() } });
  }
  if (seen.size !== 80) fail('vagas atuais incompletas');
  boundary.verifiedRoster(t, projected);
  const digest = sha(JSON.stringify({ root:root.updateTime.toMillis(),
    rows:docs.docs.map(doc => [doc.id,doc.updateTime.toMillis()]).sort((a,b) => a[0].localeCompare(b[0])) }));
  return { patches, planHash:sha(JSON.stringify({ sourceHash, digest, official:[...official].map(([k,v]) => [k,[...v]]) })) };
}

(async () => {
  const [root, docs] = await Promise.all([ref.get(), ref.collection('registrations').get()]);
  const preview = plan(root, docs);
  console.log(JSON.stringify({ mode:apply?'apply':'dry-run', id:ID, sourceHash, planHash:preview.planHash,
    registrations:docs.size, changes:preview.patches.map(({ before,after }) => ({ before,after })) }, null, 2));
  if (!apply) { await admin.app().delete(); return; }
  if (preview.planHash !== expected) fail('hash da prévia divergiu');
  const backup = `/private/tmp/moveer-official-roster-before-${expected.slice(0,12)}.json`;
  const content = JSON.stringify({ id:ID, sourceHash, root:canonical(root.data()),
    registrations:canonical(docs.docs.map(doc => ({ id:doc.id, data:doc.data() }))) });
  fs.writeFileSync(backup, content, { flag:'wx', mode:0o600 });
  await db.runTransaction(async tx => {
    const freshRoot = await tx.get(ref), freshDocs = await tx.get(ref.collection('registrations'));
    if (plan(freshRoot, freshDocs).planHash !== expected) fail('banco mudou desde a prévia');
    preview.patches.forEach(item => tx.update(item.ref,item.patch));
  }, { maxAttempts:1 });
  const [afterRoot, afterDocs] = await Promise.all([ref.get(),ref.collection('registrations').get()]);
  const verified = plan(afterRoot, afterDocs);
  if (verified.patches.length) fail('verificação posterior divergiu da planilha');
  console.log(JSON.stringify({ applied:true, verified:true, registrations:afterDocs.size,
    changed:preview.patches.length, backup, backupSha256:sha(content) }));
  await admin.app().delete();
})().catch(error => { console.error('Atualização recusada: '+error.message); process.exitCode=1; });
