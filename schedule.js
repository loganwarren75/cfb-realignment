'use strict';

let scheduleTab='regular';
function scheduleView() {
  const plan=data.schedule || Season.normalize(data);
  content.innerHTML=`<section class="season">
    <div class="seasonbar">
      <div class="seasonTabs">
        <button aria-pressed="${scheduleTab==='regular'}" data-season="regular">${icon('calendar')} Regular season</button>
        <button aria-pressed="${scheduleTab==='playoffs'}" data-season="playoffs">${icon('trophy')} Playoffs</button>
      </div>
      <span class="muted">Season planner · ${esc(data.name)}</span>
    </div>
    <div id="scheduleBody"></div></section>`;
  $$('[data-season]').forEach(b=>b.onclick=()=>{scheduleTab=b.dataset.season;scheduleView()});
  if (!plan.team) {
    $('#scheduleBody').innerHTML='<section class="box report"><h2>Choose teams first</h2><p>Add a team to your alignment to build a schedule. Playoffs require at least two teams.</p><button class="btn primary" data-view="board">Open board</button></section>';
    return;
  }
  if (scheduleTab==='regular') regularSeason(plan);
  else postseason(plan);
}
// Commit through the board so Undo, Save, Share and file export include season edits.
function updatePlan(plan,changes,message) {
  const scroll=$('.bracket')?.scrollLeft;
  const focus=document.activeElement?.id;
  commit({...data,schedule:{...plan,...changes}},message);
  if (scroll && $('.bracket')) $('.bracket').scrollLeft=scroll;
  if (focus) document.getElementById(focus)?.focus({preventScroll:true});
}
function teamOptions(teams,current) {
  return teams.map(id=>option(id,TEAMS[id].name,id===current)).join('');
}
function numberOptions(min,max,val,step=1) {
  let html='';
  for (let n=min;n<=max;n+=step) html+=option(n,n,n===val);
  return html;
}
function regularSeason(plan) {
  const id=plan.team, team=TEAMS[id], index=where(data,id);
  const calendar=Calendar.build(data,plan);
  const s=Calendar.line(calendar,id);
  const confGames=s.conferenceCount;
  const league=data.groups[index];
  const power=Object.values(POWER).flat();
  const isPower=power.length===plan.order.length && power.every(x=>plan.order.includes(x));
  const crossLabel=isPower?'Required P8':'Required crossover';
  const gameType=x=>['Conference',crossLabel,'Other FBS'][Calendar.kind(calendar,id,x)];
  const gameChoices=w=>ids.filter(x=>s.games.some(g=>g[0]===x && gameType(x)===gameType(s.games[w][0])) ||
    Calendar.canTrade(calendar,id,w,x));
  function change(type,w,v) {
    const op=[type,id,w,v];
    if(!Calendar.edit(calendar,op)) return;
    updatePlan(plan,{edits:[...plan.edits,op],roster:Calendar.signature(data)});
  }
  function changeGame(w,x) {
    const j=s.games.findIndex(g=>g[0]===x);
    if(j!==w) change(j>=0?1:2,w,j>=0?j:x);
  }
  const crossWeek=s.games.findIndex(g=>g[0]===s.required);
  const rows=s.games.map(([x,v],i)=>{
    const choices=gameChoices(i);
    return `<div class="gameLine">
      <span class="gameNo">${String(i+1).padStart(2,'0')}</span>
      <div class="vsTeam">${logo(x)}<select id="opponent${i}" aria-label="Game ${i+1} opponent" data-opponent="${i}">
        ${teamOptions(choices,x)}</select></div>
      <span class="gameType ${x===s.required?'protected':gameType(x)==='Conference'?'conference':''}">${gameType(x)}</span>
      <select class="venue" id="venue${i}" aria-label="Game ${i+1} venue" data-venue="${i}">${Season.venues.map((label,k)=>option(k,label,v===k)).join('')}</select>
      <div class="moveGame"><button data-swap="${i}" data-step="-1" aria-label="Move game ${i+1} earlier" ${!i?'disabled':''}>${icon('down')}</button>
      <button data-swap="${i}" data-step="1" aria-label="Move game ${i+1} later" ${i===11?'disabled':''}>${icon('down')}</button></div>
    </div>`;
  }).join('');
  $('#scheduleBody').innerHTML=`<div class="seasonGrid">
    <aside class="box teamSettings">
      <div class="stripe" style="--accent:${colors[league?.color??10]}"><h2>${esc(groupName(index))}</h2><span class="number">12 games</span></div>
      <div class="settingsBody">
        <div class="profile">${logo(id)}<div><h2>${esc(team.name)}</h2><span>${esc(team.mascot)}</span></div></div>
        <label>Schedule for<select id="seasonTeam">${teamOptions(Season.active(data),id)}</select></label>
        <label>Conference game target<select id="conferenceGames">${numberOptions(0,9,plan.target)}</select></label>
        ${s.required?`<label>${crossLabel} opponent<select id="requiredTeam">${teamOptions(gameChoices(crossWeek),s.required)}</select></label>`:''}
        <div class="splitNumbers">${[[confGames,'Conference'],[+!!s.required,isPower?'P8':'Crossover'],[12-confGames-Number(!!s.required),'Other FBS']].map(([n,k])=>`<div><b>${n}</b>${k}</div>`).join('')}</div>
        <button class="btn primary full" id="shuffleSeason">${icon('shuffle')} New calendar</button>
        <button class="btn full" id="originalSeason">${icon('reset')} Restore calendar</button>
        <p>All teams share this calendar. Changing the target or generating a new calendar rebuilds the entire season. Conference sizes and rivalries can affect the game count.</p>
      </div>
    </aside>
    <section class="box gameList">
      <div class="sectionhead"><h2>Regular season</h2><div class="siteCounts">${Season.venues.map((v,i)=>`<span><b>${s.games.filter(g=>g[1]===i).length}</b> ${v}</span>`).join('')}</div></div>
      <div class="gameLine lineHead"><span>Week</span><span>Opponent</span><span>Matchup</span><span>Site</span><span>Order</span></div>
      ${rows}
      <p>Only compatible opponents are listed. Moving a game also moves connected matchups to keep each team on one field per week.</p>
    </section>
  </div>`;
  $('#seasonTeam').onchange=e=>updatePlan(plan,{team:+e.target.value});
  const rebuild=(seed,target)=>updatePlan(plan,{seed,target,edits:[],roster:null},'Season rebuilt for all teams');
  $('#conferenceGames').onchange=e=>rebuild(plan.seed,+e.target.value);
  if ($('#requiredTeam')) $('#requiredTeam').onchange=e=>changeGame(crossWeek,+e.target.value);
  $('#shuffleSeason').onclick=()=>rebuild(1+Math.floor(Math.random()*2147483646),plan.target);
  $('#originalSeason').onclick=()=>rebuild(8,9);
  $$('[data-opponent]').forEach(el=>el.onchange=()=>changeGame(+el.dataset.opponent,+el.value));
  $$('[data-venue]').forEach(el=>el.onchange=()=>change(0,+el.dataset.venue,+el.value));
  $$('[data-swap]').forEach(el=>el.onclick=()=>change(1,+el.dataset.swap,+el.dataset.swap+Number(el.dataset.step)));
}

function rankingDialog(plan) {
  const draft=copy(plan);
  const active=Season.active(data);
  modal('Rankings & champions',`<p>These are example rankings. Move a team to a new rank or choose a champion for each conference.</p>
    <div class="rankControls"><label>Team<select id="rankTeam">${teamOptions(active,plan.special||plan.order[0])}</select></label>
    <label>New rank<select id="newRank"></select></label><button id="place" class="btn primary">Move</button></div>
    <details id="champions"><summary>Conference champions</summary><div id="leagueWinners"></div></details>
    <div class="rankHead"><h3>National ranking</h3><button id="restoreRanks">${icon('reset')} Restore rankings</button></div>
    <div id="rankList"></div>
    <div class="applyRank"><button id="applyRank" class="btn primary">Apply rankings</button></div>`,true);
  function refresh() {
    const selected=+$('#rankTeam').value;
    $('#newRank').innerHTML=numberOptions(1,active.length,draft.order.indexOf(selected)+1);
    const {champs,guaranteed,field}=Season.selection(data,draft);
    $('#leagueWinners').innerHTML=data.groups.map((g,i)=>{
      if (!g.teams.length) return '';
      const top=draft.order.find(id=>g.teams.includes(id));
      return `<label>${esc(g.name)}<select data-champ="${i}">${option(0,'Highest ranked · '+TEAMS[top].name,!draft.champs[i])}${teamOptions(g.teams,draft.champs[i])}</select></label>`;
    }).join('');
    $$('[data-champ]').forEach(el=>el.onchange=()=>{draft.champs[+el.dataset.champ]=+el.value;refresh()});
    $('#rankList').innerHTML=draft.order.map((id,i)=>{
      const seed=field.find(t=>t.id===id)?.seed;
      return `<button data-rank="${id}" aria-pressed="${id===selected}" title="Select ${esc(TEAMS[id].name)}">
        <span>${i+1}</span>${logo(id)}<b>${esc(TEAMS[id].name)}</b><small>${esc(groupName(where(data,id)))}${champs.has(id)?' · Champ':''}</small>
        <em>${guaranteed.has(id)?'AQ ':''}${seed?'#'+seed:'—'}</em></button>`;
    }).join('');
    $$('[data-rank]').forEach(el=>el.onclick=()=>{
      $('#rankTeam').value=el.dataset.rank;
      refresh();
      $('#newRank').focus();
    });
  }
  $('#rankTeam').onchange=refresh;
  $('#place').onclick=()=>{
    const id=+$('#rankTeam').value;
    draft.order.splice(draft.order.indexOf(id),1);
    draft.order.splice(+$('#newRank').value-1,0,id);
    refresh();
    $('#rankList [aria-pressed=true]').scrollIntoView({block:'nearest'});
  };
  $('#restoreRanks').onclick=()=>{
    draft.order=Season.normalize(data).order;
    draft.champs.fill(0);
    refresh();
  };
  $('#applyRank').onclick=()=>updatePlan(draft,{});
  refresh();
}
function postseason(plan) {
  const {field,error,guaranteed,qualifies,cap}=Season.selection(data,plan);
  const standard=Season.automaticByes(plan.size);
  const autoOptions={none:'At large only',champions:'All champions',best:'Top champions',two:'Top 2 per conference',three:'Top 3 per conference'};
  const autoCount=guaranteed.size;
  const atLarge=plan.size-autoCount;
  const special=plan.special;
  const titleVenue=plan.title===-1?plan.draw:plan.title;
  const siteOptions=i=>option('campus','Higher seed hosts',plan.sites[i]==='campus')+option('neutral','Neutral site',plan.sites[i]==='neutral');
  const bracket=error?null:Season.bracket(plan,field);
  const champion=bracket?.champion;
  const gamesPlayed=Object.keys(plan.picks).length;
  // Position each semifinal's subtree independently, facing the title game.
  // The slot list already encodes play-ins, including nonstandard byes.
  function tree() {
    const rounds=bracket.rounds;
    const last=rounds.length-1;
    const columns=2*last+1;
    const nodes=rounds.map((round,i)=>round.matches.map(match=>({match,i,children:[]})));
    for(let i=1;i<=last;i++) {
      let k=0;
      for(const parent of nodes[i]) {
        parent.children.push(nodes[i-1][k++]);
        if(!parent.match.bye) parent.children.push(nodes[i-1][k++]);
      }
    }
    const final=nodes[last][0];
    const sides=[0,0];
    function place(node,side) {
      node.side=side;
      node.children.forEach(child=>place(child,side));
      if (!node.children.length) node.y=sides[side]++ + .5;
      else node.y=node.children.reduce((sum,c)=>sum+c.y,0)/node.children.length;
    }
    final.children.forEach(place);
    const rows=Math.max(4,...sides);
    for(const node of nodes.flat()) {
      node.y=node===final ? 50 : 100*node.y/sides[node.side];
      node.col=node.side?columns-1-node.i:node.i;
    }
    function participant(node,team,slot) {
      const {match:m}=node;
      if (!team) return `<div class="pending">${m.sources[slot].replace('Winner of game ','Game ').replace(/^Game (\d+)$/,'Game $1 winner')}</div>`;
      const won=m.winner?.id===team.id && !m.bye;
      const full=TEAMS[team.id].name;
      return `<button data-pick-game="${m.key}" data-pick-team="${team.id}" aria-pressed="${won}"
        aria-label="${esc(full)} · Seed ${team.seed} · ${m.bye?'Bye':'Game '+m.number}"
        ${!m.a||!m.b?'disabled':''} title="${esc(full+' · Rank '+team.rank+' · '+team.bid)}">
        <span>${team.seed}</span>${logo(team.id)}<b class="shortName">${esc(TEAMS[team.id].label)}</b><b class="fullName">${esc(full)}</b>${won?icon('check'):''}</button>`;
    }
    function matchCard(node) {
      const {match:m}=node;
      const title=node===final;
      const titleText=champion?esc(TEAMS[champion.id].name):'National title';
      return `<div class="seedBox ${title?'titleGame':''}" style="top:${node.y}%">
        ${title?`<div class="trophy">${champion?logo(champion.id):icon('trophy')}<b>${titleText}</b>${champion?'<small>National champion</small>':''}</div>`:''}
        <article class="match ${m.bye?'bye':''}">
        ${participant(node,m.a,0)}${m.bye?'':participant(node,m.b,1)}
        <div class="matchSite" title="${esc(m.site)}">${m.bye?rounds[node.i].label+' bye':'<b>G'+m.number+'</b><span>'+esc(m.site)+'</span>'}</div>
        </article>${title?`<div class="finalSite">${icon('pin')} ${esc(m.site)}</div>`:''}
      </div>`;
    }
    function connectors(i) {
      // A reseeded round has no predetermined paths into its games.
      const paths=[];
      for(const parent of nodes.flat()) for(const child of parent.children) {
        if (Math.min(parent.col,child.col)!==i) continue;
        const re=plan.reseed[rounds[child.i].stage] && rounds[child.i].stage>1;
        const [a,b]=child.col<parent.col?[child,parent]:[parent,child];
        paths.push(`<path d="M0 ${a.y} H50 V${b.y} H100" vector-effect="non-scaling-stroke" class="${re?'dashed':''}"/>`);
      }
      return `<div class="gap"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${paths.join('')}</svg></div>`;
    }
    const cols=Array.from({length:columns},(_,i)=>{
      const r=Math.min(i,columns-i-1);
      return `<div class="lane ${r===last?'centerLane':''}" data-lane="${i}">
        <div class="laneHead">${r===last?'Championship':rounds[r].label}</div>
        <div class="laneBody">${nodes[r].filter(n=>n.col===i).map(matchCard).join('')}</div>
      </div>${i<columns-1?connectors(i):''}`;
    }).join('');
    return `<div class="bracket" tabindex="0" aria-label="Playoff bracket"><div class="bracketTree" style="--rounds:${last};--rows:${rows}">${cols}</div></div>`;
  }
  function roundControls(round) {
    const stage=round.stage;
    return `<div class="roundSettings">
      <label>${round.label}<select aria-label="${round.label} site" data-site="${stage}" id="roundSite${stage}">${siteOptions(stage)}</select></label>
      ${stage>1?`<label class="tick"><input type="checkbox" id="reseed${stage}" data-reseed="${stage}" ${plan.reseed[stage]?'checked':''}> Reseed after round</label>`:''}
    </div>`;
  }
  const tournament=`<section class="box tournament">
    <div class="sectionhead">
      <div><h2>Playoff bracket</h2><p>${plan.size} teams · ${gamesPlayed} of ${plan.size-1} games decided</p></div>
      <div class="row">
        <button class="btn" id="jumpFormat">Settings ${icon('down')}</button>
        <button class="btn" id="clearPicks" ${!gamesPlayed?'disabled':''}>Clear picks</button>
        <button class="btn" id="advanceSeeds" ${!bracket||champion?'disabled':''}>Advance higher seeds</button>
        <button class="btn primary" id="randomTeams">${icon('shuffle')} Randomize teams</button>
      </div>
    </div>
    ${bracket?`${tree()}<div class="bracketNote"><span>Pick a winner to advance. Select it again to clear.${bracket.rounds.some(r=>r.stage>1&&plan.reseed[r.stage])?' Dashed paths indicate reseeding.':''}</span>
    <span>Conference limit · ${cap} teams</span></div>`:`<div class="bidError">${esc(error)}</div>`}
  </section>`;
  const summary=bracket?.rounds.filter(r=>r.free).map(r=>r.free+' in '+r.label.toLowerCase()).join(', ');
  $('#scheduleBody').innerHTML=`${tournament}<section class="box playoffSettings">
    <div class="sectionhead"><h2>Playoff format</h2>
      <div class="row"><button id="restorePlayoff" class="btn">${icon('reset')} Reset format</button>
      <button id="rankings" class="btn primary">${icon('chart')} Rankings &amp; champions</button></div></div>
    <div class="formatFields">
      <label>Playoff teams<select id="playoffSize">${numberOptions(2,32,plan.size)}</select></label>
      <label>First-round byes<select id="byeCount">${Array.from({length:Math.floor(plan.size/2)},(_,i)=>{
        const n=plan.size%2+i*2;
        return option(n,n+(n===standard?' · Standard':''),n===plan.byes);
      }).join('')}</select></label>
      <label>Seeding<select id="seedOrder">${option('champ','Champions first',plan.priority)}${option('rank','By national rank',!plan.priority)}</select></label>
      <label>Automatic bids<select id="automatic">${Object.entries(autoOptions).map(([v,name])=>option(v,name,v===plan.auto)).join('')}</select></label>
      ${plan.auto==='best'?`<label>Champion bids<select id="champLimit">${numberOptions(1,32,plan.limit)}</select></label>`:''}
      <label>Max per conference<select id="cap">${option(0,'Auto · '+Season.capFor(data,plan.size),!plan.cap)}${numberOptions(1,32,plan.cap)}</select></label>
      <label>Championship site<select id="titleVenue">${option(-2,'Higher seed hosts',plan.sites[0]==='campus')}${option(-1,'Random neutral site',plan.sites[0]==='neutral'&&plan.title===-1)}${Season.bowls.map((v,i)=>option(i,v,plan.sites[0]==='neutral'&&plan.title===i)).join('')}</select></label>
    </div>
    <div class="conditions">
      <label>Rank-based bid <select id="specialTeam" aria-label="Conditional automatic bid team">${option(0,'Off',!special)}${teamOptions(Season.active(data),special)}</select></label>
      ${special?`<label>if ranked in the top <select id="rankCutoff">${numberOptions(1,138,plan.cutoff)}</select></label>
      <label class="tick"><input type="checkbox" id="onlyIndependent" ${plan.independentOnly?'checked':''}> Only if independent</label>
      <span class="ruleResult">Rank ${plan.order.indexOf(special)+1} · ${qualifies?'Qualifies':'Does not qualify'}</span>`:plan.order.includes(87)?'<button class="linkButton" id="notreDame">Use Notre Dame top 12</button>':''}
      ${plan.sites[0]==='neutral' && plan.title===-1?`<button class="btn draw" id="redraw">${icon('shuffle')} ${Season.bowls[plan.draw]} · Redraw</button>`:''}
    </div>
    ${error?`<div class="bidError" role="alert">${esc(error)} ${autoCount>plan.size && plan.size<=plan.order.length?'<button id="atLarge" class="linkButton">Use ranking only</button>':''}</div>`:
    `<div class="formatNote"><b>${autoCount} automatic · ${atLarge} at large</b> ${summary?'Byes go to the highest seeds. '+summary+'.':'No byes.'} ${plan.byes!==standard?'Custom opening rounds can create later byes.':''}
      ${plan.auto==='two'||plan.auto==='three'?'Conference bids go to the champion and the highest-ranked remaining members.':''}</div>`}
    ${bracket?`<div class="siteSettings">${bracket.rounds.map(roundControls).join('')}</div>`:''}
    <p>Automatic bids take priority over conference limits. Independents qualify individually. Randomizing redraws rankings and champions and clears picks.</p>
    </section>`;
  const patch=changes=>updatePlan(plan,changes);
  const on=(id,fn)=>{const el=$('#'+id);if (el) el.onchange=()=>fn(el.value,el.checked)};
  function changeList(key,index,value) {
    const next=[...plan[key]];
    next[index]=value;
    patch({[key]:next});
  }
  $('#rankings').onclick=()=>rankingDialog(plan);
  $('#restorePlayoff').onclick=()=>patch({...Season.normalize(data),team:plan.team,seed:plan.seed,target:plan.target,roster:plan.roster,edits:plan.edits});
  $('#jumpFormat').onclick=()=>$('.playoffSettings').scrollIntoView({block:'start',behavior:'smooth'});
  $('#randomTeams').onclick=()=>{
    const order=Season.randomOrder().filter(id=>plan.order.includes(id));
    patch({order,picks:{},champs:[]});
  };
  on('cap',v=>patch({cap:+v}));
  on('playoffSize',value=>{
    const size=+value;
    const changes={size,byes:Season.automaticByes(size)};
    if (guaranteed.size>size && plan.auto!=='none') {
      changes.auto='best';
      changes.limit=size-(qualifies?1:0);
      updatePlan(plan,changes,'Champion bids capped to fit the smaller field');
    } else patch(changes);
  });
  on('byeCount',v=>patch({byes:+v}));
  on('seedOrder',v=>patch({priority:v==='champ'}));
  on('automatic',auto=>patch({auto}));
  on('champLimit',v=>patch({limit:+v}));
  on('specialTeam',v=>patch({special:+v}));
  on('rankCutoff',v=>patch({cutoff:+v}));
  on('onlyIndependent',(_,checked)=>patch({independentOnly:checked}));
  if ($('#notreDame')) $('#notreDame').onclick=()=>patch({special:87,cutoff:12,independentOnly:false});
  if ($('#atLarge')) $('#atLarge').onclick=()=>patch({auto:'none',special:0,priority:false});
  const redraw=()=> (plan.draw+1+Math.floor(Math.random()*(Season.bowls.length-1)))%Season.bowls.length;
  on('titleVenue',v=>{
    const sites=[...plan.sites];
    sites[0]=+v===-2?'campus':'neutral';
    patch({sites,title:+v===-2?plan.title:+v,draw:+v===-1?Math.floor(Math.random()*Season.bowls.length):plan.draw});
  });
  if ($('#redraw')) $('#redraw').onclick=()=>patch({draw:redraw()});
  if (!bracket) return;
  $$('[data-site]').forEach(el=>el.onchange=()=>changeList('sites',+el.dataset.site,el.value));
  $$('[data-reseed]').forEach(el=>el.onchange=()=>changeList('reseed',+el.dataset.reseed,el.checked));
  $('#clearPicks').onclick=()=>patch({picks:{}});
  $('#advanceSeeds').onclick=()=>patch({picks:Season.bracket(plan,field,plan.picks,true).picks});
  $$('[data-pick-game]').forEach(el=>el.onclick=()=>{
    const key=el.dataset.pickGame;
    const winner=+el.dataset.pickTeam;
    const match=bracket.rounds.flatMap(r=>r.matches).find(m=>m.key===key);
    const picks=copy(plan.picks);
    if (match.winner?.id===winner) delete picks[key];
    else picks[key]=[match.a.id,match.b.id,winner];
    patch({picks});
  });
}
