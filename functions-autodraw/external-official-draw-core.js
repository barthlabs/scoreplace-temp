'use strict';

// Pure conversion. The export's court and time columns are intentionally ignored.
const CATEGORY_LABELS = Object.freeze({
  'Feminina A': 'Fem A', 'Feminina B': 'Fem B', 'Feminina C': 'Fem C',
  'Masculina A': 'Masc A', 'Masculina B': 'Masc B', 'Masculina C': 'Masc C',
  'PROFESSORES': 'Masc PROFESSORES'
});
const CAPACITIES = Object.freeze({
  'Fem A': 16, 'Fem B': 16, 'Fem C': 16,
  'Masc A': 8, 'Masc B': 8, 'Masc C': 8, 'Masc PROFESSORES': 8
});
const REQUIRED = ['CATEGORIA', 'FASE', 'NUMERO', 'JOGADOR(ES) 01', 'JOGADOR(ES) 02'];
const fail = message => { throw new Error('[official-draw] ' + message); };
const name = value => String(value == null ? '' : value).normalize('NFKC').trim();

function parseExport(rows, headers, options = {}) {
  if (!Array.isArray(rows) || !rows.length || !REQUIRED.every(key => headers.includes(key)))
    fail('cabeçalho ou jogos ausentes');
  const categories = new Map(), identifiers = new Set(), games = [], finals = [];
  for (const [index, row] of rows.entries()) {
    const rawCategory = name(row.CATEGORIA);
    const category = Object.entries(options.categoryLabels || CATEGORY_LABELS).find(([label]) =>
      label.toLocaleUpperCase('pt-BR') === rawCategory.toLocaleUpperCase('pt-BR'))?.[1];
    const phase = name(row.FASE), number = Number(row.NUMERO);
    if (!category || !Number.isSafeInteger(number) || number < 1 || !phase)
      fail('categoria, fase ou número inválido na linha ' + (index + 2));
    const key = category + '\0' + number;
    if (identifiers.has(key)) fail('número repetido na categoria ' + category + ': ' + number);
    identifiers.add(key);
    const groupMatch = /^Fase de grupos - (G[12])$/.exec(phase);
    const isFinal = /final/i.test(phase) && !groupMatch;
    if (!groupMatch && !isFinal) fail('fase desconhecida na linha ' + (index + 2));
    const sides = [row['JOGADOR(ES) 01'], row['JOGADOR(ES) 02']].map(value =>
      name(value) ? name(value).split(/\s+\/\s+/).map(name) : []);
    if (groupMatch && (sides[0].length !== 2 || sides[1].length !== 2 ||
        new Set(sides.flat()).size !== 4)) fail('quatro atletas distintos são necessários na linha ' + (index + 2));
    if (isFinal && [row['JOGADOR(ES) 01'], row['JOGADOR(ES) 02']]
      .some(value => !['', 'Aguardando'].includes(name(value)))) fail('final futura com adversário definido');
    const bucket = categories.get(category) || new Map();
    if (groupMatch) {
      const athletes = bucket.get(groupMatch[1]) || new Set();
      sides.flat().forEach(person => athletes.add(person));
      bucket.set(groupMatch[1], athletes);
      games.push({ category, group: groupMatch[1], number, sides, sourceRow: index + 2 });
    } else finals.push({ category, number, phase, sourceRow: index + 2 });
    categories.set(category, bucket);
  }
  const expected = options.expected || {};
  if (expected.games != null && games.length !== expected.games ||
      expected.finals != null && finals.length !== expected.finals ||
      expected.categories != null && categories.size !== expected.categories) fail('contagens oficiais divergentes');
  const all = new Set();
  for (const [category, groups] of categories) {
    const people = new Set();
    for (const [group, athletes] of groups) {
      if (athletes.size !== 8) fail(category + ' ' + group + ' não tem oito atletas');
      for (const athlete of athletes) {
        if (people.has(athlete)) fail('atleta em dois grupos de ' + category);
        people.add(athlete); all.add(category + '\0' + athlete);
      }
    }
    const capacities = options.capacities || CAPACITIES;
    if (capacities[category] != null && people.size !== capacities[category])
      fail(category + ' tem elenco incompleto');
  }
  if (expected.athletes != null && all.size !== expected.athletes) fail('elenco oficial incompleto');
  games.sort((a, b) => a.category.localeCompare(b.category) || a.number - b.number);
  return { games, finals, categories: [...categories].map(([category, groups]) => ({
    category, groups: [...groups].map(([group, athletes]) => ({ group, athletes: [...athletes] }))
  })) };
}

function assignRoster(parsed, categoryDefinitions, registrations, aliases = {}) {
  const categoryById = new Map(categoryDefinitions.map(item => [item.id, item.label]));
  const allocations = [], byName = new Map(), usedIds = new Set();
  for (const groupSet of parsed.categories) {
    const category = groupSet.category;
    const names = groupSet.groups.flatMap(group => group.athletes);
    const slots = registrations.filter(item => categoryById.get(item.categoryId) === category)
      .sort((a, b) => a.importSlotOrdinal - b.importSlotOrdinal);
    if (slots.length !== names.length || slots.some(slot => slot.participantKind !== 'manual' ||
      slot.participantUid || slot.status !== 'confirmed' || slot.validationState !== 'approved' ||
      !slot.manualParticipantId || usedIds.has(slot.registrationId))) fail('inscrições incompatíveis em ' + category);
    const assigned = new Map(), remaining = new Set(names);
    for (const slot of slots) {
      const existing = name(slot.manualDisplayName);
      if (remaining.has(existing)) { assigned.set(slot.registrationId, existing); remaining.delete(existing); }
    }
    for (const slot of slots.filter(item => !assigned.has(item.registrationId))) {
      const alias = name(aliases[category]?.[name(slot.manualDisplayName)]);
      if (!alias) continue;
      if (!remaining.has(alias)) fail('apelido oficial inválido ou repetido em ' + category);
      assigned.set(slot.registrationId, alias); remaining.delete(alias);
    }
    const free = slots.filter(slot => !assigned.has(slot.registrationId));
    if (free.length !== remaining.size || free.length > 1) fail('nomes oficiais ambíguos em ' + category);
    [...remaining].forEach((officialName, index) => assigned.set(free[index].registrationId, officialName));
    for (const slot of slots) {
      const officialName = assigned.get(slot.registrationId);
      usedIds.add(slot.registrationId);
      const key = category + '\0' + officialName;
      if (byName.has(key)) fail('nome repetido em ' + category);
      byName.set(key, { registrationId: slot.registrationId,
        manualParticipantId: slot.manualParticipantId, name: officialName });
      allocations.push({ registrationId: slot.registrationId, category, before: slot.manualDisplayName,
        after: officialName, manualParticipantId: slot.manualParticipantId });
    }
  }
  if (usedIds.size !== registrations.length) fail('elenco não cobre todas as inscrições');
  return { allocations, byName };
}

function buildMatches(parsed, byName) {
  const byGroup = new Map();
  for (const game of parsed.games) {
    const key = game.category + '\0' + game.group;
    const list = byGroup.get(key) || [];
    list.push(game); byGroup.set(key, list);
  }
  const matches = [];
  for (const [key, list] of byGroup) {
    list.sort((a, b) => a.number - b.number);
    if (list.length < 2 || list.length % 2) fail('quantidade de jogos incompatível no grupo ' + key);
    for (const [index, game] of list.entries()) {
      const groupIdx = Number(game.group.slice(1)) - 1;
      const slug = game.category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const athletes = game.sides.map(side => side.map(player => {
        const found = byName.get(game.category + '\0' + player);
        if (!found) fail('atleta da partida ausente no elenco: ' + game.category + ' ' + player);
        return found;
      }));
      matches.push({
        id: 'official-' + slug + '-g' + (groupIdx + 1) + '-' + String(game.number).padStart(3, '0'),
        phaseIndex: 0, round: Math.floor(index / 2) + 1, roundIndex: Math.floor(index / 2),
        bracket: 'group', groupIdx, groupName: game.group, category: game.category,
        p1: game.sides[0].join(' / '), p2: game.sides[1].join(' / '),
        team1: game.sides[0].slice(), team2: game.sides[1].slice(),
        team1Uids: [null, null], team2Uids: [null, null],
        team1SlotIds: athletes[0].map(person => 'manual:' + person.manualParticipantId),
        team2SlotIds: athletes[1].map(person => 'manual:' + person.manualParticipantId),
        winner: null, scoreP1: null, scoreP2: null, isMonarch: true, monarchGroup: groupIdx,
        label: game.group + ' • Rodada ' + (Math.floor(index / 2) + 1) + ' • Jogo ' + ((index % 2) + 1),
        sourceGameNumber: game.number, officialGroupLabel: game.group
      });
    }
  }
  if (matches.length !== parsed.games.length || new Set(matches.map(match => match.id)).size !== matches.length)
    fail('partidas materializadas divergentes');
  return matches;
}

function assertNoManualConflicts(matches, slots, expectedAthletes) {
  const byId = new Map(matches.map(match => [String(match.id), match]));
  const byPerson = new Map(), byCourt = new Map();
  if (!Array.isArray(slots) || slots.length !== matches.length) fail('grade incompleta');
  for (const slot of slots) {
    const match = byId.get(String(slot.matchId));
    const start = Date.parse(slot.iso), end = start + Number(slot.durationMs);
    if (!match || !Number.isFinite(start) || !Number.isFinite(end) || end <= start || !slot.court)
      fail('reserva de jogo inválida');
    const reserve = (map, key) => {
      const spans = map.get(key) || [];
      if (spans.some(span => start < span.end && end > span.start)) fail('colisão de atleta ou quadra');
      spans.push({ start, end }); map.set(key, spans);
    };
    reserve(byCourt, slot.court);
    for (const key of match.team1SlotIds.concat(match.team2SlotIds)) reserve(byPerson, key);
  }
  if (expectedAthletes != null && byPerson.size !== expectedAthletes) fail('grade sem todos os atletas');
  return true;
}

// A ordem de chamada é independente da reserva temporal. A política vem da
// organização (ou de um template); nenhuma categoria é escolhida pelo ID.
function officialCallSequence(tournament, matches, policy) {
  if (!policy || policy.schema !== 1 || !Array.isArray(policy.tiers) ||
      !policy.tiers.length || !Number.isSafeInteger(policy.batchSize) || policy.batchSize < 1)
    fail('configure a ordem de chamada antes de importar o sorteio externo');
  const byKey = new Map();
  for (const match of matches) {
    const key = JSON.stringify([match.category,match.officialGroupLabel || match.groupName]);
    const list = byKey.get(key) || [];
    list.push(match); byKey.set(key,list);
  }
  for (const list of byKey.values()) list.sort((a,b) =>
    Number(a.sourceGameNumber)-Number(b.sourceGameNumber) || String(a.id).localeCompare(String(b.id)));
  const result = [], seen = new Set();
  for (const tier of policy.tiers) {
    if (!Array.isArray(tier.groups) || !tier.groups.length) fail('faixa de chamada sem grupos');
    const groups = tier.groups.map(group => {
      const key=JSON.stringify([group.category,group.group]);
      const list=byKey.get(key);
      if (!list || seen.has(key)) fail('grupo de chamada ausente ou repetido');
      seen.add(key);
      return { key,list,skipCycle:Number(group.skipCycle || 0) };
    });
    for (let cycle=0;groups.some(group=>group.list.length);cycle++) {
      if (cycle > 400) fail('ordem de chamada excessiva');
      for (const group of groups) {
        if (group.skipCycle === cycle+1) continue;
        result.push(...group.list.splice(0,policy.batchSize));
      }
    }
  }
  if (seen.size !== byKey.size || result.length !== matches.length ||
      new Set(result.map(match=>String(match.id))).size !== matches.length)
    fail('ordem de chamada não cobre todos os jogos');
  return result;
}

// Reposiciona as reservas schema 2 sem alterar as chaves esportivas. Jogos
// bloqueados por atleta podem ter ordinal de chamada anterior e começar depois.
function scheduleOfficialCallOrder(tournament, matches, model, context, policy) {
  const oldPlan=tournament.scheduleWindow?.interleavedPlan;
  if (oldPlan?.schema !== 2 || !model?.technicalPositions || !model?.expand || !model?.toPlan)
    fail('grade de reservas schema 2 indisponível');
  const sequence=officialCallSequence(tournament,matches,policy);
  const oldTiles=model.expand(oldPlan,tournament);
  const jobs=model.technicalPositions(tournament,matches,context);
  const byPosition=new Map(jobs.map(job=>[model.positionKey(job),job]));
  const byMatch=new Map(matches.map(match=>[String(match.id),match]));
  const entries=oldTiles.map(tile=>({tile,job:byPosition.get(model.positionKey(tile))}));
  if (entries.filter(entry=>entry.job).length!==matches.length ||
      entries.some(entry=>entry.job && entry.job.matchIds.length!==1))
    fail('a grade externa exige uma reserva por confronto');
  const entryByMatch=new Map(entries.filter(entry=>entry.job).map(entry=>[entry.job.matchIds[0],entry]));
  const day=oldPlan.day, base=Date.parse(day+'T00:00:00Z')/60000;
  if (!Number.isFinite(base) || !Number.isSafeInteger(oldPlan.courts)) fail('dia ou quadras inválidos');
  const starts=policy.categoryStarts || {}, placed=[], occupied=new Map(), people=new Map();
  const minute=value=>model.minutes(value);
  const duration=entry=>entry.tile.duration;
  const end=row=>row.at+duration(row.entry);
  const allEntries=sequence.map(match=>entryByMatch.get(String(match.id)));
  const finals=entries.filter(entry=>!entry.job);
  if (finals.length!==3 || new Set(finals.map(entry=>entry.tile.category)).size!==3)
    fail('reservas de final divergentes');
  for (const final of finals) {
    const last=allEntries.findLastIndex(entry=>entry.tile.category===final.tile.category);
    if (last<0) fail('final sem jogos classificatórios');
    allEntries.splice(last+1,0,final);
  }
  const minStart=minute(tournament.scheduleWindow.days?.[0]?.startTime || '09:00');
  const courtAllowed=(entry,court)=>!entry.tile.assignment || entry.tile.assignment.courts.includes(court);
  const isFree=(map,key,at,until)=>(map.get(key)||[]).every(span=>at>=span.end || until<=span.at);
  function place(entry,at,court) {
    const row={entry,at,court},until=end(row);
    const add=(map,key)=>map.set(key,(map.get(key)||[]).concat({at,end:until}));
    add(occupied,court);
    if (entry.job) {
      const match=byMatch.get(entry.job.matchIds[0]);
      match.team1SlotIds.concat(match.team2SlotIds).forEach(key=>add(people,key));
    }
    placed.push(row);
  }
  function floor(entry) {
    let at=Math.max(minStart,minute(starts[entry.tile.category] || '00:00'));
    for (const row of placed) {
      if (model.precedes(row.entry.tile,entry.tile)) at=Math.max(at,end(row));
      if (entry.tile.kind==='elimination' && row.entry.tile.kind==='groups' &&
          row.entry.tile.category===entry.tile.category) at=Math.max(at,end(row));
      if (entry.tile.kind==='groups' && row.entry.tile.kind==='groups' &&
          row.entry.tile.category===entry.tile.category &&
          row.entry.tile.groupNumber!==entry.tile.groupNumber &&
          row.entry.tile.round===entry.tile.round-1)
        at=Math.max(at,end(row));
    }
    const pause=Number(policy.singleGroupPauseCycles?.[entry.tile.category] || 0);
    if (pause && entry.tile.kind==='groups' && entry.tile.round===2) {
      const first=placed.filter(row=>row.entry.tile.category===entry.tile.category &&
        row.entry.tile.groupNumber===entry.tile.groupNumber && row.entry.tile.round===1);
      if (first.length) at=Math.max(at,Math.min(...first.map(row=>row.at))+(pause+1)*duration(entry));
    }
    return Math.ceil(at/5)*5;
  }
  function earliest(entry, exactStart) {
    const match=entry.job && byMatch.get(entry.job.matchIds[0]);
    const keys=match ? match.team1SlotIds.concat(match.team2SlotIds) : [];
    const step=duration(entry), from=Math.max(floor(entry),exactStart ?? 0);
    for (let at=from;at<minute('23:59');at+=5) {
      if (exactStart!=null && at!==exactStart) break;
      for (let court=1;court<=oldPlan.courts;court++) {
        const until=at+step;
        if (courtAllowed(entry,court) && isFree(occupied,court,at,until) &&
            keys.every(key=>isFree(people,key,at,until))) return {at,court};
      }
    }
    fail('nenhuma quadra livre para a ordem de chamada');
  }
  // Reserva a primeira onda das categorias que começam mais tarde, para que
  // jogos das categorias anteriores não consumam a hora anunciada.
  const early=policy.earlyCategories || [];
  for (const [category,start] of Object.entries(starts)) {
    if (early.includes(category)) continue;
    const anchored=sequence.filter(match=>match.category===category).slice(0,policy.batchSize);
    for (const match of anchored) {
      const entry=entryByMatch.get(String(match.id)), at=minute(start);
      const placeAt=earliest(entry,at);
      if (placeAt.at!==at) fail('início estimado da categoria sem quadra livre: '+category);
      place(entry,placeAt.at,placeAt.court);
    }
  }
  for (const wave of policy.fixedWaves || []) {
    const relevant=sequence.filter(match=>match.category===wave.category);
    const anchored=relevant.slice(wave.batchIndex*policy.batchSize,(wave.batchIndex+1)*policy.batchSize);
    if (anchored.length!==policy.batchSize || !Number.isFinite(minute(wave.startTime)))
      fail('onda fixa inválida');
    for (const match of anchored) {
      const entry=entryByMatch.get(String(match.id)),at=minute(wave.startTime);
      const placeAt=earliest(entry,at);
      if (placeAt.at!==at) fail('onda fixa sem quadra livre: '+wave.category);
      place(entry,placeAt.at,placeAt.court);
    }
  }
  for (const entry of allEntries) {
    if (placed.some(row=>row.entry===entry)) continue;
    const where=earliest(entry);
    place(entry,where.at,where.court);
  }
  const nextTiles=placed.map(row=>({...row.entry.tile,day,startTime:model.clock(row.at),court:row.court}));
  const nextPlan=model.toPlan(oldPlan,nextTiles);
  const error=model.validate(model.expand(nextPlan,tournament),nextPlan,tournament.scheduleWindow.days);
  if (error) fail('grade de chamada inválida: '+error);
  tournament.scheduleWindow.interleavedPlan=nextPlan;
  tournament.scheduleWindow.officialCallPolicy=policy;
  return allEntries.map(entry=>entry.job ? {matchId:entry.job.matchIds[0]} :
    {finalCategory:entry.tile.category});
}

function callOrderNumbers(tournament,matches,slots,model,order) {
  const plan=tournament.scheduleWindow?.interleavedPlan;
  if (plan?.schema!==2 || !Array.isArray(order) || order.length!==plan.totalGames)
    fail('ordem de chamada incompleta');
  const byMatch=new Map(matches.map(match=>[String(match.id),match]));
  const slotByMatch=new Map(slots.map(slot=>[String(slot.matchId),slot]));
  const tiles=model.expand(plan,tournament),numbers=model.numbered(tiles,plan);
  const positionByInternal=new Map();
  for (const tile of tiles) {
    const starts=model.gameStarts(tile,tournament),base=numbers[tile.id];
    starts.forEach((minute,index)=>positionByInternal.set(base+index,{tile,minute}));
  }
  const finalReservations=[],seen=new Set();
  order.forEach((item,index)=>{
    const number=index+1;
    if (item.matchId) {
      const match=byMatch.get(String(item.matchId)),slot=slotByMatch.get(String(item.matchId));
      const position=positionByInternal.get(Number(slot?.scheduledGameNumber));
      if (!match || !slot || !position || seen.has(match.id) || position.tile.kind!=='groups' ||
          position.tile.category!==match.category ||
          slot.court!==String(tournament.courtNames?.[position.tile.court-1] || 'Quadra '+position.tile.court) ||
          Date.parse(slot.iso)!==Date.parse(position.tile.day+'T00:00:00-03:00')+position.minute*60000)
        fail('jogo não corresponde à reserva de chamada');
      match.officialGameNumber=number;seen.add(match.id);
    } else if (item.finalCategory) {
      const tile=tiles.find(tile=>tile.kind==='elimination' && tile.category===item.finalCategory);
      if (!tile || finalReservations.some(row=>row.category===item.finalCategory))
        fail('final repetida ou ausente');
      finalReservations.push({category:item.finalCategory,officialGameNumber:number});
    } else fail('item de chamada inválido');
  });
  if (seen.size!==matches.length || finalReservations.length!==3) fail('numeração incompleta');
  return finalReservations;
}

module.exports = { parseExport, assignRoster, buildMatches,
  assertNoManualConflicts, officialCallSequence,
  scheduleOfficialCallOrder, callOrderNumbers, CATEGORY_LABELS, CAPACITIES };
