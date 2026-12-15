'use strict';

// All roster, ranking and winner references use the same ESPN IDs as the board.
const Season = (() => {
  const bowls = ['Rose Bowl','Sugar Bowl','Orange Bowl','Cotton Bowl','Fiesta Bowl','Peach Bowl'];
  const venues = ['Home','Away','Neutral'];
  // Order within each league comes from the first 24-team example in the proposal.
  const example = [57,194,2390,30,251,68,87,2116, 333,84,228,2483,201,158,213,58,
    61,130,52,264,245,252,259,2572];
  const active = board => ids.filter(id=>where(board,id)!==-1);
  const ordered = (preferred,available) => [...new Set([...preferred.filter(id=>available.includes(id)),...available])];
  const list = a => Array.isArray(a) ? a : [];
  const integer = (x,min,max,fallback) => Number.isInteger(x) && x>=min && x<=max ? x : fallback;
  // A new visit gets a fresh ranking. Keeping it in memory makes navigation
  // stable until the visitor requests a different draw or loads a saved one.
  function randomOrder() {
    const entries=ids.map(id=>({id,score:Math.random()+(example.includes(id) ? 0.27 : 0)}));
    return entries.sort((a,b)=>b.score-a.score).map(entry=>entry.id);
  }
  const opening=randomOrder();
  function capFor(board,size) {
    const counts=board.groups.map(g=>g.teams.length).filter(Boolean);
    let cap=Math.max(1,Math.ceil(size/Math.max(1,counts.length))+1);
    while(cap<size && counts.reduce((n,k)=>n+Math.min(k,cap),board.independent.length)<size) cap++;
    return Math.min(size,cap);
  }
  const automaticByes = n => 2**Math.ceil(Math.log2(n))-n;
  function structure(size,byes) {
    const rounds=[];
    for (let n=size;n>1;) {
      const free=rounds.length===0?byes:automaticByes(n);
      rounds.push({n,free,next:(n+free)/2});
      n=(n+free)/2;
    }
    return rounds;
  }
  function normalize(board,value={}) {
    const teams=active(board);
    const order=ordered([...list(value.order),...opening],teams);
    const size=integer(value.size,2,32,Math.min(24,Math.max(2,teams.length)));
    const byes=integer(value.byes,0,size-2,-1);
    const edits=list(value.edits).filter(op=>Array.isArray(op) && op.length===4 &&
      op.every(Number.isInteger) && TEAMS[op[1]] && op[2]>=0 && op[2]<12 && (
        op[0]===0 && op[3]>=0 && op[3]<3 || op[0]===1 && op[3]>=0 && op[3]<12 || op[0]===2 && TEAMS[op[3]]
      ));
    const roster=Calendar.signature(board);
    const plan={
      team:teams.includes(value.team)?value.team:teams.includes(57)?57:teams[0]||0,
      seed:integer(value.seed,1,2147483647,8),target:integer(value.target,0,9,9),
      roster:edits.length && value.roster===roster?roster:null, edits:value.roster===roster?edits:[],
      cap:integer(value.cap,0,32,0), order, size, byes:byes>=0 && (size-byes)%2===0 ? byes : automaticByes(size),
      auto:['none','champions','best','two','three'].includes(value.auto)?value.auto:'champions',
      limit:integer(value.limit,1,32,5),
      champs:board.groups.map(g=>g.teams.find(id=>list(value.champs).includes(id))||0),
      special:teams.includes(value.special)?value.special:0,
      cutoff:integer(value.cutoff,1,138,12), independentOnly:value.independentOnly===true,
      priority:value.priority!==false,
      title:integer(value.title,-1,bowls.length-1,0),
      draw:integer(value.draw,0,bowls.length-1,0),
      // Index venue and reseeding choices from the championship backwards.
      sites:Array.from({length:6},(_,i)=>['campus','neutral'].includes(value.sites?.[i])?value.sites[i]:i<3?'neutral':'campus'),
      reseed:Array.from({length:6},(_,i)=>value.reseed?.[i]===true),
      picks:{}
    };
    const {field}=selection(board,plan);
    if (field.length===size) plan.picks=bracket(plan,field,value.picks).picks;
    return plan;
  }
  function selection(board,p) {
    const rank=id=>p.order.indexOf(id)+1;
    const champs=new Set(), guaranteed=new Map();
    const slots=p.auto==='three'?3:p.auto==='two'?2:1;
    board.groups.forEach((g,i)=>{
      if (!g.teams.length) return;
      const ordered=p.order.filter(id=>g.teams.includes(id));
      const champion=p.champs[i]||ordered[0];
      champs.add(champion);
      if (p.auto==='none'||p.auto==='best') return;
      guaranteed.set(champion,'Champion');
      ordered.filter(id=>id!==champion).slice(0,slots-1).forEach(id=>guaranteed.set(id,'Conference bid'));
    });
    if (p.auto==='best') p.order.filter(id=>champs.has(id)).slice(0,p.limit).forEach(id=>guaranteed.set(id,'Champion'));
    const qualifies=!!p.special && rank(p.special)<=p.cutoff && (!p.independentOnly || board.independent.includes(p.special));
    if (qualifies && !guaranteed.has(p.special)) guaranteed.set(p.special,'Rank rule');
    const priority=p.order.filter(id=>guaranteed.has(id));
    const cap=p.cap||capFor(board,p.size);
    const counts=board.groups.map(()=>0);
    const chosen=new Set();
    for (const id of ordered(priority,p.order)) {
      if(chosen.size===p.size) break;
      const i=where(board,id);
      if (i>=0 && counts[i]>=cap && !guaranteed.has(id)) continue;
      if (i>=0) counts[i]++;
      chosen.add(id);
    }
    const error=p.order.length<p.size ? 'Add teams to the board or choose a smaller field. Only '+p.order.length+' teams are active.'
      :priority.length>p.size ? priority.length+' automatic bids exceed the '+p.size+' spots. Reduce automatic bids or expand the field.'
      :chosen.size<p.size?'The conference limit leaves too few teams. Increase the limit or use Auto.':'';
    const selected=p.order.filter(id=>chosen.has(id));
    if (p.priority) selected.sort((a,b)=>Number(champs.has(b))-Number(champs.has(a)));
    const field=error?[]:selected.map((id,i)=>({id,seed:i+1,rank:rank(id),champion:champs.has(id),bid:guaranteed.get(id)||'At large'}));
    return {field,champs,guaranteed,qualifies,error,cap};
  }
  // Expand the final backwards. Every first-round winner feeds the next column
  // in display order, even for a custom opening round with uneven numbers.
  function layout(rounds) {
    let order=[1];
    for (let i=rounds.length-1;i>=0;i--) {
      const {free,next}=rounds[i];
      rounds[i].slots=order.map(seed=>[seed,seed<=free?0:2*next+1-seed]);
      order=rounds[i].slots.flat().filter(Boolean);
    }
    return rounds;
  }
  function bracket(p,field,choices=p.picks,finish=false) {
    const rounds=layout(structure(p.size,p.byes));
    const picks={};
    let entrants=field, gameNumber=0, feeds=[];
    rounds.forEach((round,i)=>{
      const stage=rounds.length-1-i;
      round.stage=stage;
      round.label=['Championship','Semifinals','Quarterfinals'][stage]||'Round '+(i+1);
      const reseed=i>0 && p.reseed[stage+1];
      if (reseed) entrants=entrants.every(Boolean) ? [...entrants].sort((a,b)=>a.seed-b.seed) : [];
      const resolved=round.slots.map(([a,b])=>[entrants[a-1],entrants[b-1]]);
      round.matches=round.slots.map((slots,j)=>{
        const [a,b]=resolved[j];
        const bye=!slots[1];
        const key=i+'-'+j;
        // A pick survives only while the two participants are unchanged.
        const saved=choices?.[key];
        let winner=bye?a:null;
        if (a && b) {
          if (saved?.[0]===a.id && saved?.[1]===b.id) winner=[a,b].find(x=>x.id===saved[2]);
          if (!winner && finish) winner=a.seed<b.seed?a:b;
          if (winner) picks[key]=[a.id,b.id,winner.id];
        }
        const host=a && b ? (a.seed<b.seed?a:b) : null;
        const site=bye?'Bye':p.sites[stage]==='campus' ? (host?TEAMS[host.id].label+' campus':'Higher seed hosts')
          :stage===0?bowls[p.title===-1?p.draw:p.title]:'Neutral site';
        const number=bye?0:++gameNumber;
        const sources=slots.map(seed=>reseed?'Awaiting reseed':feeds[seed-1]);
        return {key,a,b,bye,winner,site,number,sources};
      });
      const winners=round.matches.map(m=>m.winner);
      entrants=[];
      feeds=[];
      // Map display order back to the next round's expected slot indices.
      if (stage) rounds[i+1].slots.flat().filter(Boolean).forEach((seed,k)=>{
        entrants[seed-1]=winners[k];
        const m=round.matches[k];
        feeds[seed-1]=m.bye?m.sources[0]:'Winner of game '+m.number;
      });
      else entrants=winners;
    });
    return {rounds,picks,champion:entrants[0]};
  }
  return {bowls,venues,active,randomOrder,capFor,normalize,selection,bracket,automaticByes};
})();
