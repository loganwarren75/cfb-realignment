// Run with node test.cjs. The app itself needs only a browser.
const {readFileSync, readdirSync} = require('node:fs');
const {join} = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const context = vm.createContext({atob,btoa,TextEncoder,TextDecoder});
for (const file of ['data.js','model.js','calendar.js','season.js']) {
  vm.runInContext(readFileSync(join(__dirname,file),'utf8'),context);
}
const {ids,TEAMS,preset,validate,encode,decode,metrics,evaluate,relocate,poolOf,where,opponentChanges,rivalries} =
  vm.runInContext('({ids,TEAMS,preset,validate,encode,decode,metrics,evaluate,relocate,poolOf,where,opponentChanges,rivalries})',context);

assert.equal(ids.length,138);
const logo = id=>readFileSync(join(__dirname,'logos',id+'.webp'));
assert.equal(readdirSync(join(__dirname,'logos')).length,138);
assert.equal(new Set(ids.map(id=>logo(id).toString('base64'))).size,138);
for(const id of ids) {
  assert.equal(logo(id).toString('ascii',8,12),'WEBP');
  const {x,y,lat,lon}=TEAMS[id];
  assert(x>0 && x<1000 && y>0 && y<630 && lat>18 && lat<50 && lon>-160 && lon<-65);
}
assert(rivalries.every(([a,b])=>a!==b && TEAMS[a] && TEAMS[b]));
assert.equal(new Set(rivalries.map(pair=>[...pair].sort().join(','))).size,rivalries.length);
const power=preset('power'), actual=preset('fbs');
for (const alignment of [power,actual,preset('empty')]) {
  assert.deepEqual(decode(encode(alignment)),alignment);
}
assert.equal(poolOf(actual).length,0);
assert.equal(poolOf(power).length,58);
assert.equal(power.groups.length,8);
assert(power.groups.every(g=>g.teams.length===10));
assert.equal(evaluate(power,9).pairs,360);
assert.equal(evaluate(power,9).round,8);
assert.equal(evaluate(power,8).round,0);
assert.equal(evaluate(actual,9).pairs,907);
assert.equal(metrics([]).avg,null);
assert.equal(metrics([333]).avg,null);
assert.equal(Math.round(metrics([333,2]).avg),127);
const changes=opponentChanges(power,actual,333);
assert.equal(changes.kept.length,9);
assert.equal(changes.added.length,0);
assert.equal(changes.lost.length,6);
for (const bad of [[],[power.groups[0]], [...power.groups,power.groups[0]],
  [{name:'X',color:0,teams:[99999]},...power.groups],
  [{name:'X',color:0,teams:[333]},...power.groups]]) {
  assert.throws(()=>validate({...power,groups:bad}));
}
const draft=preset('empty');
draft.name='West & East 🏈';
for (const id of ids) {
  relocate(draft,id,0);
  assert.equal(where(draft,id),0);
}
assert.equal(evaluate(draft,9).pairs,9453);
for (const id of ids) {
  relocate(draft,id,-2);
  assert.equal(where(draft,id),-2);
  relocate(draft,id,-1);
}
assert.equal(poolOf(draft).length,138);
assert.deepEqual(decode(encode(draft)),draft);
console.log('Passed roster, WebP, placement, validation, comparison, distance and link tests.');

const Season=vm.runInContext('Season',context);
const copy=structuredClone;
const Calendar=vm.runInContext('Calendar',context);
function checkCalendar(cal,p8=false) {
  const crossWeeks=new Set();
  const fbsWeeks=new Set();
  for (const id of ids) {
    const s=Calendar.line(cal,id);
    assert.equal(s.games.length,12);
    assert.equal(new Set([id,...s.games.map(g=>g[0])]).size,13);
    for(const [w,[b,v]] of s.games.entries()) {
      assert(TEAMS[b] && Season.venues[v]);
      const [other,site]=cal.rows[b][w];
      assert.equal(other,id);
      assert.equal(site,v===2?2:1-v);
    }
    if(!p8 || where(power,id)===-1) continue;
    assert.equal(s.conferenceCount,9);
    assert.equal(Calendar.line(cal,s.required).required,id);
    assert.notEqual(where(power,id),where(power,s.required));
    assert.equal(s.games.filter(([b])=>where(power,b)===-1).length,2);
    crossWeeks.add(s.games.findIndex(([b])=>b===s.required));
    s.games.forEach(([b],w)=>{if(where(power,b)===-1) fbsWeeks.add(w)});
  }
  if (p8) {assert(crossWeeks.size>=3);assert(fbsWeeks.size>=3)}
}
for(let seed=1;seed<=32;seed++){
  const p={seed,target:9,edits:[]};
  const cal=Calendar.build(power,p);
  checkCalendar(cal,true);
  assert.equal(cal.rows[333][11][0],2);
  assert.equal(cal.rows[57][11][0],52);
  assert.equal(cal.rows[194][11][0],130);
  checkCalendar(Calendar.build(actual,p));
  const randomized=Season.normalize(power,{order:Season.randomOrder()});
  const {field,cap}=Season.selection(power,randomized);
  assert.equal(cap,4);
  assert.equal(field.length,24);
  assert.equal(new Set(field.map(t=>t.id)).size,24);
  for(const g of power.groups) {
    const n=field.filter(t=>g.teams.includes(t.id)).length;
    assert(n>=1 && n<=cap);
  }
}
const shared=Calendar.build(power,Season.normalize(power));
for(const id of [249,2751]) assert(shared.rows[57].some(([x,v])=>x===id && v===0));
assert(shared.rows[57].some(([x,v])=>x===61 && v===2));
const swap=ids.find(x=>x!==shared.rows[333][0][0] && Calendar.canTrade(shared,333,0,x));
assert(swap && Calendar.edit(shared,[2,333,0,swap]));
assert(Calendar.edit(shared,[1,333,0,1]));
assert(Calendar.edit(shared,[0,333,1,2]));
checkCalendar(shared,true);
const standard=Season.normalize(power);
assert.equal(standard.size,24);
assert.equal(standard.byes,8);
assert.equal(Season.selection(power,standard).guaranteed.size,8);
assert.equal(Season.selection(power,{...standard,auto:'three'}).guaranteed.size,24);
assert.equal(Season.selection(power,{...standard,auto:'best',limit:5}).guaranteed.size,5);
assert(Season.selection(power,{...standard,size:4}).error);
const cut=Season.normalize(power,{size:8,auto:'none',special:87,cutoff:12});
cut.order.splice(cut.order.indexOf(87),1);
cut.order.splice(11,0,87);
assert(Season.selection(power,cut).field.some(t=>t.id===87));
cut.cutoff=11;
assert(!Season.selection(power,cut).field.some(t=>t.id===87));
cut.cutoff=12;
cut.independentOnly=true;
assert(!Season.selection(power,cut).qualifies);
assert(Season.selection(actual,Season.normalize(actual,cut)).qualifies);

let checked=0;
for(let size=2;size<=32;size++) {
  for(let byes=size%2;byes<=size-2;byes+=2) {
    for (const re of [true,false]) {
      const plan=Season.normalize(power,{size,byes,auto:'none',reseed:Array(6).fill(re)});
      const {field}=Season.selection(power,plan);
      const result=Season.bracket(plan,field,{},true);
      assert.equal(result.champion.seed,1);
      assert.equal(result.rounds[0].matches.filter(m=>m.bye).length,byes);
      assert.equal(Object.keys(result.picks).length,size-1);
      let alive=new Set(field.map(t=>t.id));
      for (const r of result.rounds) {
        const playing=r.matches.flatMap(m=>m.bye?[m.a.id]:[m.a.id,m.b.id]);
        assert.equal(playing.length,alive.size);
        assert.deepEqual(new Set(playing),alive);
        assert(r.matches.every(m=>!m.bye || m.a.seed<=r.free));
        alive=new Set(r.matches.map(m=>m.winner.id));
      }
      assert.equal(alive.size,1);
      checked++;
    }
  }
}
// An upset by #8 should give #2 a different semifinal opponent after reseeding.
const eight=Season.normalize(power,{size:8,auto:'none'});
const {field}=Season.selection(power,eight);
const fixed=Season.bracket(eight,field,{},true);
const upset=copy(fixed.picks);
upset['0-0'][2]=field[7].id;
const replay=Season.bracket(eight,field,upset);
assert(!replay.champion);
assert.equal(replay.rounds[1].matches[0].a.seed,8);
assert.equal(replay.rounds[1].matches[0].b.seed,4);
eight.reseed[2]=true;
const changed=Season.bracket(eight,field,upset,true);
assert.equal(changed.rounds[1].matches[0].a.seed,2);
assert.equal(changed.rounds[1].matches[0].b.seed,8);
eight.picks=changed.picks;
eight.edits=[[2,333,0,swap],[1,333,0,1],[0,333,1,2]];
eight.roster=Calendar.signature(power);
const saved=validate({...power,schedule:eight});
assert.deepEqual(copy(decode(encode(saved))),copy(saved));
assert.deepEqual(Calendar.build(power,saved.schedule),shared);
assert.equal(Object.keys(saved.schedule.picks).length,7);
const moved=copy(saved);
relocate(moved,52,0);
assert.equal(validate(moved).schedule.edits.length,0);
console.log('Passed 64 league calendars, reciprocal edits, conference caps, '+checked+' bracket configurations, bid thresholds, reseeding, pick invalidation and schedule persistence.');
