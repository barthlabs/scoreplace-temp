// Permissão declarativa para publicar o arquivo do regulamento.
// A exceção histórica só vale quando o documento ainda não declara a escolha.
(function (root, factory) {
  const policy = factory();
  if (typeof module === 'object' && module.exports) module.exports = policy;
  if (root) root.ScoreplaceRegulationUploadPolicy = policy;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  const VALUES = Object.freeze(['organization', 'organization_referees']);
  const HISTORICAL_ID = 'tour_1795032904592_b767e74d477070775d1086045c6bfe12';
  const valid = value => VALUES.includes(value);
  function effective(t, id) {
    if (Object.prototype.hasOwnProperty.call(t || {}, 'regulationUploadPolicy')) {
      return valid(t.regulationUploadPolicy) ? t.regulationUploadPolicy : null;
    }
    return id === HISTORICAL_ID ? 'organization_referees' : 'organization';
  }
  function canUpload(t, id, uid, organizer) {
    if (!uid) return false;
    const choice = effective(t, id);
    if (!choice) return false;
    if (organizer) return true;
    return choice === 'organization_referees' && Array.isArray(t && t.arbitros) &&
      t.arbitros.some(entry => entry && entry.uid === uid && entry.status === 'confirmed');
  }
  return Object.freeze({ VALUES, valid, effective, canUpload });
});
