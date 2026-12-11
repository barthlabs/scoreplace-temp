(function () {
  'use strict';
  var state=null;
  var norm=function(value){return String(value||'').trim().normalize('NFKC').toLocaleLowerCase('pt-BR');};
  function groupRows(t,category){
    return ((t.officialGroupsByCategory||t.camisOfficialGroups||{})[category]||[]).map(function(group){
      return Array.isArray(group)?group.slice():Array.isArray(group?.players)?group.players.slice():[];
    });
  }
  function legacyMap(t){
    return Object.values(t.officialGroupsByCategory||t.camisOfficialGroups||{}).some(function(groups){
      return Array.isArray(groups)&&groups.some(Array.isArray);
    });
  }
  var safe=function(value){return String(value==null?'':value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
  function drawn(t) { return !!(t && (t.drawCompleted || t._canonicalDraw || Number(t._nJogos||0)>0 ||
    Number(t._nPartes?.matches||0)>0 || t.matches?.length || t.rounds?.length || t.groups?.length)); }
  function roster(t,category) {
    var standings=typeof window._computeStandings==='function' ? window._computeStandings(t,category) : [];
    var names=(standings||[]).map(function(row){return String(row.name||'').trim();}).filter(Boolean);
    if (!names.length) names=(Array.isArray(t.participants)?t.participants:[]).filter(function(person){
      return (person.categories||[person.category||person.categoryId]).some(function(label){
        var display=typeof window._displayTournamentCategory==='function' ? window._displayTournamentCategory(t,label) : label;
        return norm(display)===norm(category);
      });
    }).map(function(person){return String(person.displayName||person.name||'').trim();}).filter(Boolean);
    return Array.from(new Map(names.map(function(name){return [norm(name),name];})).values());
  }
  function board(category) {
    var t=state.t, names=roster(t,category), official=groupRows(t,category);
    var slots=Array.from({length:Math.max(official.length,Math.floor(names.length/4))},function(_,i){
      return Array.from({length:4},function(_,j){return official[i]?.[j]||'';});
    });
    return {category,names,slots,groupNames:Array.from({length:slots.length},function(_,i){return t.officialGroupNamesByCategory?.[category]?.[i] || 'Grupo '+(i+1);}),selected:null};
  }
  function selectedBoard(){return state.boards[state.category] || (state.boards[state.category]=board(state.category));}
  function assigned(b){return new Set(b.slots.flat().filter(Boolean).map(norm));}
  function move(b,from,to) {
    if (!from || !to || from.kind===to.kind && from.group===to.group && from.slot===to.slot) return;
    var pool=b.names.filter(function(name){return !assigned(b).has(norm(name));});
    var value=from.kind==='pool' ? pool[from.slot] : b.slots[from.group]?.[from.slot];
    if (!value) return;
    if (to.kind==='pool') {
      if(from.kind==='slot') b.slots[from.group][from.slot]='';
    } else if(b.slots[to.group]) {
      var prior=b.slots[to.group][to.slot];
      b.slots[to.group][to.slot]=value;
      if(from.kind==='slot') b.slots[from.group][from.slot]=prior||'';
    }
    b.selected=null; render();
  }
  function position(el){
    if(!el) return null;
    return {kind:el.dataset.kind,group:Number(el.dataset.group||0),slot:Number(el.dataset.slot||0)};
  }
  function status(b) {
    var names=new Set(b.names.map(norm)), used=b.slots.flat().filter(Boolean).map(norm), missing=used.filter(function(name){return !names.has(name);});
    var free=b.names.filter(function(name){return used.indexOf(norm(name))<0;});
    var labels=b.groupNames.map(function(name){return String(name||'').trim();});
    if(labels.length!==b.slots.length || labels.some(function(name){return !name || name.length>48;}) ||
       new Set(labels.map(norm)).size!==labels.length) return 'Revise os nomes dos grupos (até 48 caracteres, sem repetição).';
    if(!b.names.length) return 'Ainda não há inscritos carregados nesta categoria.';
    if(missing.length) return missing.length+' nome(s) dos grupos não constam nas inscrições. Confira os placeholders e as inscrições.';
    if(free.length) return free.length+' inscrito(s) sem grupo.';
    if(b.slots.some(function(row){return row.some(function(name){return !name;});})) return 'Complete os quatro lugares de cada grupo.';
    if(used.length!==b.names.length) return 'A quantidade de inscritos não corresponde à quantidade de grupos.';
    return '';
  }
  function render() {
    if (!state) return;
    var b=selectedBoard(), used=assigned(b), free=b.names.filter(function(name){return !used.has(norm(name));});
    var issue=status(b), needsMigration=legacyMap(state.t), locked=drawn(state.t)||needsMigration, root=state.root;
    root.innerHTML='<div class="sp-og-dialog" role="dialog" aria-modal="true" aria-label="Montar grupos formados">'+
      '<header><div><h2>Grupos formados</h2><p>Arraste os inscritos entre os grupos ou selecione um nome e depois um lugar.</p></div><button type="button" class="btn btn-secondary" data-close="1" aria-label="Fechar">×</button></header>'+
      '<nav aria-label="Categorias">'+state.categories.map(function(cat){return '<button type="button" class="btn btn-sm '+(cat===b.category?'btn-primary':'btn-secondary')+'" data-category="'+safe(cat)+'">'+safe(cat)+'</button>';}).join('')+'</nav>'+
      '<div class="sp-og-main"><section class="sp-og-pool" data-kind="pool"><h3>Sem grupo · '+free.length+'</h3><div class="sp-og-pool-list">'+free.map(function(name,i){return '<button type="button" draggable="'+!locked+'" class="sp-og-person" data-kind="pool" data-slot="'+i+'">'+safe(name)+'</button>';}).join('')+'</div></section>'+
      '<div class="sp-og-groups">'+b.slots.map(function(group,i){return '<section class="sp-og-group"><h3><input type="text" data-group-name="'+i+'" maxlength="48" aria-label="Nome do grupo '+(i+1)+'" value="'+safe(b.groupNames[i])+'"'+(locked?' disabled':'')+'></h3>'+group.map(function(name,j){
        var missing=name && !b.names.some(function(item){return norm(item)===norm(name);});
        return '<button type="button" draggable="'+Boolean(name&&!locked)+'" class="sp-og-person'+(missing?' is-missing':'')+'" data-kind="slot" data-group="'+i+'" data-slot="'+j+'">'+(name?safe(name):'<span>Lugar '+(j+1)+'</span>')+'</button>';
      }).join('')+'</section>';}).join('')+'</div></div>'+
      '<footer><span role="status">'+(needsMigration?'Grupos históricos: atualize o formato antes de editar.':locked?'Jogos gerados: grupos bloqueados.':issue||'Todos os inscritos estão em grupos completos.')+'</span>'+
      '<button type="button" class="btn btn-primary" data-save="1"'+(locked||issue?' disabled':'')+'>Salvar grupos desta categoria</button></footer></div>';
    root.querySelector('[data-close]').onclick=close;
    root.querySelectorAll('[data-category]').forEach(function(el){el.onclick=function(){state.category=el.dataset.category;render();};});
    root.querySelectorAll('[data-group-name]').forEach(function(el){el.oninput=function(){b.groupNames[Number(el.dataset.groupName)]=el.value;var issue=status(b);root.querySelector('[data-save]').disabled=!!issue;root.querySelector('footer [role=status]').textContent=issue||'Todos os inscritos estão em grupos completos.';};});
    root.querySelectorAll('.sp-og-person').forEach(function(el){
      el.onclick=function(){var pos=position(el);if(locked)return;if(b.selected) move(b,b.selected,pos);else if(el.textContent.trim() && !el.querySelector('span')){b.selected=pos;el.classList.add('is-selected');}};
      el.ondragstart=function(event){if(locked || el.querySelector('span')){event.preventDefault();return;} b.selected=position(el);event.dataTransfer.setData('text/plain','official-group-card');};
      el.ondragover=function(event){event.preventDefault();};
      el.ondrop=function(event){event.preventDefault();move(b,b.selected,position(el));};
    });
    var pool=root.querySelector('.sp-og-pool');pool.ondragover=function(event){event.preventDefault();};
    pool.ondrop=function(event){event.preventDefault();move(b,b.selected,{kind:'pool',group:0,slot:0});};
    pool.querySelector('h3').onclick=function(){if(b.selected)move(b,b.selected,{kind:'pool',group:0,slot:0});};
    root.querySelector('[data-save]').onclick=save;
  }
  async function save() {
    var b=selectedBoard(), issue=status(b);if(issue||drawn(state.t)||legacyMap(state.t))return;
    var button=state.root.querySelector('[data-save]');button.disabled=true;button.textContent='Salvando…';
    try {
      var previous=groupRows(state.t,b.category);
      var previousNames=(state.t.officialGroupNamesByCategory||{})[b.category]||[];
      var result=await window._callCF('saveOfficialTournamentGroupCategory',{
        tournamentId:String(state.t.id),category:b.category,expectedGroups:previous,expectedNames:previousNames,
        groups:b.slots.map(function(group){return group.slice();}),names:b.groupNames.map(function(name){return name.trim();})
      },'Salvando grupos…');
      var fresh=(result?.data||result)?.tournament;
      if(!fresh)throw Error('O servidor não devolveu os grupos salvos.');
      state.t=fresh;
      var position=window.AppStore.tournaments.findIndex(function(item){return String(item.id)===String(fresh.id);});
      if(position>=0)window.AppStore.tournaments[position]=fresh;
      state.boards={};
      if(typeof window._f2OfficialGroupsUpdated==='function')window._f2OfficialGroupsUpdated(fresh);
      if(typeof window.showNotification==='function')window.showNotification('Grupos salvos',b.category,'success');
      render();
    } catch(error) {
      button.disabled=false;button.textContent='Salvar grupos desta categoria';
      if(typeof window.showNotification==='function')window.showNotification('Não foi possível salvar',error.message||String(error),'error');
    }
  }
  function close(){if(state){state.root.remove();state=null;}}
  window._openOfficialGroupsEditor=function(){
    var id=document.getElementById('edit-tournament-id')?.value;
    var t=id && (window._editingTournament?.id===id ? window._editingTournament :
      window.AppStore?.tournaments?.find(function(item){return String(item.id)===String(id);}));
    if(!t)return;
    close();
    var categories=typeof window._getTournamentCategories==='function' ? window._getTournamentCategories(t) : t.combinedCategories||[];
    categories=Array.from(new Set(categories.concat(Object.keys(t.officialGroupsByCategory||t.camisOfficialGroups||{}))));
    if(!categories.length)return;
    var root=document.createElement('div');root.className='sp-og-overlay';document.body.appendChild(root);
    state={root,t,categories,category:categories[0],boards:{}};
    root.onclick=function(event){if(event.target===root)close();};
    root.onkeydown=function(event){if(event.key==='Escape')close();};
    render();root.querySelector('[data-close]').focus();
  };
})();
