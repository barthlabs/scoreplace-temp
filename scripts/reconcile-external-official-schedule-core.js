'use strict';

const crypto = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');

const categoryNames = {
  'Feminina A':'Fem A', 'Feminina B':'Fem B', 'Feminina C':'Fem C',
  'Masculina A':'Masc A', 'Masculina B':'Masc B', 'Masculina C':'Masc C',
  'Masculina Professores':'Masc PROFESSORES'
};
const digest = value => crypto.createHash('sha256').update(
  typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value)
).digest('hex');
const nameKey = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim();
const category = value => categoryNames[value] || value;
const groupNumber = value => Number(String(value || '').match(/\d+/)?.[0] || 0);
const gameKey = (cat,group,number) => JSON.stringify([category(cat),groupNumber(group),Number(number)]);
const stamp = snap => [snap.updateTime.seconds,snap.updateTime.nanoseconds];
function stateHash(root,matches,registrations) {
  const docs = snap => snap.docs.map(doc => [doc.id,...stamp(doc)])
    .sort((a,b) => a[0].localeCompare(b[0]));
  return digest({root:stamp(root),matches:docs(matches),registrations:docs(registrations)});
}
function assertSerializable(value, inArray=false, seen=new Set()) {
  if (value === null) return;
  if (typeof value === 'number') { if (!Number.isFinite(value)) throw Error('número não serializável'); return; }
  if (typeof value === 'string' || typeof value === 'boolean') return;
  if (typeof value === 'undefined') { if (inArray) throw Error('undefined em array'); return; }
  if (typeof value !== 'object' || value instanceof Date ||
      (Object.getPrototypeOf(value) !== Object.prototype && !Array.isArray(value)))
    throw Error('valor não serializável');
  if (seen.has(value)) throw Error('referência circular');
  seen.add(value);
  if (Array.isArray(value)) value.forEach(item => assertSerializable(item,true,seen));
  else Object.values(value).forEach(item => assertSerializable(item,false,seen));
  seen.delete(value);
}
function norm(value) { assertSerializable(value); return JSON.parse(JSON.stringify(value)); }
function same(value,other) { return isDeepStrictEqual(norm(value),norm(other)); }
function assertAllowedGameChanges(matches,games,manifest) {
  const ordinary=new Set(['sourceGameNumber','officialGameNumber','officialGroupLabel',
    'scheduledAt','court','scheduledCourt','scheduledGameNumber']);
  const replacementIds=new Set((manifest.replacements||[]).map(entry=>String(entry.from.technicalId)));
  const roster=new Set(['team1','team2','team1SlotIds','team2SlotIds','team1Uids','team2Uids','p1','p2']);
  const byId=new Map(games.map(game=>[String(game.id),game]));
  for(const doc of matches.docs) {
    const before=doc.data().jogo,after=byId.get(doc.id);
    if (!after) throw Error('jogo ausente na conferência de campos');
    const allowed=replacementIds.has(doc.id) ? new Set([...ordinary,...roster]) : ordinary;
    for(const key of new Set([...Object.keys(before),...Object.keys(after)])) {
      if (!allowed.has(key) && !isDeepStrictEqual(before[key],after[key]))
        throw Error('campo esportivo fora da agenda: '+key);
    }
  }
  return true;
}
function slotsValid(matches,slots,athleteCount) {
  if (!Array.isArray(slots) || slots.length !== matches.length) throw Error('grade incompleta');
  const byId=new Map(matches.map(m=>[String(m.id),m]));
  const byCourt=new Map(),byPerson=new Map(),seen=new Set();
  for (const slot of slots) {
    const id=String(slot.matchId),match=byId.get(id),start=Date.parse(slot.iso),end=start+Number(slot.durationMs);
    if (!match || seen.has(id) || !Number.isFinite(start) || !Number.isFinite(end) ||
        end<=start || !slot.court) throw Error('reserva inválida');
    seen.add(id);
    const reserve=(map,key)=>{
      const spans=map.get(key)||[];
      if (spans.some(span=>start<span.end && end>span.start)) throw Error('colisão de atleta ou quadra');
      spans.push({start,end});map.set(key,spans);
    };
    reserve(byCourt,String(slot.court));
    for(const id of (match.team1SlotIds||[]).concat(match.team2SlotIds||[])) reserve(byPerson,String(id));
  }
  if (byPerson.size!==athleteCount) throw Error('contagem de atletas divergente');
  return true;
}
function isoAt(day,time,zone,engine) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{2}:\d{2}$/.test(time)) throw Error('data/hora inválida');
  const ms=engine.ScoreplaceMatchDay?.dayTimeMs(day,time,zone);
  if (!Number.isFinite(ms)) throw Error('data/hora/fuso inválido');
  return new Date(ms).toISOString();
}
function candidate(root,matches,registrations,manifest,engine,manifestHash) {
  const expected=manifest.expected||{};
  if (!root.exists || matches.size!==expected.games || registrations.size!==expected.registrations)
    throw Error('torneio, partidas ou inscrições mudaram');
  const source=root.data(),games=matches.docs.map(doc=>doc.data().jogo);
  if (!matches.docs.every((doc,i)=>String(games[i]?.id)===doc.id)) throw Error('ID técnico divergente');
  if (source.isSandbox || source.status!==expected.status || !source._canonicalDraw ||
      source.scheduleWindow?.interleavedPlan?.schema!==expected.planSchema ||
      source.externalOfficialDraw?.finalReservations?.length!==expected.finals ||
      games.some(game=>game.bracket!=='group' || game.courtCalledAt || game.startedAt || game.winner ||
        game.scoreP1!=null || game.scoreP2!=null || game.wo || game.resultAt || game.completedAt))
    throw Error('estado esportivo incompatível');
  if (manifest.day!==source.scheduleWindow?.days?.[0]?.day ||
      manifest.timeZone!==engine.ScoreplaceMatchDay?.eventZone(source))
    throw Error('dia ou fuso divergente');
  if (!Array.isArray(manifest.games) || manifest.games.length!==expected.games ||
      !Array.isArray(manifest.finals) || manifest.finals.length!==expected.finals)
    throw Error('manifesto incompleto');
  const state=stateHash(root,matches,registrations);
  const byKey=new Map(),byId=new Map(),names=new Map();
  for(const game of games) {
    const key=gameKey(game.category,game.officialGroupLabel||game.groupName,game.sourceGameNumber);
    if (byKey.has(key)) throw Error('jogo de origem duplicado');
    byKey.set(key,game);byId.set(game.id,game);
    for (const side of [1,2]) (game['team'+side]||[]).forEach((name,i)=>{
      const id=game['team'+side+'SlotIds']?.[i],key=JSON.stringify([game.category,nameKey(name)]);
      if (!id || names.has(key) && names.get(key).id!==id) throw Error('atleta ambíguo');
      names.set(key,{name,id,uid:game['team'+side+'Uids']?.[i]??null});
    });
  }
  const schedule=[],seen=new Set(),visible=new Set();
  const replacementByTarget=new Map((manifest.replacements||[]).map(entry=>[
    gameKey(entry.to.category,entry.to.group,entry.to.number),entry
  ]));
  for(const [index,row] of manifest.games.entries()) {
    const targetKey=gameKey(row.category,row.group,row.number);
    const replacement=replacementByTarget.get(targetKey);
    let game=byKey.get(targetKey);
    if (!game && replacement) {
      game=byKey.get(gameKey(replacement.from.category,replacement.from.group,replacement.from.number));
      if (game?.id!==replacement.from.technicalId) throw Error('ID técnico da substituição mudou');
    }
    if (!game || seen.has(game.id)) throw Error('confronto ausente ou repetido');
    seen.add(game.id);
    const roster=side=>String(row['team'+side]||'').split('/').map(s=>s.trim());
    const given=[roster(1),roster(2)];
    const current=[game.team1,game.team2];
    const teamKey=team=>team.map(nameKey).sort().join('|');
    if (!replacement && !same(given.map(teamKey).sort(),current.map(teamKey).sort()))
      throw Error('confronto difere do PDF');
    if (replacement) {
      for(const side of [1,2]) {
        const members=given[side-1].map(person=>names.get(JSON.stringify([game.category,nameKey(person)])));
        if (members.length!==2 || members.some(member=>!member)) throw Error('atleta substituto ausente');
        game['team'+side]=members.map(member=>member.name);
        game['team'+side+'SlotIds']=members.map(member=>member.id);
        game['team'+side+'Uids']=members.map(member=>member.uid);
        game['p'+side]=game['team'+side].join(' / ');
      }
    }
    const number=Number(row.number),vkey=JSON.stringify([game.category,number]);
    if (!Number.isSafeInteger(number) || visible.has(vkey)) throw Error('número visível duplicado');
    visible.add(vkey);
    game.sourceGameNumber=number;game.officialGameNumber=number;
    game.officialGroupLabel='G'+groupNumber(row.group);
    const at=isoAt(manifest.day,row.time,manifest.timeZone,engine),court='Quadra '+Number(row.court);
    game.scheduledAt=at;game.court=court;game.scheduledCourt=court;game.scheduledGameNumber=index+1;
    schedule.push({game,row,at,court,index});
  }
  if (seen.size!==games.length) throw Error('partidas atuais sem correspondência');
  for(const row of manifest.finals) {
    const key=JSON.stringify([row.category,Number(row.officialGameNumber)]);
    if (visible.has(key)) throw Error('final colide com grupo');
    visible.add(key);
  }
  if (visible.size!==expected.games+expected.finals) throw Error('numeração incompleta');
  const t={...source,matches:games,scheduleWindow:{...source.scheduleWindow,
    interleavedPlan:{...source.scheduleWindow.interleavedPlan}}};
  const model=engine.ScoreplacePhaseGridPlan;
  const jobs=model.technicalPositions(t,games,engine),tiles=model.expand(t.scheduleWindow.interleavedPlan,t);
  const jobById=new Map(jobs.map(job=>[job.matchIds[0],job]));
  const tileByPosition=new Map(tiles.map(tile=>[model.positionKey(tile),tile]));
  if (jobs.length!==games.length || tiles.length!==games.length+expected.finals)
    throw Error('posições da grade divergentes');
  for(const {game,row} of schedule) {
    const job=jobById.get(game.id),tile=job&&tileByPosition.get(model.positionKey(job));
    if (!tile || tile.kind!=='groups') throw Error('reserva da partida ausente');
    tile.day=manifest.day;tile.startTime=row.time;tile.court=Number(row.court);
  }
  const finalTiles=tiles.filter(tile=>tile.kind==='elimination');
  if (finalTiles.length!==expected.finals) throw Error('finais materializadas ou ausentes');
  const finalByCategory=new Map(manifest.finals.map(row=>[row.category,row]));
  finalTiles.forEach(tile=>{
    const final=finalByCategory.get(tile.category);
    if (!final || final.day!==manifest.day) throw Error('reserva de final divergente');
    tile.day=final.day;tile.startTime=final.time;tile.court=Number(final.court);
  });
  t.scheduleWindow.interleavedPlan=model.toPlan(t.scheduleWindow.interleavedPlan,tiles);
  model.assertPlan(t,t.scheduleWindow.interleavedPlan,t.scheduleWindow.days,engine);
  const estimate=engine._schGradeEstimada(t);
  if (!estimate?.complete || estimate.slots?.length!==games.length) throw Error('estimativa incompleta');
  slotsValid(games,estimate.slots,expected.registrations);
  const bySlot=new Map(estimate.slots.map(slot=>[String(slot.matchId),slot]));
  for(const {game,at,court} of schedule) {
    const slot=bySlot.get(game.id);
    if (!slot || slot.iso!==at || slot.court!==court) throw Error('motor divergiu do manifesto');
  }
  const reservations=manifest.finals.map(row=>({category:row.category,officialGameNumber:row.officialGameNumber}));
  const nextExternal={...source.externalOfficialDraw,finalReservations:reservations};
  const result={t,games,reservations,nextExternal,schedule,stateHash:state,
    manifest:digest({schema:1,manifestHash,state,plan:t.scheduleWindow.interleavedPlan,
      games:schedule.map(({game})=>[game.id,game.officialGameNumber,game.scheduledAt,game.court]),reservations})};
  return result;
}
module.exports={candidate,stateHash,norm,same,slotsValid,assertAllowedGameChanges,digest,nameKey,gameKey};
