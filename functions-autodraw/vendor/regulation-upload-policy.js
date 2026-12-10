// Permissão operacional fixa: organização ou árbitro confirmado.
(function (root, factory) {
  const policy = factory();
  if (typeof module === 'object' && module.exports) module.exports = policy;
  if (root) root.ScoreplaceRegulationUploadPolicy = policy;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  const effective = () => 'organization_referees';
  function canUpload(t, id, uid, organizer) {
    if (!uid) return false;
    if (organizer) return true;
    return Array.isArray(t && t.arbitros) &&
      t.arbitros.some(entry => entry && entry.uid === uid && entry.status === 'confirmed');
  }
  return Object.freeze({ effective, canUpload });
});
