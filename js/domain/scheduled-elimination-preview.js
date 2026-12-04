// Read-only cards for elimination positions already reserved in the phase grid.
(function (root) {
  'use strict';
  function preview(t, matches, announced) {
    var model = root.ScoreplacePhaseGridPlan, plan = t?.scheduleWindow?.interleavedPlan;
    if (plan?.schema !== 2 || !model?.describeProjectedTiles || !model?.matchupSides) return [];
    try {
      var tiles = model.describeProjectedTiles(t, model.expand(plan, t), root);
      var numbers = model.numbered(tiles, plan), stages = model.eliminationLabels(tiles);
      var actual = (matches || []).concat(announced || []);
      var sourceGroups = root._phasesEngine?.prevPhaseGroups ? root._phasesEngine.prevPhaseGroups(t) : [];
      var finished = root.ScoreplaceCourtOccupancy?.isFinished ||
        function (game) { return !!(game && (game.winner || game.resultAt || game.wo)); };
      function resolvedSide(tile, source, fallback) {
        if (!source?.groupNumber) return fallback;
        var group = sourceGroups.find(function (item) {
          return String(item.category || '') === String(tile.category || '') &&
            Number(item.groupIdx) + 1 === Number(source.groupNumber);
        });
        if (!group?.matches?.length || !group.matches.every(finished) || !root._computeMonarchStandings ||
            t.phaseTieAutoError && Number(t.phaseTieAutoError.phaseIndex) === Number(tile.phaseIndex) - 1) return fallback;
        var tieBook = t.phaseTieDecisions?.[String(Number(tile.phaseIndex) - 1)] || {};
        var prefix = 'group-' + sourceGroups.indexOf(group) + ':';
        if (Object.keys(tieBook).some(function (key) {
          return key.indexOf(prefix) === 0 && tieBook[key] && tieBook[key].status !== 'complete';
        })) return fallback;
        var rows = root._computeMonarchStandings(group, t, tile.category) || [];
        var names = (source.ranks || []).map(function (rank) { return rows[Number(rank) - 1]?.name; });
        return names.length && names.every(Boolean) ? names.join(' / ') : fallback;
      }
      return tiles.filter(function (tile) {
        return tile.kind === 'elimination' && Number(tile.phaseIndex || 0) > Number(t.currentPhaseIndex || 0) &&
          Number(numbers[tile.id]) > 0;
      }).map(function (tile) {
        var category = String(tile.category || ''), phaseIndex = Number(tile.phaseIndex || 0);
        var number = Number(numbers[tile.id]), stage = String(stages[tile.id] || 'Eliminatória').replace(/^Semifinais$/, 'Semifinal');
        var reservation = stage.toLowerCase() === 'final' &&
          (t.externalOfficialDraw?.finalReservations || []).find(function (item) { return item.category === category; });
        var officialNumber = Number(reservation?.officialGameNumber) || null;
        var alreadyReal = actual.some(function (game) {
          if (!game || String(game.category || '') !== category) return false;
          if (officialNumber && Number(game.officialGameNumber || game.officialNumber) === officialNumber) return true;
          if (game.scheduleTileId === tile.id || game.phaseGridTileId === tile.id) return true;
          if (Number(game.phaseIndex || 0) !== phaseIndex) return false;
          return Number(game.scheduledGameNumber || game._gameNum || game.number) === number;
        });
        if (alreadyReal) return null;
        var matchup = model.matchupSides(tile, tiles, plan).map(function (side) {
          return String(side || 'A definir').replace(/\bgrupo\b/gi, 'Grupo');
        });
        var starts = model.gameStarts(tile, t), minute = starts[0];
        var clock = model.clock ? model.clock(minute) : tile.startTime;
        var zone = root.ScoreplaceMatchDay?.eventZone(t) || 'America/Sao_Paulo';
        var scheduledAt = root.ScoreplaceMatchDay?.dayTimeMs
          ? root.ScoreplaceMatchDay.dayTimeMs(tile.day, clock, zone)
          : /^\d{4}-\d{2}-\d{2}$/.test(tile.day || '') && Number.isFinite(minute)
            ? Date.parse(tile.day + 'T00:00:00-03:00') + minute * 60000 : NaN;
        return { tileId:tile.id, number:number, officialNumber:officialNumber, category:category,
          phaseIndex:phaseIndex, stage:stage, blocked:true, day:tile.day, startTime:tile.startTime,
          court:Number(tile.court), scheduledAt:scheduledAt,
          a:resolvedSide(tile,tile.display?.sources?.[0],matchup[0] || 'A definir'),
          b:resolvedSide(tile,tile.display?.sources?.[1],matchup[1] || 'A definir'),
          ta:{name:'',color:'#94a3b8'}, tb:{name:'',color:'#94a3b8'} };
      }).filter(Boolean).sort(function (a, b) {
        return a.scheduledAt - b.scheduledAt || a.court - b.court || a.number - b.number;
      });
    } catch (error) {
      if (root._warn) root._warn('Prévia da próxima fase indisponível', error);
      return [];
    }
  }
  root.ScoreplaceScheduledEliminationPreview = { build:preview };
  if (typeof module !== 'undefined' && module.exports) module.exports = { build:preview };
})(typeof window !== 'undefined' ? window : globalThis);
