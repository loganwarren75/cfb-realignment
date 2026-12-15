'use strict';

// A calendar consists of twelve matchings. Pool teams also occupy a slot when
// they play, so looking at a different school cannot double-book an opponent.
const Calendar = (() => {
  const finals = [
    [333,2],[194,130],[57,52],[61,59],[228,2579],[96,97],[145,344],
    [251,245],[30,26],[264,265],[2483,204],[12,9],[25,24],[275,135],
    [84,2509],[356,77],[158,2294],[259,258],[221,277],[58,2116],
    [2633,238],[2305,2306],[252,254],[201,197],[153,152],[239,2628],
    [8,99],[183,103],[2026,290],[6,2653],[349,2426],[2440,2439],
    [36,2751],[166,167],[309,2433],[98,2393],[2711,2117]
  ];
  const all=[...ids].sort((a,b)=>a-b);
  const signature=board=>JSON.stringify([board.groups.map(g=>g.teams),board.independent]);
  const opposite=site=>site===2?2:1-site;
  const cached=new Map();

  function generate(board,seed,target) {
    let state=seed;
    function random() {
      state=(Math.imul(1664525,state)+1013904223)>>>0;
      return state/4294967296;
    }
    function shuffled(values) {
      const a=[...values];
      for(let i=a.length-1;i>0;i--){
        const j=Math.floor(random()*(i+1));
        [a[i],a[j]]=[a[j],a[i]];
      }
      return a;
    }
    const group=Object.fromEntries(all.map(id=>[id,where(board,id)]));
    const active=all.filter(id=>group[id]!==-1);
    const activeSet=new Set(active);
    const same=(a,b)=>group[a]>=0 && group[a]===group[b];
    const weeks=Array.from({length:12},()=>new Map());
    const seen=Object.fromEntries(all.map(id=>[id,new Set()]));
    const required={};
    function book(w,a,b) {
      if (!a || !b || a===b || seen[a].has(b) || weeks[w].has(a) || weeks[w].has(b)) throw Error('Invalid game');
      weeks[w].set(a,b).set(b,a);
      seen[a].add(b);seen[b].add(a);
    }
    function unbook(w,a,b) {
      weeks[w].delete(a);weeks[w].delete(b);
      seen[a].delete(b);seen[b].delete(a);
    }
    function crossover(w,a,b) {
      book(w,a,b);
      required[a]=b;required[b]=a;
    }
    // Set rivalry week first. Match the remaining conference members locally,
    // then pair any odd teams across leagues.
    const free=new Set(shuffled(active));
    function finale(a,b) {
      if (!free.has(a)||!free.has(b)) return;
      if (same(a,b)) book(11,a,b); else crossover(11,a,b);
      free.delete(a);free.delete(b);
    }
    for(const [a,b] of finals) if(target || !same(a,b)) finale(a,b);
    if (target) for(const g of board.groups) {
      const members=shuffled(g.teams.filter(id=>free.has(id)));
      while(members.length>1) {
        const a=members.pop();
        members.sort((x,y)=>distance(a,y)-distance(a,x));
        finale(a,members.pop());
      }
    }
    while(free.size>1) {
      const [a,...rest]=free;
      finale(a,rest.find(b=>!same(a,b))||rest[0]);
    }
    if (free.size) book(11,[...free][0],all.find(id=>group[id]===-1));

    // The first circle round consists of conference finales, plus pairings
    // for members who play an out-of-conference rival in the final week.
    const flexDates=shuffled([2,3,4,5,6,7,8,9]);
    const flex={};
    board.groups.forEach((g,k)=>{
      const pairs=[], remaining=[];
      const date=flexDates[Math.floor(k/4)%flexDates.length];
      const members=shuffled(g.teams);
      for(const a of members) {
        flex[a]=date;
        const b=weeks[11].get(a);
        if (!same(a,b)) remaining.push(a);
        else if (a<b) pairs.push([a,b]);
      }
      if (remaining.length%2) remaining.push(0);
      while (remaining.length) {
        const a=remaining.pop(),b=remaining.pop();
        pairs.push([a,b]);
        if (target && a && b) book(random()<.5?date:1,a,b);
      }
      const ring=pairs.map(p=>p[0]).concat(pairs.map(p=>p[1]).reverse());
      const dates=shuffled(Array.from({length:9},(_,i)=>i+2).filter(w=>w!==date));
      const rounds=Math.min(ring.length-2,target-1,dates.length);
      for(let i=0;i<rounds;i++) {
        ring.splice(1,0,ring.pop());
        for(let j=0;j<ring.length/2;j++) {
          const a=ring[j],b=ring[ring.length-1-j];
          if (a && b) book(dates[i],a,b);
        }
      }
      // Keep the neutral Florida–Georgia game in the second half.
      if (members.includes(57) && members.includes(61)) {
        const w=weeks.findIndex(g=>g.get(57)===61);
        const late=[7,8,9,10].find(d=>dates.slice(0,rounds).includes(d));
        if (w>=0 && w<6 && late!=null && dates.includes(w)) {
          const pairs=[];
          for(const d of [w,late]) for(const a of members) {
            const b=weeks[d].get(a);
            if(a<b) {pairs.push([d===w?late:w,a,b]);unbook(d,a,b)}
          }
          for(const game of pairs) book(...game);
        }
      }
    });

    // Pair the largest remaining league first so the last teams are not
    // stranded in the same league. Crossovers share a date on both calendars.
    const left=new Set(shuffled(active.filter(id=>!required[id])));
    const crosses=[];
    const bucket=id=>group[id]>=0?group[id]:'ind'+id;
    const rivals=(a,b)=>rivalries.some(pair=>pair.includes(a)&&pair.includes(b));
    while(left.size>1) {
      const counts={};
      for(const id of left) counts[bucket(id)]=(counts[bucket(id)]||0)+1;
      const a=[...left].sort((x,y)=>counts[bucket(y)]-counts[bucket(x)])[0];
      left.delete(a);
      const options=[...left].filter(b=>!same(a,b));
      if(!options.length) break;
      const scored=options.map(b=>[b,(rivals(a,b)?-10000:0)+distance(a,b)+random()*600]);
      const b=scored.sort((x,y)=>x[1]-y[1])[0][0];
      left.delete(b);
      crosses.push([a,b]);
    }
    const reserve=Math.max(0,active.length-all.length/2);
    const moved=[0,0];
    shuffled(crosses).forEach(([a,b],i)=>{
      const date=flex[a];
      const extra=date!=null && date===flex[b] && !weeks[date].has(a) && !weeks[date].has(b);
      const initial=i%2;
      const canShift=Math.floor((crosses.length+1-initial)/2)-moved[initial]>reserve;
      const shift=extra && random()<.55 && canShift;
      if (shift) moved[initial]++;
      const conflict=weeks[initial].has(a)||weeks[initial].has(b);
      crossover(shift?date:conflict?1-initial:initial,a,b);
    });

    // Fill the remaining open slots. Match active teams with unused pool
    // opponents first. A two-game switch resolves a blocked final pair.
    const pool=all.filter(id=>!activeSet.has(id));
    const floridaDates=weeks.map((week,i)=>week.has(57)?-1:i).filter(i=>i>=0);
    for (const w of shuffled([...weeks.keys()])) {
      const week=weeks[w];
      const open=new Set(shuffled(all.filter(id=>!week.has(id))));
      const added=[];
      const preferred=[249,2751][floridaDates.indexOf(w)];
      if (seed===8 && open.has(57) && open.has(preferred) && group[preferred]===-1 && !seen[57].has(preferred)) {
        book(w,57,preferred);open.delete(57);open.delete(preferred);
      }
      while(open.size) {
        const a=[...open].find(id=>activeSet.has(id))||open.values().next().value;
        open.delete(a);
        const possible=[...open].filter(b=>!seen[a].has(b));
        const b=(pool.length && activeSet.has(a) && possible.find(id=>group[id]===-1)) ||
          possible.find(id=>!same(a,id)) || possible[0];
        if(b) {
          open.delete(b);book(w,a,b);added.push([a,b]);continue;
        }
        const c=open.values().next().value;
        open.delete(c);
        const candidates=added.concat([...week].filter(([x,y])=>x<y));
        const swap=candidates.find(([x,y])=>week.get(x)===y && !seen[a].has(x) && !seen[c].has(y));
        if (!swap) throw Error('No matching available');
        const [x,y]=swap;
        unbook(w,x,y);book(w,a,x);book(w,c,y);
      }
    }

    // Orient an Euler tour of the even-degree graph for six home and six
    // away dates before applying neutral-site exceptions.
    const rows=Object.fromEntries(all.map(id=>[id,[]]));
    const edges=Object.fromEntries(all.map(id=>[id,shuffled([...weeks.keys()])]));
    for(const start of all) {
      let a=start;
      while(edges[a].length) {
        const w=edges[a].pop(), b=weeks[w].get(a);
        edges[b].splice(edges[b].indexOf(w),1);
        rows[a][w]=[b,0];rows[b][w]=[a,1];a=b;
      }
    }
    const neutral=rows[57].findIndex(g=>g[0]===61);
    if(neutral>=0) rows[57][neutral][1]=rows[61][neutral][1]=2;
    // Reverse a directed cycle to give Florida its two example home games.
    if(seed===8 && activeSet.has(57)) {
      for(const b of [249,2751]) {
        const w=rows[57].findIndex(g=>g[0]===b && g[1]===1);
        if(w<0 || activeSet.has(b)) continue;
        const queue=[57],prev=new Map([[57,null]]);
        for(const a of queue) {
          if(prev.has(b)) break;
          rows[a].forEach(([x,site],i)=>{
            if(site!==0 || prev.has(x) || (a===57 && [249,2751].includes(x))) return;
            prev.set(x,[a,i]);queue.push(x);
          });
        }
        if(prev.has(b)) {
          for(let x=b;x!==57;) {
            const [a,i]=prev.get(x);
            rows[a][i][1]=1;rows[x][i][1]=0;x=a;
          }
          rows[57][w][1]=0;rows[b][w][1]=1;
        }
      }
    }
    return {rows,required,group};
  }

  function base(board,seed,target) {
    const key=signature(board)+'/'+seed+'/'+target;
    if(!cached.has(key)) {
      if(cached.size>=4) cached.delete(cached.keys().next().value);
      cached.set(key,generate(board,seed,target));
    }
    return cached.get(key);
  }
  function build(board,plan) {
    const cal=copy(base(board,plan.seed,plan.target));
    for(const operation of plan.edits) edit(cal,operation);
    return cal;
  }
  function kind(cal,a,b) {
    if(cal.group[a]>=0 && cal.group[a]===cal.group[b]) return 0;
    if(cal.required[a]===b) return 1;
    return 2;
  }
  function line(cal,id) {
    const games=cal.rows[id];
    const required=games.find(([b])=>kind(cal,id,b)===1)?.[0]||0;
    return {id,games,required,conferenceCount:games.filter(([b])=>kind(cal,id,b)===0).length};
  }
  function canTrade(cal,a,w,b) {
    const {rows,group,required}=cal;
    if (a===b || !rows[b]) return false;
    const x=rows[a][w][0], y=rows[b][w][0];
    if(x===b) return true;
    if(rows[a].some(g=>g[0]===b)||rows[x].some(g=>g[0]===y)) return false;
    if(required[a]===x && required[b]===y)
      return group[a]!==group[b] && group[x]!==group[y];
    return group[x]===-1 && group[b]===-1 && group[y]===-1;
  }
  function edit(cal,op) {
    const [type,a,w,v]=op;
    const {rows,required}=cal;
    if (!rows[a] || !rows[a][w]) return false;
    const [x,site]=rows[a][w];
    if(type===0 && v>=0 && v<=2) {
      rows[a][w][1]=v;rows[x][w][1]=opposite(v);
    } else if(type===1 && v>=0 && v<12) {
      // Two perfect matchings form cycles. Swap the entire connected cycle.
      const cycle=new Set([a]);
      for(const id of cycle) {cycle.add(rows[id][w][0]);cycle.add(rows[id][v][0])}
      for(const id of cycle) [rows[id][w],rows[id][v]]=[rows[id][v],rows[id][w]];
    } else if(type===2 && canTrade(cal,a,w,v) && v!==x) {
      const [y,other]=rows[v][w];
      if(required[a]===x) {required[a]=v;required[v]=a;required[x]=y;required[y]=x}
      rows[a][w]=[v,site];rows[v][w]=[a,opposite(site)];
      rows[x][w]=[y,other];rows[y][w]=[x,opposite(other)];
    } else return false;
    return true;
  }
  return {build,line,kind,edit,canTrade,signature};
})();
