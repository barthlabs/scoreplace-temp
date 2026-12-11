'use strict';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function validate(t, HttpsError) {
  const fail = message => { throw new HttpsError('invalid-argument', message); };
  const schedule = t && t.scheduleWindow;
  if (schedule == null) return [];
  // Documentos legados sem modo nem janelas preservam a leitura anterior.
  if (schedule.mode === undefined && schedule.categoryWindows === undefined && schedule.categoryDistribution === undefined && schedule.categoryTimingGroups === undefined && schedule.categoryTimingOrders === undefined && schedule.categoryCourts === undefined && schedule.categoryOpenings === undefined && schedule.autoCourtPriority === undefined && schedule.categoryPriority === undefined && schedule.categoryAllocation === undefined && schedule.categoryCourtLimits === undefined) return [];
  if (!schedule || typeof schedule !== 'object' || Array.isArray(schedule) ||
      Object.keys(schedule).some(key => !['version', 'mode', 'days', 'categoryWindows', 'categoryDistribution', 'categoryTimingGroups', 'categoryTimingOrders', 'categoryCourts', 'categoryOpenings', 'autoCourtPriority', 'categoryPriority', 'categoryAllocation', 'categoryCourtLimits', 'interleavedPlan', 'phaseCallOrder', 'groupAlternation'].includes(key))) fail('Agenda de jogos inválida.');
  if (schedule.groupAlternation !== undefined && typeof schedule.groupAlternation !== 'boolean') fail('Alternância de grupos inválida.');
  if (schedule.mode !== undefined && !['organizer', 'participants'].includes(schedule.mode)) fail('Modo de horários inválido.');
  if (schedule.mode === 'participants' && ((Array.isArray(schedule.days) && schedule.days.length) ||
      schedule.autoCourtPriority === true ||
      (Array.isArray(schedule.categoryWindows) && schedule.categoryWindows.length) ||
      (Array.isArray(schedule.categoryDistribution) && schedule.categoryDistribution.length) ||
      (Array.isArray(schedule.categoryTimingGroups) && schedule.categoryTimingGroups.length) ||
      (Array.isArray(schedule.categoryTimingOrders) && schedule.categoryTimingOrders.length) ||
      (Array.isArray(schedule.categoryCourts) && schedule.categoryCourts.length) ||
      (Array.isArray(schedule.categoryCourtLimits) && schedule.categoryCourtLimits.length) ||
      (Array.isArray(schedule.categoryOpenings) && schedule.categoryOpenings.length) || schedule.interleavedPlan)) fail('Jogos combinados pelos participantes não podem ter grade fixa.');
  if (schedule.mode === 'organizer' && (!Array.isArray(schedule.days) || !schedule.days.length)) fail('Informe ao menos um dia com jogos.');
  if (schedule.mode === 'organizer') {
    const phaseStart = String(t.startDate || '').slice(0, 10), phaseEnd = String(t.endDate || '').slice(0, 10);
    if (!DATE.test(phaseStart) || !DATE.test(phaseEnd) || phaseStart > phaseEnd) fail('Datas da fase inválidas.');
    if (schedule.days.length > 128) fail('Agenda com dias demais.');
    const seen = new Set();
    schedule.days.forEach(day => {
      if (!day || typeof day !== 'object' || Array.isArray(day) ||
          !DATE.test(day.day) || day.day < phaseStart || day.day > phaseEnd || seen.has(day.day) ||
          !TIME.test(day.startTime) || !TIME.test(day.endTime) || day.startTime >= day.endTime) fail('Dia da agenda inválido.');
      seen.add(day.day);
    });
  }
  const categories = new Set((Array.isArray(t.combinedCategories) ? t.combinedCategories : [])
    .map(value => String(value || '').trim()).filter(Boolean));
  if(schedule.autoCourtPriority !== undefined && typeof schedule.autoCourtPriority !== 'boolean') fail('Distribuição automática de quadras inválida.');
  const dayKeys=new Set((Array.isArray(schedule.days) ? schedule.days : []).map(row=>row && row.day));
  if(schedule.categoryPriority !== undefined) {
    if(!Array.isArray(schedule.categoryPriority) || schedule.categoryPriority.length>128 ||
        (schedule.categoryPriority.length && (schedule.mode!=='organizer' || schedule.autoCourtPriority!==true)))
      fail('Prioridade das categorias inválida.');
    const used=new Set();
    schedule.categoryPriority.forEach(row=>{
      if(!row || typeof row!=='object' || Array.isArray(row) ||
          Object.keys(row).sort().join(',')!=='categories,day' || !dayKeys.has(row.day) || used.has(row.day) ||
          !Array.isArray(row.categories) || row.categories.length>categories.size ||
          row.categories.some((category,index)=>!categories.has(category) || row.categories.indexOf(category)!==index))
        fail('Prioridade das categorias inválida.');
      used.add(row.day);
    });
  }
  if(schedule.categoryAllocation !== undefined) {
    if(!Array.isArray(schedule.categoryAllocation) || schedule.categoryAllocation.length>128 ||
        (schedule.categoryAllocation.length && (schedule.mode!=='organizer' || schedule.autoCourtPriority!==true)))
      fail('Uso das quadras por dia inválido.');
    const used=new Set();
    schedule.categoryAllocation.forEach(row=>{
      if(!row || typeof row!=='object' || Array.isArray(row) ||
          Object.keys(row).sort().join(',')!=='day,mode' || !dayKeys.has(row.day) || used.has(row.day) ||
          !['compact','spread'].includes(row.mode)) fail('Uso das quadras por dia inválido.');
      used.add(row.day);
    });
  }
  const courtLimits = schedule.categoryCourtLimits;
  if (courtLimits !== undefined) {
    if (!Array.isArray(courtLimits) || courtLimits.length > 128 ||
        (courtLimits.length && (schedule.mode !== 'organizer' || schedule.autoCourtPriority !== true)))
      fail('Limite de quadras por categoria inválido.');
    const total = Number(t.courtCount), used = new Set();
    courtLimits.forEach(row => {
      if (!row || typeof row !== 'object' || Array.isArray(row) ||
          Object.keys(row).sort().join(',') !== 'category,maxCourts' ||
          typeof row.category !== 'string' || !categories.has(row.category) || used.has(row.category) ||
          !Number.isSafeInteger(total) || total < 1 || total > 128 ||
          !Number.isSafeInteger(row.maxCourts) || row.maxCourts < 1 || row.maxCourts > total)
        fail('Limite de quadras por categoria inválido.');
      used.add(row.category);
    });
  }
  const courtPools = schedule.categoryCourts;
  if (courtPools !== undefined) {
    if (!Array.isArray(courtPools) || courtPools.length > 128 ||
        (courtPools.length && schedule.mode !== 'organizer')) fail('Quadras por categoria inválidas.');
    const days = new Set((Array.isArray(schedule.days) ? schedule.days : []).map(row => row && row.day));
    const total = Number(t.courtCount), used = new Set();
    courtPools.forEach(row => {
      if (!row || typeof row !== 'object' || Array.isArray(row) ||
          Object.keys(row).sort().join(',') !== 'category,courts,day' ||
          typeof row.category !== 'string' || !categories.has(row.category) || !days.has(row.day) ||
          !Number.isSafeInteger(total) || total < 2 || total > 128 ||
          !Array.isArray(row.courts) || row.courts.length < 1 || row.courts.length >= total ||
          row.courts.some((court,index) => !Number.isSafeInteger(court) || court < 1 || court > total ||
            index > 0 && court <= row.courts[index-1]) ||
          used.has(JSON.stringify([row.category,row.day]))) fail('Quadras por categoria inválidas.');
      used.add(JSON.stringify([row.category,row.day]));
      const slots = (t.categorySchedule && t.categorySchedule.slots || []).filter(slot => slot.category === row.category);
      if (slots.length && !slots.some(slot => slot.day === row.day))
        fail('As quadras da categoria não coincidem com o dia escolhido para seus jogos.');
    });
    if (courtPools.length && schedule.interleavedPlan && schedule.interleavedPlan.schedulePolicyVersion !== 1)
      fail('Gere uma nova proposta de grade para aplicar as quadras por categoria.');
  }
  const openings=schedule.categoryOpenings;
  if (openings !== undefined) {
    if (!Array.isArray(openings) || openings.length > 64 ||
        (openings.length && schedule.mode !== 'organizer')) fail('Reservas de abertura inválidas.');
    const days=new Map((Array.isArray(schedule.days) ? schedule.days : []).map(row=>[row.day,row]));
    const total=Number(t.courtCount),used=new Set();
    openings.forEach(row=>{
      const day=days.get(row?.day);
      if (!row || typeof row !== 'object' || Array.isArray(row) ||
          Object.keys(row).sort().join(',') !== 'category,courts,day,startTime' ||
          typeof row.category !== 'string' || !categories.has(row.category) || used.has(row.category) ||
          !day || !TIME.test(row.startTime) || row.startTime < day.startTime || row.startTime >= day.endTime ||
          !Number.isSafeInteger(total) || total < 1 || total > 128 ||
          !Array.isArray(row.courts) || !row.courts.length || row.courts.length > 8 ||
          row.courts.some((court,index)=>!Number.isSafeInteger(court) || court < 1 || court > total ||
            index > 0 && court <= row.courts[index-1])) fail('Reservas de abertura inválidas.');
      used.add(row.category);
      const slots=(t.categorySchedule?.slots || []).filter(slot=>slot.category===row.category);
      if(slots.length && !slots.some(slot=>slot.day===row.day)) fail('A abertura não coincide com o dia da categoria.');
      const windows=(Array.isArray(schedule.categoryWindows) ? schedule.categoryWindows : []).filter(window=>window && window.category===row.category);
      if(windows.length && !windows.some(window=>window.day===row.day &&
          row.startTime>=window.startTime && row.startTime<window.endTime))
        fail('A abertura não cabe na faixa da categoria.');
      const pool=(courtPools || []).find(pool=>pool.category===row.category && pool.day===row.day);
      if(pool && row.courts.some(court=>!pool.courts.includes(court)))
        fail('A abertura usa quadra não permitida para a categoria.');
    });
    for(let i=0;i<openings.length;i++) for(let j=i+1;j<openings.length;j++) {
      const a=openings[i],b=openings[j];
      if(a.day===b.day && a.startTime===b.startTime && a.courts.some(court=>b.courts.includes(court)))
        fail('Duas aberturas ocupam a mesma quadra no mesmo horário.');
    }
    if(openings.length && schedule.interleavedPlan && schedule.interleavedPlan.schedulePolicyVersion!==1)
      fail('Gere uma nova proposta de grade para aplicar as reservas de abertura.');
  }
  const distribution = schedule.categoryDistribution;
  if (distribution !== undefined) {
    if (!Array.isArray(distribution) || distribution.length > 128 ||
        (distribution.length && schedule.mode !== 'organizer'))
      fail('Distribuição por categoria inválida.');
    const used = new Set();
    distribution.forEach(row => {
      if (!row || typeof row !== 'object' || Array.isArray(row) ||
          Object.keys(row).sort().join(',') !== 'category,mode' ||
          typeof row.category !== 'string' || !categories.has(row.category) || used.has(row.category) ||
          !['compact', 'spread'].includes(row.mode)) fail('Distribuição por categoria inválida.');
      used.add(row.category);
    });
  }
  const timingGroups = schedule.categoryTimingGroups;
  if (timingGroups !== undefined) {
    if (!Array.isArray(timingGroups) || timingGroups.length > 16 ||
        (timingGroups.length && schedule.mode !== 'organizer')) fail('Alinhamento de categorias inválido.');
    const days = new Set((Array.isArray(schedule.days) ? schedule.days : []).map(row => row && row.day));
    const used = new Set();
    timingGroups.forEach(group => {
      if (!group || typeof group !== 'object' || Array.isArray(group) ||
          Object.keys(group).sort().join(',') !== 'align,categories,day' ||
          !days.has(group.day) || !['start', 'end', 'both'].includes(group.align) ||
          !Array.isArray(group.categories) || group.categories.length < 2 || group.categories.length > 8 ||
          group.categories.some((category, index) => typeof category !== 'string' ||
            !categories.has(category) || index > 0 && category <= group.categories[index - 1]))
        fail('Alinhamento de categorias inválido. Revise o dia e as categorias selecionadas.');
      group.categories.forEach(category => {
        for (const boundary of group.align === 'both' ? ['start', 'end'] : [group.align]) {
          const key = JSON.stringify([group.day, category, boundary]);
          if (used.has(key)) fail('A categoria ' + category.slice(0, 80) + ' já participa de um alinhamento de ' +
            (boundary === 'start' ? 'início' : 'término') + ' em ' + group.day + '.');
          used.add(key);
        }
      });
    });
    if (timingGroups.length && schedule.interleavedPlan && schedule.interleavedPlan.schedulePolicyVersion !== 1)
      fail('Gere uma nova proposta de grade para aplicar o alinhamento entre categorias.');
  }
  const timingOrders = schedule.categoryTimingOrders;
  if (timingOrders !== undefined) {
    if (!Array.isArray(timingOrders) || timingOrders.length > 32 ||
        (timingOrders.length && schedule.mode !== 'organizer')) fail('Ordem entre categorias inválida.');
    const days = new Set((Array.isArray(schedule.days) ? schedule.days : []).map(row => row && row.day));
    const seen = new Set(), graphs = new Map();
    timingOrders.forEach(row => {
      if (!row || typeof row !== 'object' || Array.isArray(row) ||
          Object.keys(row).sort().join(',') !== 'after,before,boundary,day' ||
          !days.has(row.day) || !['start', 'end', 'after_end'].includes(row.boundary) ||
          typeof row.before !== 'string' || typeof row.after !== 'string' ||
          row.before === row.after || !categories.has(row.before) || !categories.has(row.after))
        fail('Ordem entre categorias inválida. Revise o dia e as categorias selecionadas.');
      const key = JSON.stringify([row.day, row.boundary, row.before, row.after]);
      if (seen.has(key)) fail('Relação de ordem repetida entre ' + row.before + ' e ' + row.after + '.');
      seen.add(key);
      if ((timingGroups || []).some(group => group.day === row.day &&
          (group.align === row.boundary || (row.boundary !== 'after_end' && group.align === 'both')) &&
          group.categories.includes(row.before) && group.categories.includes(row.after)))
        fail('As categorias ' + row.before + ' e ' + row.after + ' não podem começar ou terminar juntas e em ordem no mesmo limite.');
      const graphKey = JSON.stringify([row.day, row.boundary === 'after_end' ? 'start' : row.boundary]);
      if (!graphs.has(graphKey)) graphs.set(graphKey, new Map());
      const graph = graphs.get(graphKey);
      if (!graph.has(row.before)) graph.set(row.before, new Set());
      graph.get(row.before).add(row.after);
    });
    graphs.forEach(graph => {
      const visiting = new Set(), done = new Set();
      function visit(category) {
        if (visiting.has(category)) fail('A ordem entre categorias forma um ciclo no mesmo dia e limite.');
        if (done.has(category)) return;
        visiting.add(category);
        for (const next of graph.get(category) || []) visit(next);
        visiting.delete(category);done.add(category);
      }
      for (const category of graph.keys()) visit(category);
    });
    if (timingOrders.length && schedule.interleavedPlan && schedule.interleavedPlan.schedulePolicyVersion !== 1)
      fail('Gere uma nova proposta de grade para aplicar a ordem entre categorias.');
  }
  const windows = schedule.categoryWindows;
  if (windows === undefined) return [];
  if (!Array.isArray(windows) || windows.length > 200) fail('Horários por categoria inválidos.');
  if (!windows.length) return [];
  const days = new Map();
  if (!Array.isArray(schedule.days)) fail('Dias da agenda inválidos.');
  schedule.days.forEach(day => {
    if (!day || typeof day !== 'object' || Array.isArray(day) ||
        Object.keys(day).some(key => !['day', 'startTime', 'endTime', 'categoryFlow'].includes(key)) ||
        !DATE.test(day.day) || !TIME.test(day.startTime) || !TIME.test(day.endTime) ||
        day.startTime >= day.endTime || days.has(day.day)) fail('Dia da agenda inválido.');
    days.set(day.day, day);
  });
  if (!categories.size || !days.size) {
    const first = windows[0] || {};
    fail('A faixa de ' + String(first.category || '').slice(0, 80) + ' em ' + String(first.day || '').slice(0, 10) +
      ' exige uma categoria existente e um dia geral configurado.');
  }
  const phaseStart = String(t.startDate || '').slice(0, 10);
  const phaseEnd = String(t.endDate || '').slice(0, 10);
  if (!DATE.test(phaseStart) || !DATE.test(phaseEnd) || phaseStart > phaseEnd) {
    const first = windows[0] || {};
    fail('A faixa de ' + String(first.category || '').slice(0, 80) + ' em ' + String(first.day || '').slice(0, 10) +
      ' exige datas de início e término da fase válidas.');
  }
  const used = new Set();
  windows.forEach(window => {
    if (!window || typeof window !== 'object' || Array.isArray(window) ||
        Object.keys(window).some(key => !['category', 'day', 'startTime', 'endTime'].includes(key))) fail('Horário de categoria inválido.');
    const category = String(window.category || '').trim(), day = days.get(window.day);
    if (!categories.has(category) || !day || window.day < phaseStart || window.day > phaseEnd ||
        !TIME.test(window.startTime) || !TIME.test(window.endTime) ||
        window.startTime >= window.endTime || window.startTime < day.startTime || window.endTime > day.endTime) {
      fail('A faixa de ' + category.slice(0, 80) + ' em ' + String(window.day || '').slice(0, 10) + ' precisa caber no dia geral e pertencer a uma categoria existente.');
    }
    const key = category + '\u0000' + window.day;
    if (used.has(key)) fail('Há dois horários para a mesma categoria no mesmo dia.');
    used.add(key);
  });
  return windows;
}

function assessGenerated(t, estimate, HttpsError) {
  if (!t || !t.scheduleWindow || t.scheduleWindow.categoryWindows === undefined) return null;
  try { validate(t, HttpsError); }
  catch (error) { return { pulou: 'agenda-categoria-invalida', error }; }
  if (!Array.isArray(t.scheduleWindow.categoryWindows) || !t.scheduleWindow.categoryWindows.length) return null;
  const estimated = typeof estimate === 'function' ? estimate(t) : null;
  return estimated && estimated.cabe === true ? null : { pulou: 'agenda-categoria-nao-cabe' };
}

module.exports = { validate, assessGenerated };
