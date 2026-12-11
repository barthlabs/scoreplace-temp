'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const { validate, assessGenerated } = require('./category-window-core');
const { _window: window } = require('./draw-core');
class HttpsError extends Error { constructor(code, message) { super(message); this.code = code; } }
const day = '2026-11-13';
const t = {
  startDate:day + 'T08:00', endDate:day + 'T19:30', courtCount:2,
  combinedCategories:['Diamante', 'Ouro', 'Prata'], participants:[],
  scheduleWindow: { version:1, days:[{ day, startTime:'08:00', endTime:'19:30' }], categoryWindows:[
    { category:'Diamante', day, startTime:'08:00', endTime:'15:00' },
    { category:'Ouro', day, startTime:'09:30', endTime:'16:00' },
    { category:'Prata', day, startTime:'14:30', endTime:'19:30' }
  ] },
  matches: [
    { id:'d1', category:'Diamante', round:1, team1Uids:['a'], team2Uids:['b'] },
    { id:'d2', category:'Diamante', round:1, team1Uids:['c'], team2Uids:['d'] },
    { id:'o1', category:'Ouro', round:1, team1Uids:['e'], team2Uids:['f'] },
    { id:'p1', category:'Prata', round:1, team1Uids:['g'], team2Uids:['h'] }
  ]
};
assert.equal(validate(t, HttpsError).length, 3);
const distributed = structuredClone(t);
distributed.scheduleWindow.mode = 'organizer';
distributed.scheduleWindow.categoryDistribution = [
  { category:'Diamante', mode:'compact' }, { category:'Ouro', mode:'spread' }
];
assert.equal(validate(distributed, HttpsError).length, 3,
  'a preferência de distribuição é persistida junto da agenda');
const automatic=structuredClone(t);
Object.assign(automatic.scheduleWindow,{mode:'organizer',autoCourtPriority:true,
  categoryPriority:[{day,categories:['Diamante','Ouro','Prata']}],categoryAllocation:[{day,mode:'spread'}]});
assert.equal(validate(automatic,HttpsError).length,3,'prioridade e repartição automática chegam ao servidor');
const capped=structuredClone(automatic);
capped.scheduleWindow.categoryCourtLimits=[{category:'Diamante',maxCourts:1}];
assert.equal(validate(capped,HttpsError).length,3,'limite por categoria aceita subconjunto');
const singleCourt=structuredClone(capped);singleCourt.courtCount=1;
assert.equal(validate(singleCourt,HttpsError).length,3,'teto de simultaneidade aceita uma quadra');
for(const total of [undefined,0,129,1.5]) {
  const invalid=structuredClone(capped);invalid.courtCount=total;
  assert.throws(()=>validate(invalid,HttpsError),/Limite de quadras por categoria inválido/);
}
const maxCourt=structuredClone(capped);maxCourt.courtCount=128;
assert.equal(validate(maxCourt,HttpsError).length,3);
maxCourt.courtCount=129;
assert.throws(()=>validate(maxCourt,HttpsError),/Limite de quadras por categoria inválido/);
for(const row of [{category:'Outra',maxCourts:1},{category:'Diamante',maxCourts:0},
  {category:'Diamante',maxCourts:3},{category:'Diamante',maxCourts:1.5}]) {
  const invalid=structuredClone(capped);invalid.scheduleWindow.categoryCourtLimits=[row];
  assert.throws(()=>validate(invalid,HttpsError),/Limite de quadras por categoria inválido/);
}
const noWindows=structuredClone(capped);delete noWindows.scheduleWindow.categoryWindows;
assert.equal(validate(noWindows,HttpsError).length,0,'limite vale mesmo sem janelas de categoria');
const participantLimits=structuredClone(capped);participantLimits.scheduleWindow.mode='participants';
assert.throws(()=>validate(participantLimits,HttpsError),/grade fixa/);

for(const allocation of [[{day,mode:'wrong'}],[{day,mode:'compact'},{day,mode:'spread'}],
  [{day:'2026-11-14',mode:'spread'}]]) {
  const invalid=structuredClone(automatic);invalid.scheduleWindow.categoryAllocation=allocation;
  assert.throws(()=>validate(invalid,HttpsError),/Uso das quadras por dia inválido/);
}
const invalidPriority=structuredClone(automatic);
invalidPriority.scheduleWindow.categoryPriority[0].categories=['Diamante','Diamante'];
assert.throws(()=>validate(invalidPriority,HttpsError),/Prioridade das categorias inválida/);
const timing=structuredClone(distributed);
timing.scheduleWindow.categoryTimingGroups=[{day,categories:['Diamante','Ouro'],align:'both'}];
assert.equal(validate(timing,HttpsError).length,3,'alinhamento válido pode acompanhar as janelas');
const ordered=structuredClone(distributed);
ordered.scheduleWindow.categoryTimingOrders=[{day,before:'Diamante',after:'Ouro',boundary:'start'}];
assert.equal(validate(ordered,HttpsError).length,3,'ordem válida pode acompanhar a agenda');
const sequential=structuredClone(distributed);
sequential.scheduleWindow.categoryTimingOrders=[{day,before:'Diamante',after:'Ouro',boundary:'after_end'}];
assert.equal(validate(sequential,HttpsError).length,3,'categoria pode começar após o término de outra');
const courtLimited=structuredClone(distributed);
courtLimited.scheduleWindow.categoryCourts=[{category:'Diamante',day,courts:[1]}];
assert.equal(validate(courtLimited,HttpsError).length,3,'quadra por categoria válida acompanha a agenda');
const opening=structuredClone(distributed);
opening.scheduleWindow.categoryOpenings=[{category:'Diamante',day,startTime:'10:00',courts:[1,2]}];
assert.equal(validate(opening,HttpsError).length,3,'reservas de abertura válidas acompanham a agenda');
for(const rows of [null,Array.from({length:65},()=>({category:'Diamante',day,startTime:'10:00',courts:[1]})),
  [{category:'Outra',day,startTime:'10:00',courts:[1]}],
  [{category:'Diamante',day:'2026-11-14',startTime:'10:00',courts:[1]}],
  [{category:'Diamante',day,startTime:'07:00',courts:[1]}],
  [{category:'Diamante',day,startTime:'10:00',courts:[2,1]}],
  [{category:'Diamante',day,startTime:'10:00',courts:[3]}],
  [{category:'Diamante',day,startTime:'10:00',courts:[1],extra:true}],
  [{category:'Diamante',day,startTime:'10:00',courts:[1]},
    {category:'Diamante',day,startTime:'11:00',courts:[2]}]]) {
  const invalid=structuredClone(opening);invalid.scheduleWindow.categoryOpenings=rows;
  assert.throws(()=>validate(invalid,HttpsError),error=>error.code==='invalid-argument',
    'servidor recusa abertura malformada ou duplicada');
}
const openingWithPool=structuredClone(opening);
openingWithPool.scheduleWindow.categoryCourts=[{category:'Diamante',day,courts:[1]}];
assert.throws(()=>validate(openingWithPool,HttpsError),/quadra não permitida/);
const openingCollision=structuredClone(opening);
openingCollision.scheduleWindow.categoryOpenings.push({category:'Ouro',day,startTime:'10:00',courts:[2]});
assert.throws(()=>validate(openingCollision,HttpsError),/mesma quadra/);
const tooManyOpeningCourts=structuredClone(opening);
tooManyOpeningCourts.courtCount=10;
tooManyOpeningCourts.scheduleWindow.categoryOpenings[0].courts=[1,2,3,4,5,6,7,8,9];
assert.throws(()=>validate(tooManyOpeningCourts,HttpsError),/inválidas/,
  'limite de oito quadras é validado no servidor');
const openingOnLegacy=structuredClone(opening);
openingOnLegacy.scheduleWindow.interleavedPlan={schema:2};
assert.throws(()=>validate(openingOnLegacy,HttpsError),/nova proposta/);
for(const pools of [null,Array.from({length:129},()=>({category:'Diamante',day,courts:[1]})),
  [{category:'Ausente',day,courts:[1]}], [{category:'Diamante',day:'2026-11-14',courts:[1]}],
  [{category:'Diamante',day,courts:[2,1]}], [{category:'Diamante',day,courts:[1,2]}],
  [{category:'Diamante',day,courts:[0]}], [{category:'Diamante',day,courts:[1],extra:true}],
  [{category:'Diamante',day,courts:[1]},{category:'Diamante',day,courts:[1]}]]) {
  const invalid=structuredClone(courtLimited);invalid.scheduleWindow.categoryCourts=pools;
  assert.throws(()=>validate(invalid,HttpsError),error=>error.code==='invalid-argument',
    'servidor recusa restrição de quadras inválida ou redundante');
}
const courtOnLegacy=structuredClone(courtLimited);
courtOnLegacy.scheduleWindow.interleavedPlan={schema:2};
assert.throws(()=>validate(courtOnLegacy,HttpsError),/nova proposta/);
const courtWithSlots=structuredClone(courtLimited);
courtWithSlots.categorySchedule={slots:[{category:'Diamante',day:'2026-11-14'}]};
assert.throws(()=>validate(courtWithSlots,HttpsError),/não coincidem/);
for(const orders of [null,Array.from({length:33},()=>({day,before:'Diamante',after:'Ouro',boundary:'start'})),
  [{day:'2026-11-14',before:'Diamante',after:'Ouro',boundary:'start'}],
  [{day,before:'Diamante',after:'Diamante',boundary:'start'}],
  [{day,before:'Inexistente',after:'Ouro',boundary:'start'}],
  [{day,before:'Diamante',after:'Ouro',boundary:'wrong'}],
  [{day,before:'Diamante',after:'Ouro',boundary:'start'},
    {day,before:'Ouro',after:'Diamante',boundary:'start'}]]) {
  const invalid=structuredClone(ordered);invalid.scheduleWindow.categoryTimingOrders=orders;
  assert.throws(()=>validate(invalid,HttpsError),error=>error.code==='invalid-argument',
    'servidor recusa ordem malformada ou cíclica');
}
const contradictory=structuredClone(timing);
contradictory.scheduleWindow.categoryTimingOrders=[{day,before:'Diamante',after:'Ouro',boundary:'start'}];
assert.throws(()=>validate(contradictory,HttpsError),error=>error.code==='invalid-argument' &&
  /juntas e em ordem/.test(error.message),'ordem estrita contraditória à igualdade é recusada');
const orderOnLegacyPlan=structuredClone(ordered);
orderOnLegacyPlan.scheduleWindow.interleavedPlan={schema:2};
assert.throws(()=>validate(orderOnLegacyPlan,HttpsError),error=>error.code==='invalid-argument' &&
  /nova proposta/.test(error.message),'ordem nova exige plano com política atual');
const timingOnLegacyPlan=structuredClone(timing);
timingOnLegacyPlan.scheduleWindow.interleavedPlan={schema:2};
assert.throws(()=>validate(timingOnLegacyPlan,HttpsError),error=>error.code==='invalid-argument' &&
  /nova proposta/.test(error.message),'relação nova não é aplicada sobre grade antiga');
for(const groups of [null,Array.from({length:17},()=>({day,categories:['Diamante','Ouro'],align:'start'})),
  [{day:'2026-11-14',categories:['Diamante','Ouro'],align:'start'}],
  [{day,categories:['Ouro','Diamante'],align:'start'}],
  [{day,categories:['Diamante','Inexistente'],align:'start'}],
  [{day,categories:['Diamante','Ouro'],align:'unknown'}]]) {
  const invalid=structuredClone(timing);invalid.scheduleWindow.categoryTimingGroups=groups;
  assert.throws(()=>validate(invalid,HttpsError),error=>error.code==='invalid-argument',
    'servidor recusa alinhamento malformado');
}
const repeated=structuredClone(timing);
repeated.scheduleWindow.categoryTimingGroups.push({day,categories:['Diamante','Prata'],align:'start'});
assert.throws(()=>validate(repeated,HttpsError),error=>error.code==='invalid-argument' &&
  /Diamante.*início/.test(error.message),'categoria só entra em um grupo por limite e dia');
for (const bad of [
  [{ category:'Ouro', mode:'random' }],
  [{ category:'Inexistente', mode:'compact' }],
  [{ category:'Ouro', mode:'spread' }, { category:'Ouro', mode:'compact' }],
  [{ category:'Ouro', mode:'spread', extra:true }],
  null
]) {
  const invalid = structuredClone(distributed);
  invalid.scheduleWindow.categoryDistribution = bad;
  assert.throws(() => validate(invalid, HttpsError), error => error.code === 'invalid-argument',
    'servidor recusa preferência de categoria malformada');
}
const participantsWithPolicy = structuredClone(distributed);
participantsWithPolicy.scheduleWindow.mode = 'participants';
participantsWithPolicy.scheduleWindow.days = [];
participantsWithPolicy.scheduleWindow.categoryWindows = [];
assert.throws(() => validate(participantsWithPolicy, HttpsError), error => error.code === 'invalid-argument');
participantsWithPolicy.scheduleWindow.categoryDistribution = [];
assert.deepEqual(validate(participantsWithPolicy, HttpsError), [],
  'participantes aceitam a distribuição vazia enviada pela tela de criação');
participantsWithPolicy.scheduleWindow.categoryDistribution = [{ category:'Ouro', mode:'spread' }];
assert.throws(() => validate(participantsWithPolicy, HttpsError), error => error.code === 'invalid-argument',
  'participantes recusam uma preferência de distribuição ativa');
participantsWithPolicy.scheduleWindow.categoryDistribution=[];
participantsWithPolicy.scheduleWindow.categoryTimingGroups=[];
assert.deepEqual(validate(participantsWithPolicy,HttpsError),[],
  'participantes aceitam o alinhamento vazio enviado pelo editor');
participantsWithPolicy.scheduleWindow.categoryTimingGroups=[{day,categories:['Diamante','Ouro'],align:'start'}];
assert.throws(()=>validate(participantsWithPolicy,HttpsError),error=>error.code==='invalid-argument',
  'participantes recusam alinhamento ativo');
participantsWithPolicy.scheduleWindow.categoryTimingGroups=[];
participantsWithPolicy.scheduleWindow.categoryTimingOrders=[];
assert.deepEqual(validate(participantsWithPolicy,HttpsError),[],
  'participantes aceitam lista de ordens vazia');
participantsWithPolicy.scheduleWindow.categoryTimingOrders=[{day,before:'Diamante',after:'Ouro',boundary:'start'}];
assert.throws(()=>validate(participantsWithPolicy,HttpsError),error=>error.code==='invalid-argument',
  'participantes recusam ordem ativa');
const plan = window._schGradeEstimada(t);
assert.equal(plan.cabe, true);
assert.equal(plan.slots.length, 4);
const byId = new Map(plan.slots.map(slot => [slot.matchId, slot]));
for (const [id, category] of [['d1','Diamante'],['d2','Diamante'],['o1','Ouro'],['p1','Prata']]) {
  const slot = byId.get(id), config = t.scheduleWindow.categoryWindows.find(item => item.category === category);
  const hhmm = new Date(slot.ms).toISOString().slice(11, 16);
  const start = new Date(day + 'T' + config.startTime + ':00-03:00').getTime();
  const end = new Date(day + 'T' + config.endTime + ':00-03:00').getTime();
  assert.ok(slot.ms >= start && slot.ms + 30 * 60000 <= end, id + ' respeita janela');
  assert.ok(hhmm);
}
const short = structuredClone(t);
short.courtCount = 1;
short.scheduleWindow.categoryWindows[0].endTime = '08:20';
assert.equal(window._schGradeEstimada(short).cabe, false, 'não publica chave fora da capacidade');
assert.throws(() => validate(Object.assign({}, t, { scheduleWindow: Object.assign({}, t.scheduleWindow, {
  categoryWindows:[{ category:'Ouro', day, startTime:'07:00', endTime:'09:00' }]
}) }), HttpsError), error => error.code === 'invalid-argument');
const outsidePhase = structuredClone(t);
outsidePhase.scheduleWindow.days.push({ day:'2026-11-14', startTime:'08:00', endTime:'19:30' });
outsidePhase.scheduleWindow.categoryWindows.push({ category:'Ouro', day:'2026-11-14', startTime:'09:30', endTime:'16:00' });
assert.throws(() => validate(outsidePhase, HttpsError), error =>
  error.code === 'invalid-argument' && /Ouro.*2026-11-14/.test(error.message),
  'janela não pode sair da data final da fase mesmo que o dia exista na grade');
assert.deepEqual(validate({ scheduleWindow:'legacy-invalid' }, HttpsError), [],
  'torneio antigo sem janelas por categoria mantém o comportamento anterior');
const selectedLong = { startDate:'2026-11-13T08:00', endDate:'2027-01-15T21:00',
  scheduleWindow:{ version:1, mode:'organizer', days:[
    { day:'2026-11-13', startTime:'08:00', endTime:'21:00' },
    { day:'2027-01-14', startTime:'08:00', endTime:'21:00' }
  ], categoryWindows:[] } };
assert.deepEqual(validate(selectedLong, HttpsError), [], 'organizador pode marcar dias esparsos durante dois meses');
assert.deepEqual(validate({ ...selectedLong, scheduleWindow:{ version:1, mode:'participants', days:[], categoryWindows:[] } }, HttpsError), [],
  'jogadores podem combinar partidas dentro do mesmo prazo');
assert.throws(() => validate({ ...selectedLong, scheduleWindow:{ ...selectedLong.scheduleWindow, mode:'participants' } }, HttpsError),
  error => error.code === 'invalid-argument', 'modo por participantes não aceita uma grade fixa');
assert.throws(() => validate({ ...selectedLong, scheduleWindow:{ version:1, mode:'organizer', days:[], categoryWindows:[] } }, HttpsError),
  error => error.code === 'invalid-argument', 'modo por organizador exige dias com jogos');
const unknownKey = structuredClone(t);
unknownKey.scheduleWindow.extra = 'silencioso';
assert.throws(() => validate(unknownKey, HttpsError), error => error.code === 'invalid-argument',
  'campo desconhecido na agenda com janelas é recusado');
const invalidDay = structuredClone(t);
invalidDay.scheduleWindow.days.push({ day:'2026-11-14', startTime:'20:00', endTime:'19:00' });
assert.throws(() => validate(invalidDay, HttpsError), error => error.code === 'invalid-argument',
  'dia inválido é recusado mesmo sem janela de categoria nesse dia');
const invalidEmpty = [];
invalidEmpty.categoryWindows = [];
assert.throws(() => validate({ scheduleWindow:invalidEmpty }, HttpsError), error => error.code === 'invalid-argument',
  'lista vazia explícita de janelas não legitima contêiner inválido');
assert.throws(() => validate({ scheduleWindow:{ version:1, days:[], categoryWindows:null } }, HttpsError),
  error => error.code === 'invalid-argument', 'null explícito não apaga janelas');
assert.throws(() => validate({ scheduleWindow:{ version:1, days:[], categoryWindows:[], extra:true } }, HttpsError),
  error => error.code === 'invalid-argument', 'remoção explícita não apaga chave desconhecida silenciosamente');
const badStored = structuredClone(t);
badStored.scheduleWindow.categoryWindows[0].endTime = '07:00';
const beforeCheck = JSON.stringify(badStored);
const skipped = assessGenerated(badStored, window._schGradeEstimada, HttpsError);
assert.equal(skipped.pulou, 'agenda-categoria-invalida', 'autoDraw pula agenda inválida já persistida');
assert.equal(JSON.stringify(badStored), beforeCheck, 'checagem não grava nem altera a rodada');
assert.equal(assessGenerated(short, window._schGradeEstimada, HttpsError).pulou,
  'agenda-categoria-nao-cabe', 'autoDraw pula rodada que excede a janela');
assert.equal(assessGenerated(t, undefined, HttpsError).pulou,
  'agenda-categoria-nao-cabe', 'autoDraw falha fechado sem estimador de capacidade');
assert.equal(assessGenerated(t, window._schGradeEstimada, HttpsError), null, 'agenda válida pode seguir');
const autoSource = fs.readFileSync(require.resolve('./index.js'), 'utf8');
for (const marker of ['Auto-draw: agenda por categoria inválida', 'Auto-draw phase: agenda por categoria inválida']) {
  const position = autoSource.indexOf(marker);
  assert.ok(position > 0 && autoSource.lastIndexOf('assessGenerated(', position) > 0,
    marker + ' usa a checagem testada');
  assert.ok(autoSource.indexOf('return { pulou: _windowCheck.pulou }', position) <
    autoSource.indexOf('_gravaTorneio(tx,', position), marker + ' pula antes de persistir');
}
console.log('✓ janelas de categoria, sobreposição e capacidade');
