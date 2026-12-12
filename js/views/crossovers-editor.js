(function () {
  'use strict';
  var state = null;
  var patterns = [
    'J1/J2 × J3/J4',
    'J1/J3 × J2/J4',
    'J1/J4 × J2/J3'
  ];
  function safe(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function groupsOf(category) {
    return (state.context.t.officialGroupsByCategory || state.context.t.camisOfficialGroups || {})[category] || [];
  }
  function activeOrder() {
    return state.scope === 'general' ? state.generalOrders[state.groupCount] : state.orders[state.category];
  }
  function effectiveOrders() {
    if (state.scope !== 'general') return state.orders;
    var result={};
    state.categories.forEach(function(category){result[category]=state.generalOrders[groupsOf(category).length].slice();});
    return result;
  }
  function nameOf(category, number) {
    return state.context.t.officialGroupNamesByCategory?.[category]?.[number - 1] || 'Grupo ' + number;
  }
  function validCategory(category, orders) {
    var count = groupsOf(category).length;
    return [2,4,8].includes(count) &&
      !window.FORMAT2.officialGroupOrderError({[category]:orders[category]},[category],{[category]:count});
  }
  function issue() {
    var orders=effectiveOrders();
    for (var i=0;i<state.categories.length;i++) {
      var category=state.categories[i];
      if (!validCategory(category,orders)) return 'Revise ' + category + ': a categoria precisa ter 2, 4 ou 8 grupos e cada grupo deve aparecer uma vez.';
    }
    return window.FORMAT2.openingMatchOrderError(state.matchOrder);
  }
  function swap(first, second) {
    if (state.context.locked || first === second) return;
    var order=activeOrder();
    if (first < 0 || second < 0 || first >= order.length || second >= order.length) return;
    var value=order[first];order[first]=order[second];order[second]=value;
    if (state.scope === 'category') state.invalid.delete(state.category);
    state.selected=null;render();
  }
  function moveMatch(first, second) {
    if (state.context.locked || state.mode !== 'structured' || first === second || first < 0 || second < 0 || first > 2 || second > 2) return;
    var value=state.matchOrder[first];state.matchOrder[first]=state.matchOrder[second];state.matchOrder[second]=value;
    state.selected=null;render();
  }
  function close() {
    if (!state) return;
    state.root.remove();
    state=null;
  }
  function render() {
    if (!state) return;
    var root=state.root, category=state.category, order=activeOrder() || [];
    var oldScroll=root.querySelector('.sp-cross-scroll');
    var scrollTop=oldScroll?oldScroll.scrollTop:0;
    var focused=root.contains(document.activeElement)?document.activeElement:null;
    var focusKey=focused?Object.fromEntries(['kind','pos','move','scope','mode','category','count','resetGroups','resetMatches','close','apply'].filter(function(key){return focused.dataset[key]!==undefined;}).map(function(key){return [key,focused.dataset[key]];})):null;
    var count=state.scope==='general'?state.groupCount:groupsOf(category).length;
    var locked=state.context.locked, supported=[2,4,8].includes(count);
    var problem=issue();
    root.innerHTML='<div class="sp-cross-dialog" role="dialog" aria-modal="true" aria-labelledby="sp-cross-title">'+
      '<header class="sp-cross-head"><div class="sp-cross-actions"><button type="button" class="btn btn-secondary" data-close>← Voltar</button><div class="sp-cross-apply"><button type="button" class="btn btn-primary" data-apply'+(locked||problem?' disabled':'')+'>Aplicar cruzamentos</button><span role="status" aria-live="polite">'+safe(locked?'Jogos já gerados: os cruzamentos são somente leitura.':problem||'Pronto para aplicar. Depois, salve o torneio na ficha de edição.')+'</span></div></div><div class="sp-cross-title"><span class="sp-cross-eyebrow">CONFIGURAÇÃO DO TORNEIO</span><h2 id="sp-cross-title">Cruzamentos</h2><p>Defina quem encontra quem na eliminatória e a sequência dos jogos de cada grupo.</p></div></header>'+
      '<div class="sp-cross-scroll"><section class="sp-cross-section"><div class="sp-cross-section-head"><div><span class="sp-cross-step">01</span><h3>Primeira rodada eliminatória</h3><p>Arraste um grupo sobre outro para trocar suas posições na chave.</p></div><button type="button" class="btn btn-secondary btn-sm" data-reset-groups'+(locked?' disabled':'')+'>Restaurar pares</button></div>'+
      '<div class="sp-cross-mode sp-cross-scope" role="group" aria-label="Alcance dos cruzamentos"><button type="button" class="'+(state.scope==='general'?'is-active':'')+'" data-scope="general" aria-pressed="'+(state.scope==='general')+'"'+(locked?' disabled':'')+'>Geral<small>Mesma estrutura para categorias com o mesmo número de grupos</small></button><button type="button" class="'+(state.scope==='category'?'is-active':'')+'" data-scope="category" aria-pressed="'+(state.scope==='category')+'"'+(locked?' disabled':'')+'>Por categoria<small>Ajuste cada categoria separadamente</small></button></div>'+
      '<p class="sp-cross-mode-note">'+(state.scope==='general'?'Escolha o tamanho da chave. O arranjo será aplicado a todas as categorias com esse número de grupos.':'Escolha uma categoria para configurar seus próprios cruzamentos.')+'</p>'+
      (state.scope==='general'?'<nav class="sp-cross-tabs" aria-label="Número de grupos">'+state.groupCounts.map(function(n){return '<button type="button" class="sp-cross-tab'+(n===state.groupCount?' is-active':'')+'" data-count="'+n+'" aria-current="'+(n===state.groupCount?'true':'false')+'">'+n+' grupos</button>';}).join('')+'</nav>':'<nav class="sp-cross-tabs" aria-label="Categorias">'+state.categories.map(function(cat){return '<button type="button" class="sp-cross-tab'+(cat===category?' is-active':'')+'" data-category="'+safe(cat)+'" aria-current="'+(cat===category?'true':'false')+'">'+safe(cat)+' <small>'+groupsOf(cat).length+' grupos</small></button>';}).join('')+'</nav>')+
      (!supported ? '<p class="sp-cross-warning">Esta categoria tem '+count+' grupos. A montagem visual exige 2, 4 ou 8 grupos.</p>' :
        (state.scope==='category'&&state.invalid.has(category)?'<p class="sp-cross-warning">A ordem salva não corresponde aos grupos atuais. Restaure os pares desta categoria antes de aplicar.</p>':'')+
        '<div class="sp-cross-games">'+Array.from({length:Math.floor(order.length/2)},function(_,i){return '<article class="sp-cross-game"><div class="sp-cross-game-label">JOGO '+String(i+1).padStart(2,'0')+'</div><div class="sp-cross-pair">'+[i*2,i*2+1].map(function(pos){var number=order[pos],label=state.scope==='general'?'Grupo '+number:nameOf(category,number);return '<button type="button" class="sp-cross-group" draggable="'+!locked+'" data-kind="group" data-pos="'+pos+'" aria-label="'+safe(label)+'; posição '+(pos+1)+' na chave"><span class="sp-cross-grip" aria-hidden="true">⠿</span><span class="sp-cross-group-name">'+safe(label)+'</span><small>G'+number+'</small></button>';}).join('<span class="sp-cross-versus" aria-hidden="true">×</span>')+'</div></article>';}).join('')+'</div>')+
      '<p class="sp-cross-help">Toque em dois blocos para trocá-los. Os nomes e atletas permanecem em seus grupos.</p></section>'+
      '<section class="sp-cross-section"><div class="sp-cross-section-head"><div><span class="sp-cross-step">02</span><h3>Jogos dentro de cada grupo</h3><p>Os três confrontos são fixos. Escolha apenas a ordem em que acontecem.</p></div><button type="button" class="btn btn-secondary btn-sm" data-reset-matches'+(locked?' disabled':'')+'>Restaurar ordem</button></div>'+
      '<div class="sp-cross-mode" role="group" aria-label="Modo de ordenação dos jogos"><button type="button" class="'+(state.mode==='structured'?'is-active':'')+'" data-mode="structured" aria-pressed="'+(state.mode==='structured')+'"'+(locked?' disabled':'')+'>Estruturado<small>Você organiza</small></button><button type="button" class="'+(state.mode==='free'?'is-active':'')+'" data-mode="free" aria-pressed="'+(state.mode==='free')+'"'+(locked?' disabled':'')+'>Sorteio livre<small>O sistema sorteia a sequência</small></button></div>'+
      '<p class="sp-cross-mode-note">'+(state.mode==='free'?'Ao gerar os jogos, a sequência dos três confrontos será sorteada em cada grupo. Os atletas e as duplas possíveis não mudam.':'Arraste os jogos para escolher 1º, 2º e 3º. A mesma sequência será usada em todos os grupos.')+'</p>'+
      '<div class="sp-cross-match-list'+(state.mode==='free'?' is-disabled':'')+'">'+state.matchOrder.map(function(pattern,index){return '<article class="sp-cross-match" data-kind="match" data-pos="'+index+'" draggable="'+(!locked&&state.mode==='structured')+'"><span class="sp-cross-match-rank">'+String(index+1).padStart(2,'0')+'</span><span class="sp-cross-match-grip" aria-hidden="true">⠿</span><span class="sp-cross-match-label">'+patterns[pattern]+'</span><div class="sp-cross-match-actions"><button type="button" data-move="-1" data-pos="'+index+'" aria-label="Subir jogo '+(index+1)+'"'+(locked||state.mode==='free'||index===0?' disabled':'')+'>↑</button><button type="button" data-move="1" data-pos="'+index+'" aria-label="Descer jogo '+(index+1)+'"'+(locked||state.mode==='free'||index===2?' disabled':'')+'>↓</button></div></article>';}).join('')+'</div></section></div></div>';
    var newScroll=root.querySelector('.sp-cross-scroll');if(newScroll)newScroll.scrollTop=scrollTop;
    if(focusKey){var target=Array.from(root.querySelectorAll('button,[tabindex]')).find(function(el){return Object.keys(focusKey).every(function(key){return el.dataset[key]===focusKey[key];});});(target||root.querySelector('[data-close]'))?.focus({preventScroll:true});}
    root.querySelectorAll('[data-close]').forEach(function(el){el.onclick=close;});
    root.querySelectorAll('[data-category]').forEach(function(el){el.onclick=function(){state.category=el.dataset.category;state.selected=null;render();};});
    root.querySelectorAll('[data-count]').forEach(function(el){el.onclick=function(){state.groupCount=Number(el.dataset.count);state.selected=null;render();};});
    root.querySelectorAll('[data-scope]').forEach(function(el){el.onclick=function(){
      var next=el.dataset.scope;
      if(state.scope===next)return;
      if(next==='category'&&state.scope==='general'){state.orders=effectiveOrders();state.invalid.clear();}
      state.scope=next;state.selected=null;render();
    };});
    root.querySelector('[data-reset-groups]').onclick=function(){var next=Array.from({length:count},function(_,i){return i+1;});if(state.scope==='general')state.generalOrders[state.groupCount]=next;else{state.orders[category]=next;state.invalid.delete(category);}render();};
    root.querySelector('[data-reset-matches]').onclick=function(){state.matchOrder=[0,1,2];render();};
    root.querySelectorAll('[data-mode]').forEach(function(el){el.onclick=function(){state.mode=el.dataset.mode;state.selected=null;render();};});
    root.querySelectorAll('[data-move]').forEach(function(el){el.onclick=function(event){event.stopPropagation();moveMatch(Number(el.dataset.pos),Number(el.dataset.pos)+Number(el.dataset.move));};});
    root.querySelectorAll('[data-kind]').forEach(function(el){
      el.onclick=function(){if(locked || el.dataset.kind==='match' && state.mode!=='structured')return;var next={kind:el.dataset.kind,pos:Number(el.dataset.pos),category:category,count:count,scope:state.scope};if(state.selected&&state.selected.kind===next.kind&&state.selected.category===category&&state.selected.count===count&&state.selected.scope===state.scope){if(next.kind==='group')swap(state.selected.pos,next.pos);else moveMatch(state.selected.pos,next.pos);}else{state.selected=next;root.querySelectorAll('.is-selected').forEach(function(node){node.classList.remove('is-selected');});el.classList.add('is-selected');}};
      el.ondragstart=function(event){if(locked || el.dataset.kind==='match'&&state.mode!=='structured'){event.preventDefault();return;}state.selected={kind:el.dataset.kind,pos:Number(el.dataset.pos),category:category,count:count,scope:state.scope};event.dataTransfer.setData('text/plain','scoreplace-crossovers');event.dataTransfer.effectAllowed='move';};
      el.ondragover=function(event){if(state.selected&&state.selected.kind===el.dataset.kind)event.preventDefault();};
      el.ondrop=function(event){event.preventDefault();if(!state.selected||state.selected.kind!==el.dataset.kind||state.selected.scope!==state.scope||state.selected.count!==count||state.selected.category!==category)return;var from=state.selected.pos,to=Number(el.dataset.pos);if(el.dataset.kind==='group')swap(from,to);else moveMatch(from,to);};
    });
    root.querySelector('[data-apply]').onclick=function(){if(issue()||locked)return;if(window._f2ApplyCrossovers(effectiveOrders(),state.mode,state.matchOrder,state.scope)){close();if(window.showNotification)window.showNotification('Cruzamentos aplicados','Salve o torneio para confirmar.','success');}};
  }
  window._openTournamentCrossoversEditor=function(){
    var context=window._f2CrossoversContext&&window._f2CrossoversContext();
    if(!context||!context.t)return;
    close();
    var groups=context.t.officialGroupsByCategory||context.t.camisOfficialGroups||{};
    var categories=Object.keys(groups), existing=context.cfg.eliminatoria.officialGroupBracketGroupOrder||{};
    if(!categories.length)return;
    var orders={},invalid=new Set();
    categories.forEach(function(category){var count=groups[category].length, saved=existing[category];orders[category]=Array.isArray(saved)?saved.slice():Array.from({length:count},function(_,i){return i+1;});if(saved&&window.FORMAT2.officialGroupOrderError({[category]:saved},[category],{[category]:count}))invalid.add(category);});
    var groupCounts=Array.from(new Set(categories.map(function(category){return groups[category].length;}))).sort(function(a,b){return a-b;});
    var generalOrders={};groupCounts.forEach(function(count){var source=categories.find(function(category){return groups[category].length===count&&!invalid.has(category);});generalOrders[count]=source?orders[source].slice():Array.from({length:count},function(_,i){return i+1;});});
    var root=document.createElement('div');root.className='sp-cross-overlay';document.body.appendChild(root);
    state={root,context,categories,category:categories[0],groupCounts,groupCount:groupCounts[0],generalOrders,orders,invalid,selected:null,scope:context.cfg.eliminatoria.officialGroupBracketScope==='general'?'general':'category',mode:context.cfg.eliminatoria.openingMatchOrderMode==='free'?'free':'structured',matchOrder:Array.isArray(context.cfg.eliminatoria.openingMatchOrder)?context.cfg.eliminatoria.openingMatchOrder.slice():[0,1,2]};
    root.onclick=function(event){if(event.target===root)close();};root.onkeydown=function(event){if(event.key==='Escape')close();};
    render();root.querySelector('[data-close]').focus();
  };
})();
