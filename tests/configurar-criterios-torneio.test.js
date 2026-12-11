'use strict';
const assert=require('node:assert/strict');
const {validarCriterios,withoutCriteria,withoutCriteriaAndSignature,same,WANTED}=require('../scripts/configurar-criterios-torneio');
const base=()=>({
  fmt2:{disputa:'dupla',parceria:'fixa',eliminatoria:{openReiRainha:true},teamCompetition:{enabled:false},tieResolution:'draw_order'},
  teamCompetition:{enabled:false},rankingPrimary:'games_diff',tiebreakers:['vitorias'],
  scheduleWindow:{days:[{day:'2026-12-11',startTime:'09:00',endTime:'18:00'}],interleavedPlan:{schema:2,blocks:[{id:'a'}],inputSignature:'x'}},
  participants:[]
});
let calls=0;
const validWindow={ScoreplacePhaseGridPlan:{assertPlan(t,plan,days){
  calls++;
  assert.equal(plan.inputSignature,'x');
  assert.equal(days.length,1);
  return true;
}}};
const original=base();
const result=validarCriterios(original,WANTED,validWindow);
assert.equal(calls,2);
assert.equal(result.interleavedPlan,true);
assert.equal(result.proposed.fmt2.tieResolution,'referee_draw');
assert.equal(same(withoutCriteria(original),withoutCriteria(result.proposed)),true);
assert.throws(()=>validarCriterios({...base(),teamCompetition:{enabled:true}},WANTED,validWindow),/incompatível/);
assert.throws(()=>validarCriterios({...base(),fmt2:{...base().fmt2,teamCompetition:{enabled:true}}},WANTED,validWindow),/incompatível/);
assert.throws(()=>validarCriterios({...base(),fmt2:{disputa:'dupla',parceria:'fixa',eliminatoria:{openReiRainha:false}}},WANTED,validWindow),/incompatível/);
assert.throws(()=>validarCriterios({...base(),fmt2:{disputa:'individual'}},WANTED,validWindow),/não confirmado|não confirmada/);
assert.throws(()=>validarCriterios(base(),{...WANTED,extra:true},validWindow),/inesperada/);
assert.throws(()=>validarCriterios(base(),{...WANTED,tieResolution:'draw_order'},validWindow),/inesperada/);
const engineWindow=require('../functions-autodraw/draw-core')._window;
const engine=engineWindow.ScoreplacePhaseGridPlan;
const cfg=engineWindow.FORMAT2.defaultConfig('Beach Tennis');
Object.assign(cfg,{disputa:'dupla',parceria:'fixa',classifAtiva:false});
Object.assign(cfg.eliminatoria,{ativa:true,openReiRainha:true,reiRainhaCut:2,linhas:1});
const days=[{day:'2026-12-19',startTime:'08:00',endTime:'22:00'}];
const fixture={fmt2:cfg,sport:'Beach Tennis',combinedCategories:['Fem A'],
  maxParticipantsByCategory:{'Fem A':8},courtCount:4,gameDuration:20,callTime:0,warmupTime:0,
  scheduleWindow:{days}};
const suggested=engine.suggestProjected(fixture,days,engineWindow);
assert.ok(suggested.plan&&!suggested.error);
engine.assertPlan(fixture,suggested.plan,days,engineWindow);
const validFixture={...fixture,scheduleWindow:{days,interleavedPlan:suggested.plan}};
assert.equal(validarCriterios(validFixture,WANTED,engineWindow).repaired,false);
fixture.scheduleWindow.interleavedPlan={...suggested.plan,inputSignature:'antiga'};
const repaired=validarCriterios(fixture,WANTED,engineWindow);
assert.equal(repaired.repaired,true);
assert.equal(repaired.oldSignature,'antiga');
assert.equal(repaired.newSignature,suggested.plan.inputSignature);
assert.equal(same(withoutCriteriaAndSignature(fixture),withoutCriteriaAndSignature(repaired.proposed)),true);
const altered=structuredClone(fixture);
altered.scheduleWindow.interleavedPlan.blocks[0].games+=1;
assert.throws(()=>validarCriterios(altered,WANTED,engineWindow),/não aceita reparo|mudou além/);
const wrongCapacity=structuredClone(fixture);
wrongCapacity.scheduleWindow.interleavedPlan.capacities=[];
assert.throws(()=>validarCriterios(wrongCapacity,WANTED,engineWindow),/mudou além/);
const differentSignature={...engineWindow,ScoreplacePhaseGridPlan:{...engine,
  suggestProjected(t,d,w,p){const out=engine.suggestProjected(t,d,w,p);
    return t.fmt2.tieResolution==='referee_draw' ? {...out,plan:{...out.plan,inputSignature:'diferente'}} : out;}}};
assert.throws(()=>validarCriterios(fixture,WANTED,differentSignature),/mudou além/);
const failedSuggestion={...engineWindow,ScoreplacePhaseGridPlan:{...engine,suggestProjected(){return {error:'sem proposta'};}}};
assert.throws(()=>validarCriterios(fixture,WANTED,failedSuggestion),/Não foi possível recalcular/);
const changed=structuredClone(fixture);
changed.scheduleWindow.interleavedPlan.blocks[0].startTime='21:59';
assert.equal(same(withoutCriteriaAndSignature(fixture),withoutCriteriaAndSignature(changed)),false);
console.log('✓ critérios Paineiras: proposta exclusiva, elegibilidade e agenda validada antes da gravação');
