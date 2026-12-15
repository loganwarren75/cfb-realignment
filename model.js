'use strict';

const colors = ['#19478e','#0878b9','#253656','#08776c','#b33139','#62429a','#ad4b1a','#116493','#9d305d','#477336','#475365','#175da4'];
const powerColors = [0,1,2,3,4,5,6,7];
const fbsColors = [6,2,4,1,8,5,10,3,0,7];
const ids = Object.keys(TEAMS).map(Number).sort((a,b) => TEAMS[a].name.localeCompare(TEAMS[b].name));
const copy = obj => JSON.parse(JSON.stringify(obj));
function preset(key) {
  const actual = key === 'fbs';
  const source = actual ? FBS : key === 'empty' ? {'Conference 1':[], 'Conference 2':[]} : POWER;
  const palette = actual ? fbsColors : powerColors;
  return {
    name: actual ? '2026 FBS' : key === 'empty' ? 'New alignment' : 'Power 8',
    groups: Object.entries(source).filter(([name]) => name !== 'Independents')
      .map(([name, teams], i) => ({name, color:palette[i], teams:[...teams]})),
    independent: actual ? [...FBS.Independents] : []
  };
}

// Rebuild from known properties. Imports, share links and local saves use the same checks.
function validName(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 50 && !/[\x00-\x1f]/.test(value);
}
function validate(value) {
  const bad = () => {throw Error('Invalid alignment. Use at least two uniquely named conferences and each FBS team at most once.')};
  if (!validName(value?.name) || !Array.isArray(value.groups) || value.groups.length < 2) bad();
  const seen = new Set();
  const names = new Set(['independents','team pool']);
  function roster(teams) {
    if (!Array.isArray(teams)) bad();
    return teams.map(id => {
      if (!Number.isInteger(id) || !TEAMS[id] || seen.has(id)) bad();
      seen.add(id);
      return id;
    });
  }
  const groups = value.groups.map(g => {
    if (!validName(g?.name) || !Number.isInteger(g.color) || !colors[g.color]) bad();
    const name = g.name.trim();
    if (names.has(name.toLowerCase())) bad();
    names.add(name.toLowerCase());
    return {name, color:g.color, teams:roster(g.teams)};
  });
  const result = {name:value.name.trim(), groups, independent:roster(value.independent)};
  if (value.schedule) result.schedule = Season.normalize(result,value.schedule);
  return result;
}
function encode(data) {
  const packed = [data.name,data.independent,...data.groups.map(g => [g.name,g.color,...g.teams])];
  if (data.schedule) packed.splice(2,0,data.schedule);
  const bytes = new TextEncoder().encode(JSON.stringify(packed));
  return btoa(Array.from(bytes, n => String.fromCharCode(n)).join('')).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
function decode(code) {
  const bytes = Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')), c => c.charCodeAt(0));
  const [name,independent,...groups] = JSON.parse(new TextDecoder().decode(bytes));
  const schedule = Array.isArray(groups[0]) ? null : groups.shift();
  return validate({name,independent,schedule,groups:groups.map(([name,color,...teams]) => ({name,color,teams}))});
}
function poolOf(data) {
  const active = new Set([...data.independent,...data.groups.flatMap(g => g.teams)]);
  return ids.filter(id => !active.has(id));
}
function where(data,id) {
  if (data.independent.includes(id)) return -2;
  return data.groups.findIndex(g => g.teams.includes(id));
}
function relocate(data,id,to,before) {
  const from = where(data,id);
  if (id === before || (from === to && to === -1)) return;
  const list = index => index === -2 ? data.independent : data.groups[index].teams;
  if (from !== -1) list(from).splice(list(from).indexOf(id),1);
  if (to !== -1) {
    const target = list(to);
    const at = target.indexOf(before);
    target.splice(at < 0 ? target.length : at,0,id);
  }
}

// Haversine distances in statute miles. Count each unordered pair once.
function distance(a,b) {
  const t = TEAMS[a], u = TEAMS[b], rad = Math.PI / 180;
  const h = Math.sin((t.lat-u.lat)*rad/2)**2 +
    Math.cos(t.lat*rad)*Math.cos(u.lat*rad)*Math.sin((t.lon-u.lon)*rad/2)**2;
  return 7917.52 * Math.asin(Math.sqrt(h));
}
function metrics(teams) {
  const states = new Set(teams.map(id => TEAMS[id].state)).size;
  let longest = null, total = 0, pairs = 0;
  teams.forEach((a,i) => {
    for (let j = 0; j < i; j++) {
      const b = teams[j], miles = distance(a,b);
      total += miles;
      pairs++;
      if (!longest || miles > longest.miles) longest = {a,b,miles};
    }
  });
  return {states,longest,total,pairs,avg:pairs ? total / pairs : null};
}
const rivalries = [
  [333,2], [194,130], [251,201], [57,61], [57,52], [52,2390], [245,251],
  [30,26], [30,87], [228,2579], [130,127], [264,265], [2483,204],
  [201,197], [97,96], [12,9], [25,24], [145,344], [356,77], [275,135],
  [2294,66], [84,2509], [252,254], [259,258], [221,277], [61,59], [8,99],
  [333,2633], [153,150], [153,152], [2305,2306], [349,2426], [58,2116],
  [36,38], [239,2628], [2440,2439], [189,2649], [2005,2426], [2005,349],
  [2026,290], [6,2653], [309,2433], [2711,2117], [2050,2459],
  [2751,36], [166,167], [2638,166], [2636,326], [68,278],
  [238,2633], [2132,97], [2305,142], [98,2393], [183,103]
];
function rivalryStatus(data,[a,b]) {
  const left = where(data,a), right = where(data,b);
  if (left === -1 || right === -1) return 'Outside field';
  return left === right && left >= 0 ? 'Together' : 'Apart';
}
function opponentChanges(current,baseline,id) {
  function opponents(alignment) {
    const i = where(alignment,id);
    return i < 0 ? [] : alignment.groups[i].teams.filter(team => team !== id);
  }
  const next = opponents(current), prior = opponents(baseline);
  return {
    added:next.filter(team => !prior.includes(team)),
    kept:next.filter(team => prior.includes(team)),
    lost:prior.filter(team => !next.includes(team))
  };
}
function evaluate(data,games) {
  const stats = data.groups.map(g => metrics(g.teams));
  const pairs = stats.reduce((s,m) => s+m.pairs,0);
  const counts = data.groups.map(g => g.teams.length);
  const status = rivalries.map(pair => rivalryStatus(data,pair));
  return {
    stats, pairs, average:pairs ? stats.reduce((s,m) => s+m.total,0) / pairs : null,
    together:status.filter(s => s === 'Together').length,
    active:status.filter(s => s !== 'Outside field').length,
    round:counts.filter(n => n >= 2 && n-1 <= games).length,
    size:ids.length-poolOf(data).length
  };
}
