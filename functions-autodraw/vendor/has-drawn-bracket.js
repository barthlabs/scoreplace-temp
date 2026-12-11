'use strict';

// Mesmo contrato de functions-autodraw/draw-core.js.
module.exports = function hasDrawnBracket(t) {
  if (!t) return false;
  return (Array.isArray(t.matches) && t.matches.length > 0)
    || (Array.isArray(t.rounds) && t.rounds.length > 0)
    || (Array.isArray(t.groups) && t.groups.length > 0);
};
