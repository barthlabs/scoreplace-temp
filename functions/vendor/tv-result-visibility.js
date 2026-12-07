// Seleção editorial dos placares exibidos na TV. Não altera jogos nem classificação.
(function (root, factory) {
  const policy = factory();
  if (typeof module === 'object' && module.exports) module.exports = policy;
  if (root) root.ScoreplaceTvResultVisibility = policy;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  const HISTORICAL_ID = 'tour_1795032904592_b767e74d477070775d1086045c6bfe12';
  const HISTORICAL_CATEGORIES = ['Fem B', 'Fem C', 'Masc C', 'Masc PROFESSORES'];
  const empty = () => ({version:1,hidden:[]});
  function plain(value) {
    return !!value && Object.prototype.toString.call(value) === '[object Object]';
  }
  function normalize(input) {
    if (!plain(input) || Object.keys(input).some(key => !['version','hidden'].includes(key)) ||
        input.version !== 1 || !Array.isArray(input.hidden) || input.hidden.length > 64)
      throw new Error('Seleção de resultados da TV inválida.');
    const seen = new Set();
    const hidden = input.hidden.map(item => {
      if (!plain(item) || Object.keys(item).some(key => !['phaseIndex','category'].includes(key)) ||
          !Number.isInteger(item.phaseIndex) || item.phaseIndex < 0 || item.phaseIndex > 11 ||
          typeof item.category !== 'string' || item.category !== item.category.trim() ||
          !item.category || item.category.length > 160 || /[\x00-\x1f\x7f]/.test(item.category))
        throw new Error('Seleção de resultados da TV inválida.');
      const key = item.phaseIndex + '\0' + item.category;
      if (seen.has(key)) throw new Error('Resultado repetido na configuração da TV.');
      seen.add(key);
      return {phaseIndex:item.phaseIndex,category:item.category};
    });
    const result = {version:1,hidden};
    if (JSON.stringify(result).length > 12000) throw new Error('Seleção de resultados da TV grande demais.');
    return result;
  }
  function effective(t, groupVariant) {
    if (Object.prototype.hasOwnProperty.call(t || {}, 'tvResultVisibility')) {
      try { return {value:normalize(t.tvResultVisibility),error:null,legacy:false}; }
      catch (_) { return {value:null,error:'invalid',legacy:false}; }
    }
    // Compatibilidade até migrar o documento publicado, com censo e equivalência.
    if (String(t && t.id) === HISTORICAL_ID && groupVariant) {
      return {value:{version:1,hidden:HISTORICAL_CATEGORIES.map(category => ({phaseIndex:0,category}))},error:null,legacy:true};
    }
    return {value:empty(),error:null,legacy:false};
  }
  function visible(resolved, match) {
    if (!resolved || !resolved.value) return false;
    const phaseIndex = Number(match && match.phaseIndex || 0);
    const category = String(match && match.category || '');
    return !resolved.value.hidden.some(row => row.phaseIndex === phaseIndex && row.category === category);
  }
  return Object.freeze({empty,normalize,effective,visible});
});
