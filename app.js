'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icons = {
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M8 14h2m4 0h2m-8 3h2"/>',
  trophy:'<path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v2q0 5 5 5m9-7h4v2q0 5-5 5M12 14v5m-5 2h10"/>',
  shuffle:'<path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3"/>',
  board:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  map:'<path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15"/>',
  chart:'<path d="M4 20V10h3v10zm7 0V4h3v16zm7 0v-7h3v7z"/>',
  save:'<path d="M4 3h12l5 5v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4zM7 3v6h9V3M7 21v-7h10v7"/>',
  share:'<circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><circle cx="5" cy="12" r="3"/><path d="m8 10.5 7-4m-7 7 7 4"/>',
  down:'<path d="m6 9 6 6 6-6"/>', right:'<path d="m9 6 6 6-6 6"/>',
  undo:'<path d="m9 4-6 6 6 6M3 10h11a6 6 0 0 1 6 6v3"/>',
  redo:'<path d="m15 4 6 6-6 6m6-6H10a6 6 0 0 0-6 6v3"/>',
  reset:'<path d="M3 4v6h6m-6 0a9 9 0 1 1 1 7"/>',plus:'<path d="M5 12h14M12 5v14"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/>',
  layers:'<path d="M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5"/>',
  teams:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 6 0 0 1 14 0m0-15a3.3 3.3 0 0 1 0 6m2 4q4 1 4 5"/>',
  more:'<path stroke-width="3.4" d="M5 12h.01M12 12h.01M19 12h.01"/>',
  route:'<circle cx="5" cy="5" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M7.5 5H17a3.5 3.5 0 0 1 0 7H7a3.5 3.5 0 0 0 0 7h9.5"/>',
  pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  filter:'<path d="M3 5h18M6 12h12M9 19h6"/>',
  grip:'<path stroke-width="2.7" d="M9 6h.1m6 0h.1M9 12h.1m6 0h.1M9 18h.1m6 0h.1"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>', check:'<path d="m5 12 4 4L19 6"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5"/>',
  upload:'<path d="M12 15V3M7 8l5-5 5 5M3 16v5h18v-5"/>',
  trash:'<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
  edit:'<path d="m4 16 13-13 4 4L8 20l-5 1Zm10-10 4 4"/>',
  link:'<path d="m9 15 6-6M9 9l4-4a5 5 0 0 1 7 7l-4 4M8 8l-4 4a5 5 0 0 0 7 7l4-4"/>'
};
function icon(name) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" fill="none">${icons[name]}</svg>`;
}
$$('[data-icon]').forEach(el => el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));

const dialog = $('dialog');
const content = $('#content');
const storageKey = 'cfb-realign-saves-v1';
let data = preset('power');
let view = 'board', historyBack = [], historyForward = [], timer;
let search = '', filter = '', mapGroup = -1, games = 9, compare = 'fbs', rivalryFilter = 'Active';
let school = 333;
const miles = n => n == null ? '—' : Math.round(n).toLocaleString('en-US') + ' mi';
const count = (n,s) => n+' '+s+(n === 1 ? '' : 's');
const logoURL = id => window.embeddedLogos?.[id] || `logos/${id}.webp`;
const logo = id => `<img draggable="false" src="${logoURL(id)}" alt="">`;
const groupName = i => i === -2 ? 'Independents' : i === -1 ? 'Team pool' : data.groups[i].name;
function toast(text) {
  $('#toast').textContent = text;
  $('#toast').classList.add('visible');
  clearTimeout(timer);
  timer = setTimeout(() => $('#toast').classList.remove('visible'),3200);
}
function loadSaves() {
  try {return JSON.parse(localStorage.getItem(storageKey) || '[]').map(validate)}
  catch {return []}
}
function storeSaves(saves) {
  try {localStorage.setItem(storageKey,JSON.stringify(saves)); return true}
  catch {$('#error').textContent = 'Browser storage unavailable. Use Share to download a file.'; return false}
}
function commit(next,message) {
  next = validate(next);
  if (JSON.stringify(data) === JSON.stringify(next)) {dialog.close(); return}
  historyBack.push(data);
  if (historyBack.length > 100) historyBack.shift();
  historyForward = [];
  display(next,message);
}
function display(next,message) {
  data = next;
  dialog.close();
  mapGroup = -1;
  if (location.hash && location.hash !== '#a='+encode(data)) {
    try {history.replaceState(null,'',location.href.split('#')[0])} catch {}
  }
  render();
  if (message) toast(message);
}
function undo(forward=false) {
  const [source,target] = forward ? [historyForward,historyBack] : [historyBack,historyForward];
  if (!source.length) return;
  target.push(data);
  display(source.pop(), forward ? 'Change restored' : 'Change undone');
}
function move(id,to,before) {
  const next = copy(data);
  relocate(next,id,to,before);
  commit(next,TEAMS[id].name+' moved to '+groupName(to));
}
function render() {
  $('#name').textContent = data.name;
  $('#counts').innerHTML = `<span>${icon('layers')}${count(data.groups.length,'conference')}</span><span>${icon('teams')}${count(ids.length-poolOf(data).length,'team')}</span>`;
  $('[data-action="undo"]').disabled = !historyBack.length;
  $('[data-action="redo"]').disabled = !historyForward.length;
  $$('nav button').forEach(el => el.setAttribute('aria-pressed',String(view === el.dataset.view)));
  if (view === 'board') board();
  if (view === 'schedule') scheduleView();
  if (view === 'map') mapView();
  if (view === 'impact') impact();
}
function teamTile(id,pool=false) {
  const t = TEAMS[id];
  return `<button class="${pool?'poolteam':'team'}" data-team="${id}" title="${esc(t.name+' '+t.mascot+' • '+t.city+', '+t.state)}" aria-label="Move ${esc(t.name)}">${logo(id)}<span>${esc(pool?t.name:t.label)}</span>${pool?icon('grip'):''}</button>`;
}
function card(g,i) {
  const m = metrics(g.teams);
  const independent = i === -2;
  return `<article class="card" style="--accent:${colors[g.color]}" data-zone="${i}">
    <div class="stripe">
      <h2><button data-details="${i}">${esc(g.name)}</button></h2>
      <span class="number">${count(g.teams.length,'team')}</span>
      <button class="square" data-${independent?'details':'edit'}="${i}" aria-label="${independent?'View':'Edit'} ${esc(g.name)}">${icon(independent?'info':'more')}</button>
    </div>
    <div class="roster">${g.teams.map(id=>teamTile(id)).join('') || '<button class="empty" data-fill="'+i+'">Drop teams here or click to add</button>'}</div>
    <button class="cardfoot" data-details="${i}" title="View ${esc(g.name)} details">
      <span>${icon('pin')}${count(m.states,'state')}</span>
      ${independent?'':`<span>${icon('route')}${m.avg==null?'—':miles(m.avg)+' avg.'}</span>`}${icon('right')}
    </button>
  </article>`;
}
function board() {
  const pool = poolOf(data);
  content.innerHTML = `<div class="grid">${data.groups.map(card).join('')}
    ${data.independent.length?card({name:'Independents',color:10,teams:data.independent},-2):''}</div>
    <section class="box pool" data-zone="-1">
      <div class="poolhead"><div class="row"><h2>Team pool</h2><b class="badge">${pool.length}</b>
      <span class="hint">Drag teams or click to move</span></div>
      <div class="row filters"><label class="field">${icon('search')}<input type="search" aria-label="Search teams" placeholder="Search teams" id="search" value="${esc(search)}"></label>
      <label class="field">${icon('filter')}<select id="filter" aria-label="Filter by 2026 conference"><option value="">All conferences</option>${Object.keys(FBS).map(n=>option(n,n,n===filter)).join('')}</select></label></div></div>
      <div id="available"></div>
    </section>`;
  $('#search').oninput = e => {search=e.target.value; showPool()};
  $('#filter').onchange = e => {filter=e.target.value; showPool()};
  showPool();
}
function option(val,label,selected) {
  return `<option value="${esc(val)}"${selected?' selected':''}>${esc(label)}</option>`;
}
function matches(id,q) {
  const t = TEAMS[id];
  const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f.'’ʻ]/g,'');
  return normalize([t.name,t.label,t.school,t.abbr,t.city,t.state,t.mascot].join(' ')).includes(normalize(q.trim()));
}
function showPool() {
  const pool = poolOf(data), q = search.trim();
  const eligible = id => (!filter || TEAMS[id].conf===filter) && matches(id,q);
  const results = pool.filter(eligible);
  const assigned = q ? ids.filter(id=>!pool.includes(id) && eligible(id)) : [];
  $('#available').innerHTML = `<div class="poolgrid">${results.map(id=>teamTile(id,true)).join('') ||
    '<p class="muted">'+(pool.length?'No matching teams in the pool.':'All teams are in play. Drop a team here to remove it from the alignment.')+'</p>'}</div>
    ${assigned.length?`<h3>On the board</h3><div class="poolgrid">${assigned.map(id=>teamTile(id,true)).join('')}</div>`:''}`;
}
function modal(title,body,wide=false) {
  dialog.classList.toggle('wide',wide);
  $('#panel').innerHTML = `<div class="modalhead"><h2 id="dialogTitle">${esc(title)}</h2><button class="square" aria-label="Close" data-action="close">${icon('close')}</button></div>
    <div class="body">${body}<div role="alert" id="error"></div></div>`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  const input = $('dialog input:not([type=radio])');
  if (input) input.focus();
  else $('dialog button').focus();
}
function confirmAction(title,body,label,callback) {
  modal(title,`<p>${esc(body)}</p><div class="row end"><button class="btn plain" data-action="close">Cancel</button><button id="confirm" class="btn primary">${esc(label)}</button></div>`);
  $('#confirm').onclick = callback;
}
function moveDialog(id) {
  const t=TEAMS[id],from=where(data,id);
  const item = index => {
    const group = data.groups[index];
    const others = group?.teams.filter(x=>x!==id);
    const avg = others?.length ? miles(others.reduce((s,x)=>s+distance(id,x),0)/others.length) : '—';
    return `<button class="item" data-to="${index}" ${index===from?'disabled':''}>
      <i class="dot" style="background:${group?colors[group.color]:'#7b8593'}"></i>
      ${esc(groupName(index))}<small>${index===from?'Current':index===-1?'Remove from field':index===-2?'No conference':count(group.teams.length,'team')+' · '+avg}</small>${icon(index===from?'check':'right')}</button>`;
  };
  modal(t.name,`<div class="profile">${logo(id)}<div><b>${esc(t.school)}</b><p>${esc(t.city)}, ${t.state} · ${esc(t.conf)} in 2026</p></div></div>
    <h3>Move to</h3><p class="muted">Distances are the average from ${esc(t.name)} to each conference’s other campuses.</p>
    ${[...data.groups.keys(),-2,-1].map(item).join('')}`);
  $$('[data-to]').forEach(el=>el.onclick=()=>move(id,+el.dataset.to));
}
function fill(i) {
  modal('Add to '+groupName(i),'<input id="find" class="input" type="search" placeholder="Search all FBS teams" aria-label="Search all FBS teams"><div id="picks"></div>');
  const update = () => {
    $('#picks').innerHTML = ids.filter(id=>where(data,id)!==i && matches(id,$('#find').value))
      .map(id=>`<button class="item" data-pick="${id}">${logo(id)}${esc(TEAMS[id].name)}<small>${esc(groupName(where(data,id)))}</small>${icon('plus')}</button>`).join('') || '<p>No matching teams.</p>';
    $$('[data-pick]').forEach(el=>el.onclick=()=>move(+el.dataset.pick,i));
  };
  $('#find').oninput=update;
  update();
}
function edit(i) {
  const g=data.groups[i], adding=!g;
  const ci=g?.color ?? colors.findIndex((_,n)=>!data.groups.some(group=>group.color===n));
  modal(adding?'Add conference':'Edit conference',`<form id="edit">
    <label>Conference name<input class="input" id="groupName" maxlength="50" required value="${esc(g?.name||'')}" placeholder="Conference name"></label>
    <fieldset><legend>Conference color</legend><div class="palette">${colors.map((c,n)=>`<label style="background:${c}"><input type="radio" name="color" value="${n}" aria-label="Color ${n+1}" ${n===Math.max(ci,0)?'checked':''}>${icon('check')}</label>`).join('')}</div></fieldset>
    <button class="btn primary full">${adding?'Add conference':'Save changes'}</button></form>
    ${adding?'':`<button class="item" data-fill="${i}">${icon('plus')} Add a team</button>
      <button class="item" data-details="${i}">${icon('chart')} Conference details</button>
      <button class="item danger" id="delete" ${data.groups.length<=2?'disabled':''}>${icon('trash')} Remove conference ${data.groups.length<=2?'<small>Two required</small>':''}</button>`}`);
  $('#edit').onsubmit = e => {
    e.preventDefault();
    const next=copy(data);
    next.groups[i]={name:$('#groupName').value.trim(),color:+new FormData(e.target).get('color'),teams:g?.teams||[]};
    try {commit(next,adding?'Conference added':'Conference updated')}
    catch {$('#error').textContent='Choose a unique name. Team pool and Independents are reserved.';return}
    if (adding) $('[data-zone="'+i+'"]').scrollIntoView({block:'nearest',behavior:'smooth'});
  };
  if (g) $('#delete').onclick=()=>confirmAction('Remove '+g.name+'?', 'All members will return to the team pool.', 'Remove',()=>{
    const next=copy(data);
    next.groups.splice(i,1);
    commit(next,'Conference removed');
  });
}
function details(i) {
  const list=i===-2?data.independent:data.groups[i].teams;
  const {states,longest,avg}=metrics(list);
  modal(groupName(i),`<div class="row detailActions"><button class="btn primary" data-fill="${i}">${icon('plus')} Add team</button>
    ${i>=0?`<button class="btn" data-edit="${i}">${icon('edit')} Edit conference</button>`:''}</div>
    <p>${count(list.length,'team')} across ${count(states,'state')}.</p>
    ${longest && i>=0?`<p>The average distance between campuses is <b>${miles(avg)}</b>. ${esc(TEAMS[longest.a].name)} and ${esc(TEAMS[longest.b].name)} are the farthest apart at <b>${miles(longest.miles)}</b>.</p><p>A full round robin takes ${count(list.length-1,'game')} per team.</p>`:''}
    ${list.map(id=>`<button class="item" data-team="${id}">${logo(id)}${esc(TEAMS[id].name)}<small>${esc(TEAMS[id].city)}, ${TEAMS[id].state}</small>${icon('right')}</button>`).join('')}`);
}
function save() {
  const saves=loadSaves();
  modal('Save alignment',`<form id="save"><label>Alignment name<input class="input" id="saveName" required maxlength="50" value="${esc(data.name)}"></label>
    <p>Save a snapshot in this browser. Open it from the alignment name above the board.</p>
    <button class="btn primary full">${icon('save')} Save alignment</button></form>`);
  $('#saveName').select();
  $('#save').onsubmit=e=>{
    e.preventDefault();
    const name=$('#saveName').value.trim();
    if (!validName(name)) {$('#error').textContent='Enter a name.';return}
    const snapshot={...data,name,schedule:data.schedule||Season.normalize(data)};
    const existing=saves.findIndex(s=>s.name.toLowerCase()===name.toLowerCase());
    const write=()=>{
      saves[existing<0?saves.length:existing]=snapshot;
      if (storeSaves(saves)) {commit(snapshot);toast('Saved in this browser')}
    };
    if (existing<0) write();
    else confirmAction('Replace saved alignment?', 'This will update your saved copy of '+name+'. Built-in presets stay unchanged.', 'Replace',write);
  };
}
function openAlignments() {
  const saves=loadSaves();
  const entry=(key,title,info)=>`<button class="item" data-load="${key}">${esc(title)}<small>${info}</small>${icon('right')}</button>`;
  modal('Choose alignment',`<h3>Starting points</h3>${entry('power','Power 8','8 conferences · 80 teams')}${entry('fbs','2026 FBS','10 conferences · 138 teams')}${entry('empty','Start empty','2 conferences')}
    <h3>Saved in this browser</h3>${saves.map((s,i)=>`<div class="row saved">${entry(i,s.name,count(ids.length-poolOf(s).length,'team'))}
      <button class="square danger" aria-label="Delete ${esc(s.name)}" data-remove="${i}">${icon('trash')}</button></div>`).join('')||'<p>No saved alignments yet.</p>'}
    <button class="btn full" data-action="import">${icon('upload')} Import JSON file</button>
    <p>You can undo switching alignments.</p>`);
  $$('[data-load]').forEach(el=>el.onclick=()=> {
    const key=el.dataset.load;
    loadAlignment(saves[key]||preset(key));
  });
  $$('[data-remove]').forEach(el=>el.onclick=()=> {
    const index=+el.dataset.remove;
    confirmAction('Delete saved alignment?', 'Delete '+saves[index].name+' from this browser?', 'Delete',()=>{
      saves.splice(index,1);
      if (storeSaves(saves)) openAlignments();
    });
  });
}
function loadAlignment(next) {
  search=filter='';
  view='board';
  commit(next);
  render();
  scrollTo(0,0);
}
function download(blob,ext) {
  const a=document.createElement('a');
  a.download=(data.name.replace(/[^a-z0-9_-]+/gi,'-')||'realignment')+'.'+ext;
  a.href=URL.createObjectURL(blob);
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
function share() {
  const local=location.protocol==='file:';
  const snapshot={...data,schedule:data.schedule||Season.normalize(data)};
  const url=location.href.split('#')[0]+'#a='+encode(snapshot);
  modal('Share alignment',`${local?'<p>Send the JSON file to another user. They can import it from the alignment menu. Share links are available when hosted.</p>':
    `<p>This link opens an editable snapshot of the alignment.</p><input aria-label="Share link" id="url" readonly class="input" value="${esc(url)}"><button class="btn primary full" id="copy">${icon('link')} Copy link</button>`}
    <button id="json" class="item">${icon('download')} Download alignment (.json)</button>
    ${local && !window.embeddedLogos?'':`<button id="image" class="item">${icon('download')} Download board image (.png)</button>`}
    <button data-action="import" class="item">${icon('upload')} Import JSON file</button>`);
  if (!local) $('#copy').onclick=async()=>{
    $('#url').select();
    try {await navigator.clipboard.writeText(url);$('#copy').textContent='Link copied'}
    catch {$('#error').textContent='The link is selected. Copy it using your browser.'}
  };
  $('#json').onclick=()=>download(new Blob([JSON.stringify(snapshot,null,2)],{type:'application/json'}),'json');
  if ($('#image')) $('#image').onclick=exportBoard;
}
$('#upload').onchange = async e=>{
  const file=e.target.files[0];
  if (!file) return;
  e.target.value='';
  try {
    if (file.size>1000000) throw Error();
    loadAlignment(validate(JSON.parse(await file.text())));
  } catch {$('#error').textContent='Could not load this file. Choose a valid CFB Realign JSON export.'}
};
async function exportBoard() {
  const button=$('#image');
  button.disabled=true;
  try {
    const groups=[...data.groups];
    if (data.independent.length) groups.push({name:'Independents',color:10,teams:data.independent});
    const images={};
    await Promise.all(groups.flatMap(g=>g.teams).map(async id=>{
      const img = new Image();
      img.src=logoURL(id);
      await img.decode();
      images[id]=img;
    }));
    const canvas=document.createElement('canvas');
    const cols=Math.min(4,groups.length);
    const rows=[];
    for(let j=0;j<groups.length;j+=cols) {
      const row=groups.slice(j,j+cols);
      const height=85+Math.max(1,...row.map(g=>Math.ceil(g.teams.length/5)))*114;
      rows.push({row,height});
    }
    canvas.width=cols*550+24;
    canvas.height=130+rows.reduce((s,r)=>s+r.height+22,0);
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#101e34';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='white';
    ctx.font='700 62px Barlow, sans-serif';
    ctx.fillText(data.name,24,83,canvas.width-410);
    ctx.fillStyle='#ffce37';
    ctx.font='italic 800 44px Barlow, sans-serif';
    ctx.fillText('CFB REALIGN',canvas.width-263,78);
    let y=130;
    for(const {row,height} of rows) {
      row.forEach((g,k)=>{
        const x=24+k*550;
        ctx.fillStyle='white';
        ctx.fillRect(x,y,528,height);
        ctx.fillStyle=colors[g.color];
        ctx.fillRect(x,y,528,64);
        ctx.fillStyle='white';
        ctx.font='700 37px Barlow, sans-serif';
        ctx.textAlign='left';
        ctx.fillText(g.name.toUpperCase(),x+18,y+45,395);
        ctx.font='600 20px Inter, sans-serif';
        ctx.textAlign='right';
        ctx.fillText(count(g.teams.length,'team'),x+510,y+41);
        ctx.fillStyle='#101e34';
        ctx.textAlign='center';
        g.teams.forEach((id,n)=>{
          const img=images[id],scale=68/Math.max(img.width,img.height);
          const cx=x+58+103*(n%5),cy=y+118+114*Math.floor(n/5);
          ctx.drawImage(img,cx-img.width*scale/2,cy-img.height*scale/2,img.width*scale,img.height*scale);
          ctx.fillText(TEAMS[id].label,cx,cy+59,98);
        });
      });
      y+=height+22;
    }
    canvas.toBlob(blob=>blob?download(blob,'png'):$('#error').textContent='Image too large. Download JSON instead.');
  } catch {$('#error').textContent='This browser could not export the image. Try the hosted site or download JSON.'}
  finally {button.disabled=false}
}
function mapView() {
  const all=data.groups.map((g,i)=>({...g,index:i}));
  if (data.independent.length) all.push({name:'Independents',teams:data.independent,color:10,index:-2});
  const shown=all.filter(g=>mapGroup===-1 || mapGroup===g.index);
  const legend=(i,name,n,color)=>`<button class="item" data-region="${i}" aria-pressed="${i===mapGroup}">
    <i class="dot" style="background:${color}"></i>${esc(name)}<small>${n}</small></button>`;
  const marks=shown.flatMap(g=>g.teams.map(id=>({id,color:colors[g.color]})));
  // Separate nearby controls without drawing lines through other markers.
  const diameter=mapGroup===-1?21:39;
  const placed=[];
  for (const mark of marks) {
    const t=TEAMS[mark.id];
    let x=t.x,y=t.y;
    for(let k=1;placed.some(p=>Math.hypot(p.x-x,p.y-y)<diameter+1);k++) {
      x=t.x+Math.sqrt(k)*4*Math.cos(k*2.4);
      y=t.y+Math.sqrt(k)*4*Math.sin(k*2.4);
    }
    placed.push({...mark,x,y,t});
  }
  content.innerHTML=`<section class="box mapbox">
    <aside><h2>Conference map</h2>
      ${legend(-1,'All teams',ids.length-poolOf(data).length,'#14233a')}
      ${all.map(g=>legend(g.index,g.name,g.teams.length,colors[g.color])).join('')}
      <p>Choose a conference to see its logos. Select a marker to move a team.</p>
    </aside>
    <div class="mapscroll"><div class="map">
      ${placed.map(({x,y,t,color,id})=>`<button class="marker ${mapGroup===-1?'':'large'}" data-team="${id}" style="left:${x/10}%;top:${y/6.3}%;--accent:${color}" aria-label="Move ${esc(t.name)}" title="${esc(t.name+' · '+groupName(where(data,id)))}">${mapGroup===-1?'':logo(id)}</button>`).join('')}
      ${!marks.length?'<p>No teams in this selection.</p>':''}</div></div>
    </section>`;
  $$('[data-region]').forEach(el=>el.onclick=()=>{mapGroup=+el.dataset.region;mapView()});
}
function impact() {
  const saves=loadSaves();
  if (!['power','fbs'].includes(compare) && !saves[compare]) compare='fbs';
  const other=saves[compare]||preset(compare);
  const a=evaluate(data,games), b=evaluate(other,games);
  const block=(title,v,w)=>`<div><h3>${title}</h3><strong>${v}</strong><span>vs. ${w}</span></div>`;
  const longest=m=>m.longest?`${esc(TEAMS[m.longest.a].name)} to ${esc(TEAMS[m.longest.b].name)} <b>${miles(m.longest.miles)}</b>`:'—';
  content.innerHTML=`<section class="box report">
    <div class="sectionhead"><h2>Alignment impact</h2>
    <label>Compare with <select id="compare">
    ${option('fbs','2026 FBS',compare==='fbs')}${option('power','Power 8',compare==='power')}
    ${saves.map((s,i)=>option(i,'Saved · '+s.name,compare===String(i))).join('')}</select></label></div>
    <div class="stats">
      ${block('Teams in field',a.size,b.size)}
      ${block('Avg. distance',miles(a.average),miles(b.average))}
      ${block('Conference pairings',a.pairs,b.pairs)}
      ${block('Rivals together',a.together+' / '+a.active,b.together+' / '+b.active)}
      ${block('Round robin fits',a.round+' / '+data.groups.length,b.round+' / '+other.groups.length)}
    </div>
    <p>Each possible pair of conference opponents counts once. Distances measure straight lines between campuses. Independents count toward field size and eligible rivalries only.</p>
    </section>
    <section class="box report">
    <div class="sectionhead"><h2>Travel &amp; scheduling</h2>
      <label>Conference games per team <select id="games">${Array.from({length:12},(_,i)=>option(i+1,i+1,games===i+1)).join('')}</select></label></div>
    <div class="tablewrap"><table><thead><tr><th>Conference</th><th>Teams</th><th>States</th><th>Avg. distance</th><th>Farthest matchup</th><th>Round robin</th></tr></thead>
    <tbody>${data.groups.map((g,i)=>{
      const n=g.teams.length, m=a.stats[i];
      return `<tr><td><button class="conf" data-details="${i}"><i class="dot" style="background:${colors[g.color]}"></i>${esc(g.name)}</button></td>
      <td>${n}</td><td>${m.states}</td><td>${miles(m.avg)}</td><td>${longest(m)}</td>
      <td class="${n>games+1?'warn':''}">${n<2?'—':n-1>games?count(n-1-games,'game')+' short':n-1===games?'Exact fit':count(games-n+1,'slot')+' left'}</td></tr>`;
    }).join('')}</tbody></table></div>
    <p>A single round robin needs one game against every other member. Extra slots could go to repeat matchups. This measures capacity only. Groups with fewer than two teams cannot play a conference game.</p>
    </section>
    <section class="box report">
    <div class="sectionhead"><h2>Conference opponents</h2>
    <select id="school" aria-label="Choose a team">${ids.map(id=>option(id,TEAMS[id].name,id===school)).join('')}</select></div>
    <div id="changes"></div>
    </section>
    <section class="box report">
    <div class="sectionhead"><h2>Rivalries</h2>
    <select id="rivalry" aria-label="Rivalry filter">${['Active','Together','Apart','Outside field','All'].map(s=>option(s,s,rivalryFilter===s)).join('')}</select></div>
    <p>Tracking ${rivalries.length} selected matchups. Active pairs have both teams in the field. Pairs in different conferences or involving independents need a nonconference game.</p>
    <div class="duels">${rivalries.map(pair=>{
      const status=rivalryStatus(data,pair);
      if (rivalryFilter!=='All' && (rivalryFilter==='Active'?status==='Outside field':status!==rivalryFilter)) return '';
      return `<div class="duel">${pair.map(id=>`<button data-team="${id}" title="${esc(TEAMS[id].name)}">${logo(id)}${esc(TEAMS[id].label)}</button>`).join(' vs ')}<b class="${status==='Apart'?'warn':''}">${status}</b></div>`;
    }).join('')||'<p>No pairs match this filter.</p>'}</div></section>`;
  $('#compare').onchange=e=>{compare=e.target.value;impact()};
  $('#games').onchange=e=>{games=+e.target.value;impact()};
  $('#rivalry').onchange=e=>{rivalryFilter=e.target.value;impact()};
  function showChanges() {
    const changes=opponentChanges(data,other,school);
    const membership=s=>{
      const i=where(s,school);
      return i===-1?'Outside field':i===-2?'Independent':s.groups[i].name;
    };
    const group=(label,teams)=>`<div><h3>${label} (${teams.length})</h3><div class="opponents">${teams.map(id=>
      `<button data-team="${id}">${logo(id)}${esc(TEAMS[id].name)}</button>`).join('')||'—'}</div></div>`;
    $('#changes').innerHTML=`<div class="profile">${logo(school)}<div><b>${esc(TEAMS[school].name)}</b>
      <p>Current board · ${esc(membership(data))}<br>Compared with ${esc(other.name)} · ${esc(membership(other))}</p></div></div>
      <div class="changegrid">${group('Gained',changes.added)}${group('Retained',changes.kept)}${group('Lost',changes.lost)}</div>
      <p>These are possible conference matchups. The actual schedule may include only some of them.</p>`;
  }
  $('#school').onchange=e=>{school=+e.target.value;showChanges()};
  showChanges();
}
function about() {
  modal('How it works',`<p>Drag a logo between cards, or select a team to see every destination. Drop it in the pool to leave it out of the field. Independents stay in the field without a conference.</p>
    <p>Use the three dots to rename, recolor or remove a conference. Select a conference title for details. Use the alignment name to switch presets or load a save.</p>
    <p>Schedule shows the shared weekly calendar and an interactive playoff with editable rankings. Select a team in each game to advance it.</p>
    <p>Save keeps a snapshot in this browser, including your schedule and playoff picks. Unsaved changes disappear on reload. Share exports a copy you can keep or send.</p>
    <h3>Data sources</h3>
    <p>Power 8 follows the original 80-team proposal. Team names, affiliations and logos come from <a href="https://www.espn.com/college-football/standings/_/season/2026" target="_blank" rel="noopener">ESPN’s 2026 FBS standings</a>. All team marks belong to their owners. This project is independent.</p>
    <p>Average distance uses each pair of campuses once, based on <a target="_blank" rel="noopener" href="https://nces.ed.gov/ipeds/datacenter/DataFiles.aspx?gotoReportId=7&amp;year=2024">2024 IPEDS coordinates</a>. Actual travel depends on schedules and routes. The map uses U.S. Census outlines via US Atlas, with Hawaiʻi shown as an inset.</p>`);
}
const actions={
  save, share, open:openAlignments, about,
  add:()=>{view='board';render();edit(data.groups.length)},
  close:()=>dialog.close(),
  undo:()=>undo(), redo:()=>undo(true),
  import:()=>$('#upload').click(),
  reset:()=>confirmAction('Reset to Power 8?', 'Restore the original eight conferences. Saved alignments stay available.', 'Reset',()=>loadAlignment(preset('power')))
};
document.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if (!button || button.disabled) return;
  const d=button.dataset;
  if (d.action) actions[d.action]();
  if (d.view) {view=d.view;render()}
  if (d.team) moveDialog(+d.team);
  if (d.edit) edit(+d.edit);
  if (d.details) details(+d.details);
  if (d.fill) fill(+d.fill);
});
dialog.addEventListener('click',e=>{
  if(e.target===dialog) dialog.close();
});
document.addEventListener('keydown',e=>{
  if (dialog.open || e.target.matches('input,select')) return;
  if (e.key==='Escape') cancelDrag();
  if ((e.ctrlKey||e.metaKey) && ['z','y'].includes(e.key.toLowerCase())) {
    e.preventDefault();
    undo(e.shiftKey || e.key.toLowerCase()==='y');
  }
});
// Pointer-based dragging shares a single hit-test and scroll path across mouse, pen and touch.
let drag, frame, suppressClick=false;
document.addEventListener('pointerdown',e=>{
  suppressClick=false;
  const source=e.target.closest('[data-team]');
  if (!source || !content.contains(source) || view!=='board' || e.button!==0 || !e.isPrimary || drag) return;
  drag={source,pointer:e.pointerId,id:+source.dataset.team,startX:e.clientX,startY:e.clientY};
});
function targetAt(x,y) {
  const element=document.elementFromPoint(x,y);
  const zone=element?.closest('[data-zone]');
  let before=element?.closest('.team');
  if (before && before!==drag.source) {
    const rect=before.getBoundingClientRect();
    if (x > rect.left + rect.width * .65) before=before.nextElementSibling;
  }
  return {zone,before};
}
function follow() {
  if (!drag?.ghost) return;
  const {x,y,ghost}=drag;
  ghost.style.transform=`translate(${x+10}px,${y+10}px)`;
  const {zone,before}=targetAt(x,y);
  if (zone!==drag.zone) {
    drag.zone?.classList.remove('over');
    zone?.classList.add('over');
    drag.zone=zone;
  }
  if (before!==drag.before) {
    drag.before?.classList.remove('insert');
    if (before && before!==drag.source) before.classList.add('insert');
    drag.before=before;
  }
  const speed=y<75?-Math.ceil((75-y)/4):y>innerHeight-75?Math.ceil((y-innerHeight+75)/4):0;
  if (speed) window.scrollBy(0,speed);
  frame=requestAnimationFrame(follow);
}
document.addEventListener('pointermove',e=>{
  if (!drag || drag.pointer!==e.pointerId) return;
  drag.x=e.clientX;
  drag.y=e.clientY;
  if (drag.ghost || Math.hypot(drag.x-drag.startX,drag.y-drag.startY)<6) return;
  drag.source.setPointerCapture(e.pointerId);
  drag.source.classList.add('dragging');
  const ghost=document.createElement('div');
  ghost.id='floating';
  ghost.innerHTML=logo(drag.id)+esc(TEAMS[drag.id].name);
  document.body.append(ghost);
  drag.ghost=ghost;
  follow();
});
function cancelDrag() {
  cancelAnimationFrame(frame);
  if (!drag) return;
  drag.source.classList.remove('dragging');
  drag.zone?.classList.remove('over');
  drag.before?.classList.remove('insert');
  drag.ghost?.remove();
  drag=null;
}
document.addEventListener('pointerup',e=>{
  if (!drag || drag.pointer!==e.pointerId) return;
  const {id,ghost,source}=drag;
  const {zone,before}=targetAt(e.clientX,e.clientY);
  cancelDrag();
  if (!ghost && (e.pointerType!=='touch' || !source.contains(document.elementFromPoint(e.clientX,e.clientY)))) return;
  suppressClick=true;
  setTimeout(()=>suppressClick=false,350);
  if (!ghost) moveDialog(id);
  else if (zone) move(id,+zone.dataset.zone,before?+before.dataset.team:null);
});
document.addEventListener('click',e=>{
  if (suppressClick && e.detail) {e.stopImmediatePropagation();suppressClick=false}
},true);
document.addEventListener('pointercancel',cancelDrag);
window.addEventListener('blur',cancelDrag);
function readLink() {
  if (!location.hash.startsWith('#a=')) return;
  try {loadAlignment(decode(location.hash.slice(3)))}
  catch {toast('Invalid alignment link. The board was left unchanged.')}
}
window.addEventListener('hashchange',readLink);
readLink();
render();
