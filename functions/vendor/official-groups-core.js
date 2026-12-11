'use strict';

const normalize = value => String(value || '').trim().normalize('NFKC').toLocaleLowerCase('pt-BR');
const clone = value => JSON.parse(JSON.stringify(value));

function decodeGroup(group) {
  if (Array.isArray(group)) return group;
  if (group && !Array.isArray(group) && Array.isArray(group.players)) return group.players;
  throw new Error('Formato de grupo oficial inválido.');
}

function decodeMap(map) {
  if (!map || typeof map !== 'object' || Array.isArray(map)) throw new Error('Mapa de grupos oficiais inválido.');
  return Object.fromEntries(Object.entries(map).map(([category, groups]) => {
    if (!Array.isArray(groups)) throw new Error('Categoria sem grupos oficiais.');
    return [category, groups.map(group => decodeGroup(group).slice())];
  }));
}

function encodeMap(map) {
  return Object.fromEntries(Object.entries(map).map(([category, groups]) =>
    [category, groups.map(group => ({ players: group.slice() }))]));
}

function hasLegacyGroups(map) {
  return !!map && Object.values(map).some(groups => Array.isArray(groups) && groups.some(Array.isArray));
}

function current(tournament) {
  const canonical = tournament.officialGroupsByCategory;
  const legacy = tournament.camisOfficialGroups;
  const canonicalDecoded = decodeMap(canonical || legacy || {});
  if (canonical && legacy && JSON.stringify(canonicalDecoded) !== JSON.stringify(decodeMap(legacy))) {
    throw new Error('Os mapas de grupos oficiais divergem; revise o torneio antes de editar.');
  }
  return canonicalDecoded;
}

function assertWritable(tournament) {
  current(tournament);
  if (hasLegacyGroups(tournament.officialGroupsByCategory) || hasLegacyGroups(tournament.camisOfficialGroups)) {
    throw new Error('Grupos no formato histórico são somente leitura; faça a migração autorizada antes de editar.');
  }
}

function replacement(tournament, category, expectedName, newName, position) {
  assertWritable(tournament);
  const source = current(tournament);
  const groups = source[category];
  if (!Array.isArray(groups)) throw new Error('Categoria sem grupos oficiais.');
  const hits = [];
  groups.forEach((group, gi) => group.forEach((name, si) => {
    if (normalize(name) === normalize(expectedName)) hits.push([gi, si]);
  }));
  if (hits.length !== 1) throw new Error('Vaga oficial ausente ou ambígua. Atualize o torneio.');
  const [groupIndex, slotIndex] = hits[0];
  if (position && (position.groupIndex !== groupIndex || position.slotIndex !== slotIndex)) {
    throw new Error('A posição da vaga mudou. Atualize o torneio.');
  }
  if (groups.some((group, gi) => group.some((name, si) =>
    (gi !== groupIndex || si !== slotIndex) && normalize(name) === normalize(newName)))) {
    throw new Error('Já existe atleta com esse nome na categoria.');
  }
  const updated = clone(source);
  updated[category][groupIndex][slotIndex] = newName;
  const encoded = encodeMap(updated);
  return { groupIndex, slotIndex, patch: { officialGroupsByCategory: encoded,
    ...(tournament.camisOfficialGroups ? { camisOfficialGroups: clone(encoded) } : {}) } };
}

function saveCategory(tournament, category, expectedGroups, expectedNames, groups, names) {
  assertWritable(tournament);
  const source = current(tournament), before = source[category] || [];
  const oldNames = tournament.officialGroupNamesByCategory?.[category] || [];
  if (JSON.stringify(before) !== JSON.stringify(expectedGroups) ||
      JSON.stringify(oldNames) !== JSON.stringify(expectedNames)) {
    throw new Error('Os grupos desta categoria mudaram em outra sessão. Atualize o torneio.');
  }
  if (!Array.isArray(groups) || (before.length > 0 && groups.length !== before.length) ||
      groups.some(group => !Array.isArray(group) || group.length !== 4 ||
        group.some(name => typeof name !== 'string' || !name.trim())) ||
      !Array.isArray(names) || names.length !== groups.length ||
      names.some(name => typeof name !== 'string' || !name.trim() || name.length > 48)) {
    throw new Error('Grupos ou nomes inválidos.');
  }
  const flat = groups.flat().map(normalize);
  const prior = before.length ? before.flat().map(normalize) :
    (Array.isArray(tournament.participants) ? tournament.participants : []).filter(item => {
      const labels = item?.categories || [item?.category || item?.categoryId];
      return (Array.isArray(labels) ? labels : [labels]).some(label => normalize(label) === normalize(category));
    }).map(item => normalize(item.displayName || item.name));
  if (flat.length !== prior.length || new Set(flat).size !== flat.length ||
      flat.some(name => !prior.includes(name)) || new Set(names.map(normalize)).size !== names.length) {
    throw new Error('A categoria deve conservar exatamente os inscritos e os nomes únicos de grupos.');
  }
  const updated = clone(source);
  updated[category] = groups.map(group => group.map(name => name.trim()));
  const encoded = encodeMap(updated);
  const updatedNames = clone(tournament.officialGroupNamesByCategory || {});
  updatedNames[category] = names.map(name => name.trim());
  return { officialGroupsByCategory: encoded, officialGroupNamesByCategory: updatedNames,
    ...(tournament.camisOfficialGroups ? { camisOfficialGroups: clone(encoded) } : {}) };
}

module.exports = { current, decodeMap, decodeGroup, encodeMap, hasLegacyGroups, assertWritable, replacement, saveCategory };
