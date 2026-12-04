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

function moveerScheduleSwap(plan) {
  if (!plan || plan.schema !== 2 || !Array.isArray(plan.blocks)) fail('grade intercalada indisponível');
  const find = (category, groupNumber) => plan.blocks.find(block =>
    block.phaseIndex === 0 && block.kind === 'groups' && block.category === category &&
    block.groupNumber === groupNumber && block.round === 1 && block.sequence ===
      (category === 'Fem C' ? 2 : 1));
  const femC = find('Fem C', 1), femB = find('Fem B', 2);
  if (!femC || !femB || femC.startTime !== '09:00' || femB.startTime !== '09:30' ||
      femC.day !== femB.day || femC.games !== 1 || femB.games !== 1)
    fail('posição esperada para deslocar o jogo 31 não existe');
  const first = { startTime: femC.startTime, courts: femC.courts };
  femC.startTime = femB.startTime; femC.courts = femB.courts;
  femB.startTime = first.startTime; femB.courts = first.courts;
  return plan;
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

// The phase plan reserves future finals among group games. Number every position,
// including those reservations, by actual start time and court. Keep the plan's
// scheduledGameNumber untouched: it is an internal reference used by the engine.
function chronologicalNumbers(tournament, matches, slots, model) {
  const plan = tournament.scheduleWindow?.interleavedPlan;
  if (plan?.schema !== 2 || !model?.expand || !model?.numbered || !model?.gameStarts)
    fail('plano de posições indisponível para numerar');
  const tiles = model.expand(plan, tournament);
  const internal = model.numbered(tiles, plan);
  const positions = [];
  for (const tile of tiles) {
    const starts = model.gameStarts(tile, tournament);
    const base = internal[tile.id];
    if (!Number.isSafeInteger(base) || starts.length !== tile.games || !Number.isSafeInteger(tile.court))
      fail('posição sem horário ou número interno');
    const midnight = Date.parse(String(tile.day) + 'T00:00:00-03:00');
    if (!Number.isFinite(midnight)) fail('dia da posição inválido');
    starts.forEach((minute, index) => {
      if (!Number.isFinite(minute)) fail('horário da posição inválido');
      positions.push({ internal:base + index, time:midnight + minute * 60000,
        court:tile.court, tileId:tile.id, index, kind:tile.kind, category:tile.category });
    });
  }
  if (positions.length !== 119 || plan.totalGames !== 119 || matches.length !== 116 || slots.length !== 116)
    fail('contagem de posições da grade divergente');
  positions.sort((a,b) => a.time-b.time || a.court-b.court ||
    a.tileId.localeCompare(b.tileId) || a.index-b.index);
  const byInternal = new Map();
  positions.forEach((position,index) => {
    if (byInternal.has(position.internal)) fail('posição interna repetida');
    position.display = index + 1;
    byInternal.set(position.internal, position);
  });
  const byMatch = new Map(matches.map(match => [String(match.id), match]));
  const used = new Set();
  for (const slot of slots) {
    const match = byMatch.get(String(slot.matchId));
    const position = byInternal.get(Number(slot.scheduledGameNumber));
    if (!match || !position || position.kind !== 'groups' || used.has(match.id) ||
        Date.parse(slot.iso) !== position.time ||
        slot.court !== String(tournament.courtNames?.[position.court-1] || 'Quadra ' + position.court))
      fail('jogo não corresponde à posição cronológica');
    match.officialGameNumber = position.display;
    used.add(match.id);
  }
  if (used.size !== 116) fail('jogos sem número cronológico');
  const finals = positions.filter(position => position.kind === 'elimination');
  if (finals.length !== 3 || new Set(finals.map(item => item.category)).size !== 3)
    fail('reservas das finais divergentes');
  return finals.map(position => ({ category:position.category, officialGameNumber:position.display }));
}

module.exports = { parseExport, assignRoster, buildMatches, moveerScheduleSwap,
  assertNoManualConflicts, chronologicalNumbers, CATEGORY_LABELS, CAPACITIES };
