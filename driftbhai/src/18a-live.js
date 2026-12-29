/* 18a-live.js — Race friends live (up to 4): room link, lobby, real-time car sync over Supabase Realtime
   broadcast, latency prediction, shared power-ups, room leaderboard */
const MAXP = 4;
const LIVE = {on: 0, room: null, host: 0, me: null, name: '', ch: null, peers: new Map(), roster: [], fin: {}, myFt: 0};
const SB_URL = 'https://nlvcqphdosjwfamjsaga.supabase.co',
  SB_KEY = 'sb_publishable_q0YkCPtZ16bfa1-YDCk0BA__LFE3XN1';
const NICKS = [
  'Turbo Tharun',
  'Drift Raja',
  'Gaadi Guru',
  'Speed Sundar',
  'Brake Illa',
  'Horn OK Please',
  'Clutch Kumar'
];
const GRID = [
  [N - 34, -3.4],
  [N - 34, 3.4],
  [N - 46, -3.4],
  [N - 46, 3.4]
];

const liveId = () => Math.random().toString(36).slice(2, 8);
function roomCode() {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 5; i++) s += A[(Math.random() * A.length) | 0];
  return s;
}
const liveURL = () => location.origin + location.pathname + '?race=' + LIVE.room;
const peerOf = id => LIVE.peers.get(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);

/* ---------- transport ---------- */
async function liveConnect() {
  if (/[?&]local=1/.test(location.search)) {
    const bc = new BroadcastChannel('drift-' + LIVE.room);
    bc.onmessage = e => liveRx(e.data);
    LIVE.ch = {send: p => bc.postMessage(p)};
    liveStatus();
    return;
  }
  setStatus('Connecting…');
  for (let tryN = 0; tryN < 3 && LIVE.on; tryN++) {
    if (tryN) await new Promise(r => setTimeout(r, 2000 * tryN));
    if (await liveJoin()) return;
  }
  if (LIVE.on) setStatus('Could not connect. Check your internet and try again.');
}
async function liveJoin() {
  try {
    const {createClient} = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    LIVE.sb = LIVE.sb || createClient(SB_URL, SB_KEY, {realtime: {params: {eventsPerSecond: 20}}});
    const sb = LIVE.sb;
    if (LIVE.rch) sb.removeChannel(LIVE.rch);
    const ch = sb.channel('drift-' + LIVE.room, {config: {broadcast: {self: false}}});
    ch.on('broadcast', {event: 'm'}, ({payload}) => liveRx(payload));
    await new Promise((res, rej) => {
      const to = setTimeout(() => rej(new Error('timeout')), 9000);
      let up = 0;
      ch.subscribe(st => {
        if (st === 'SUBSCRIBED') {
          clearTimeout(to);
          if (LIVE.down && mode === 'race') say('Back online', 0.9);
          LIVE.down = 0;
          up = 1;
          res();
        } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') {
          clearTimeout(to);
          if (!up) return rej(new Error(st));
          // dropped mid-session: supabase rejoins by itself; friends' cars hold still meanwhile
          if (LIVE.on && !LIVE.down) {
            LIVE.down = 1;
            if (mode === 'race') say('Reconnecting…', 1.2);
            else setStatus('Reconnecting…');
          }
        }
      });
    });
    LIVE.rch = ch;
    LIVE.ch = {send: p => !LIVE.down && ch.send({type: 'broadcast', event: 'm', payload: p})};
    liveStatus();
    return true;
  } catch (e) {
    return false;
  }
}
function tx(p) {
  if (LIVE.ch) LIVE.ch.send(Object.assign({from: LIVE.me}, p));
}

/* ---------- messages ---------- */
function addPeer(id, name, host) {
  let p = peerOf(id);
  if (!p) {
    if (LIVE.peers.size >= MAXP - 1) return null;
    p = {id, name: name || 'Friend', host: !!host, lat: 0.08, last: performance.now(), r: null};
    LIVE.peers.set(id, p);
    try {
      navigator.vibrate && navigator.vibrate(40);
    } catch {}
  }
  if (name) p.name = name;
  p.last = performance.now();
  return p;
}
function liveRx(m) {
  if (!m || m.from === LIVE.me || !LIVE.on || LIVE.full) return;
  if (m.to && m.to !== LIVE.me) return;
  const known = peerOf(m.from);
  if (known) known.last = performance.now();
  switch (m.t) {
    case 'hello':
    case 'hi': {
      if (!known && LIVE.peers.size >= MAXP - 1) {
        if (m.t === 'hello') tx({t: 'full', to: m.from});
        return;
      }
      if (!LIVE.host && m.host && m.map && m.map !== SAVE.map) {
        // guests follow the host's city
        SAVE.map = m.map;
        persist();
        try {
          sessionStorage.setItem('md-live', JSON.stringify({room: LIVE.room, me: LIVE.me, name: LIVE.name}));
        } catch {}
        setStatus('Loading ' + MAPS[m.map].name + '…');
        setTimeout(() => location.reload(), 400);
        return;
      }
      addPeer(m.from, m.name, m.host);
      if (m.t === 'hello') tx({t: 'hi', to: m.from, name: LIVE.name, host: LIVE.host, map: SAVE.map});
      if (mode !== 'race') liveStatus();
      break;
    }
    case 'full':
      if (!LIVE.host && mode !== 'race') {
        LIVE.full = 1;
        LIVE.peers.clear();
        liveStatus();
        $('lvgo').hidden = true;
        setStatus(`This race is full (${MAXP}/${MAXP}). Ask for a new link.`);
      }
      break;
    case 'name':
      if (known) {
        known.name = m.name;
        if (known.r) known.r.tag.textContent = m.name;
        liveStatus();
      }
      break;
    case 'go':
      LIVE.roster = m.roster || LIVE.roster;
      liveStart();
      break;
    case 'ping':
      tx({t: 'pong', to: m.from, ts: m.ts});
      break;
    case 'pong':
      if (known) known.lat = lerp(known.lat, Math.min(0.5, (performance.now() - m.ts) / 2000), 0.5);
      break;
    case 's':
      if (known && known.r) {
        known.r.net = m;
        known.r.netT = performance.now();
      }
      if (known && m.ft) {
        LIVE.fin[m.from] = m.ft;
        if (mode === 'end') drawBoard();
      }
      break;
    case 'rk':
      // a friend fired a Diwali rocket at me
      if (mode === 'race' && known && known.r) {
        launch2(known.r.c.g.position, car, 'r');
        pwSound('warn');
        say('Rocket aa raha hai!', 1.1, `${known.name} fired it`);
      }
      break;
    case 'pile':
      if (mode === 'race') dropPile(m.x, m.z, 'r');
      break;
    case 'bye':
      if (known) {
        if (known.r) releaseSlot(known.r, true);
        LIVE.peers.delete(m.from);
        if (mode !== 'race') liveStatus();
      }
      break;
  }
}

/* ---------- lobby UI ---------- */
function setStatus(t) {
  $('lvst').textContent = t;
}
function liveStatus() {
  const n = LIVE.peers.size;
  $('lvroom').textContent = LIVE.room;
  $('lvcount').textContent = `${n + 1}/${MAXP}`;
  const rows = [`<li class="me"><b>${esc(LIVE.name)}</b><small>${LIVE.host ? 'you · host' : 'you'}</small></li>`];
  for (const p of LIVE.peers.values())
    rows.push(`<li><b>${esc(p.name)}</b><small>${p.host ? 'host' : 'joined'}</small></li>`);
  for (let i = n + 1; i < MAXP; i++) rows.push('<li class="wait"><b>Waiting…</b><small>open slot</small></li>');
  $('lvlist').innerHTML = rows.join('');
  $('lvshare').hidden = !LIVE.host || n >= MAXP - 1;
  $('lvgo').hidden = !LIVE.host;
  $('lvgo').disabled = !n;
  $('lvgo').textContent = n ? `Start race · ${n + 1} players` : 'Waiting for friends';
  setStatus(
    LIVE.host
      ? n
        ? 'Start now, or wait for more friends.'
        : `Send the link. Up to ${MAXP - 1} friends can join.`
      : n
        ? 'Waiting for the host to start…'
        : 'Joining…'
  );
}
function lobbyLock(on) {
  for (const id of ['garage', 'end', 'hud']) $(id).inert = !!on;
  if (on && document.activeElement && document.activeElement !== $('lvname')) document.activeElement.blur();
}
function openLobby() {
  $('lobby').hidden = false;
  lobbyLock(1);
  $('lvname').value = LIVE.name;
  liveStatus();
}
function liveOpen(host, room, me, name) {
  LIVE.on = 1;
  LIVE.host = host ? 1 : 0;
  LIVE.room = room || roomCode();
  LIVE.me = me || liveId();
  LIVE.name = name || SAVE.name || pick(NICKS);
  LIVE.peers.clear();
  LIVE.roster = [];
  LIVE.full = 0;
  if (host)
    try {
      history.replaceState(null, '', '?race=' + LIVE.room + (/[?&]local=1/.test(location.search) ? '&local=1' : ''));
    } catch {}
  openLobby();
  liveConnect().then(liveHelloLoop);
}
function liveHelloLoop() {
  const tick = () => {
    if (!LIVE.on) return;
    if (mode !== 'race' && !LIVE.full) tx({t: 'hello', name: LIVE.name, host: LIVE.host, map: SAVE.map});
    const now = performance.now();
    for (const [id, p] of LIVE.peers)
      if (now - p.last > 12000) {
        if (p.r) releaseSlot(p.r, true);
        LIVE.peers.delete(id);
        if (mode !== 'race') liveStatus();
      }
    setTimeout(tick, LIVE.peers.size ? 2500 : 1200);
  };
  tick();
}
function liveLeave() {
  tx({t: 'bye'});
  LIVE.on = 0;
  LIVE.ch = null;
  if (LIVE.sb && LIVE.rch) LIVE.sb.removeChannel(LIVE.rch);
  LIVE.rch = null;
  LIVE.peers.clear();
  $('lobby').hidden = true;
  lobbyLock(0);
  $('lvboard').hidden = true;
  try {
    history.replaceState(null, '', location.pathname);
  } catch {}
  riv.forEach(r => releaseSlot(r));
  openGarage();
}

$('friend').onclick = () => {
  audio();
  if (AC && AC.state === 'suspended') AC.resume();
  liveOpen(true);
};
$('lvx').onclick = liveLeave;
$('lvname').onchange = e => {
  const v = e.target.value.trim().slice(0, 16);
  if (!v) return;
  LIVE.name = SAVE.name = v;
  persist();
  tx({t: 'name', name: v});
  liveStatus();
};
$('lvshare').onclick = async () => {
  const url = liveURL();
  const text = 'race me live in Drift Bhai 🏎️ up to 4 of us';
  try {
    if (navigator.share) {
      await navigator.share({text, url});
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  }
  try {
    await navigator.clipboard.writeText(url);
    setStatus('Link copied! Send it to your friends.');
  } catch {
    prompt('Copy this link', url);
  }
};
function hostGo() {
  if (!LIVE.peers.size) return;
  LIVE.roster = [LIVE.me, ...LIVE.peers.keys()].sort();
  tx({t: 'go', roster: LIVE.roster});
  setTimeout(liveStart, 350); // let the message land so everyone's lights go green together
}
$('lvgo').onclick = hostGo;

/* ---------- race ---------- */
function liveStart() {
  if (mode === 'race' && S && !S.done) return;
  audio();
  if (AC && AC.state === 'suspended') AC.resume();
  $('lobby').hidden = true;
  lobbyLock(0);
  LIVE.fin = {};
  LIVE.myFt = 0;
  startRace();
}
function releaseSlot(r, hide) {
  r.live = 0;
  r.peer = null;
  r.net = null;
  r.tag.textContent = r.name;
  r.tagW = 0;
  if (hide && LIVE.on) {
    r.off = 1;
    r.prog = -1e9;
    r.c.g.visible = false;
    r.tag.style.opacity = 0;
  } else {
    r.off = 0;
    r.c.g.visible = true;
  }
}
/* called from reset(): fill the rival slots with friends, hide the rest */
function liveReset() {
  if (!LIVE.on) return;
  const roster = (LIVE.roster.length ? LIVE.roster : [LIVE.me, ...LIVE.peers.keys()].sort()).filter(
    id => id === LIVE.me || peerOf(id)
  );
  const gridOf = id => GRID[Math.max(0, roster.indexOf(id)) % GRID.length];
  {
    const [i, l] = gridOf(LIVE.me),
      p0 = place(i, l);
    Object.assign(S, {x: p0.x, z: p0.z, h: p0.h, idx: i, prog: i - N});
    car.g.position.set(p0.x, roadY(i), p0.z);
    car.g.rotation.y = p0.h;
  }
  const others = roster.filter(id => id !== LIVE.me);
  riv.forEach((r, k) => {
    const p = others[k] && peerOf(others[k]);
    if (p) {
      r.live = 1;
      r.off = 0;
      r.peer = p;
      p.r = r;
      r.net = null;
      r.c.g.visible = true;
      r.tag.textContent = p.name;
      r.tagW = 0;
      const [i, l] = gridOf(p.id),
        q = place(i, l);
      r.prog = i - N;
      r.s = i;
      r.c.g.position.set(q.x, roadY(i), q.z);
      r.c.g.rotation.y = q.h;
    } else {
      r.off = 1;
      r.live = 0;
      r.peer = null;
      r.prog = -1e9;
      r.c.g.visible = false;
      r.tag.style.opacity = 0;
    }
  });
  pwS.rivCd = 1e9; // computer rivals don't fire in a friends race; friends do
}
const _ldir = new THREE.Vector3();
function liveRival(r, dt) {
  const n = r.net;
  if (!n) return;
  const g = r.c.g,
    k = 1 - Math.exp(-dt * 16);
  // predict where they are *now*: time since the packet arrived plus their network delay
  const ahead = Math.min(0.4, (performance.now() - r.netT) / 1000 + Math.min(0.25, r.peer ? r.peer.lat : 0.08));
  g.position.x = lerp(g.position.x, n.x + n.vx * ahead, k);
  g.position.z = lerp(g.position.z, n.z + n.vz * ahead, k);
  g.position.y = lerp(g.position.y, n.y, k);
  let dh = n.h + (n.w || 0) * ahead - g.rotation.y;
  dh = Math.atan2(Math.sin(dh), Math.cos(dh));
  g.rotation.y += dh * k;
  r.prog = n.p + (n.v * ahead) / SEG;
  r.v = n.v;
  if (n.ft && !r.done) r.done = n.ft;
  const c = r.c;
  c.wheels.forEach((w, j) => {
    w.children.forEach(o => (o.rotation.x += (n.v * dt) / 0.37));
    if (j < 2) w.rotation.y = lerp(w.rotation.y, (n.st || 0) * 0.45, 0.3);
  });
  c.body.rotation.z = lerp(c.body.rotation.z, n.d ? -(n.st || 0) * 0.06 : 0, 0.2);
  // their drift lines + smoke, same as on their own screen
  const drifting = !!n.d && n.v > 10;
  _ldir.set(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y));
  g.updateMatrixWorld();
  for (let j = 0; j < 2; j++) {
    const wp = c.wheels[2 + j].getWorldPosition(_wp);
    wp.y = g.position.y + 0.04;
    addTrail(r.tr[j], wp, _ldir, drifting);
  }
  if (drifting && Math.random() < 0.5)
    puff(c.wheels[2].getWorldPosition(_wp), {x: -_ldir.x * n.v, z: -_ldir.z * n.v}, 1);
  const stale = performance.now() - r.netT > 5000;
  const want = r.peer ? r.peer.name + (stale && !r.done ? ' (lagging)' : '') : 'Friend';
  if (r.tag.textContent !== want) {
    r.tag.textContent = want;
    r.tagW = 0;
  }
}
// send my car 10 times a second (1 a second once I've finished): keeps a room well under
// the free realtime quota while the prediction in liveRival keeps friends' cars smooth
let _lastH = 0,
  _lastT = 0,
  _tick = 0;
setInterval(() => {
  if (!LIVE.on || !LIVE.peers.size || mode !== 'race' || !S) return;
  if (S.done && _tick++ % 10) return;
  const now = performance.now(),
    gap = Math.max(0.05, (now - _lastT) / 1000);
  _lastT = now;
  const w = Math.atan2(Math.sin(S.h - _lastH), Math.cos(S.h - _lastH)) / gap;
  _lastH = S.h;
  if (S.done && !LIVE.myFt) LIVE.myFt = +S.t.toFixed(2);
  tx({
    t: 's',
    x: +S.x.toFixed(2),
    z: +S.z.toFixed(2),
    y: +car.g.position.y.toFixed(2),
    h: +S.h.toFixed(3),
    w: +w.toFixed(2),
    vx: +S.vx.toFixed(2),
    vz: +S.vz.toFixed(2),
    v: +Math.hypot(S.vx, S.vz).toFixed(1),
    p: +S.prog.toFixed(1),
    d: S.drift ? 1 : 0,
    st: +S.steer.toFixed(2),
    ft: LIVE.myFt
  });
}, 100);
setInterval(() => LIVE.on && LIVE.peers.size && tx({t: 'ping', ts: performance.now()}), 5000);

/* hooks called by the power-up code */
function liveFireRocket(tg) {
  if (LIVE.on && tg && tg.live && tg.peer) tx({t: 'rk', to: tg.peer.id});
}
function liveDropPile(x, z) {
  if (LIVE.on && LIVE.peers.size) tx({t: 'pile', x: +x.toFixed(2), z: +z.toFixed(2)});
}

/* ---------- results + room leaderboard ---------- */
function drawBoard() {
  const el = $('lvboard');
  if (!LIVE.on) {
    el.hidden = true;
    return;
  }
  const rows = [{name: LIVE.name + ' (you)', ft: LIVE.myFt || (S.done ? +S.t.toFixed(2) : 0), p: S.prog, me: 1}];
  for (const p of LIVE.peers.values()) rows.push({name: p.name, ft: LIVE.fin[p.id] || 0, p: p.r ? p.r.prog : -1e9});
  rows.sort((a, b) => (a.ft && b.ft ? a.ft - b.ft : a.ft ? -1 : b.ft ? 1 : b.p - a.p));
  el.innerHTML =
    '<b class="lbh">This race</b>' +
    rows
      .map(
        (r, i) =>
          `<div class="lbr${r.me ? ' me' : ''}"><span>${i + 1}</span><em>${esc(r.name)}</em><i>${r.ft ? fmt(r.ft) : 'racing…'}</i></div>`
      )
      .join('');
  el.hidden = false;
}
function liveResults(pl) {
  if (!LIVE.on) {
    $('lvboard').hidden = true;
    return;
  }
  LIVE.myFt = LIVE.myFt || +S.t.toFixed(2);
  const ahead = [...LIVE.peers.values()]
    .filter(p => (LIVE.fin[p.id] ? LIVE.fin[p.id] < LIVE.myFt : p.r && p.r.prog > S.prog))
    .map(p => p.name);
  $('eh').textContent = !ahead.length
    ? 'You won the room! 🏆'
    : ahead.length === 1
      ? `${ahead[0]} beat you`
      : `P${ahead.length + 1} this time`;
  const nx = $('again');
  nx.dataset.next = '';
  nx.textContent = LIVE.host ? 'Rematch' : 'Back to lobby';
  drawBoard();
}
$('again').onclick = e => {
  if (LIVE.on) {
    if (LIVE.host && LIVE.peers.size) hostGo();
    else openLobby();
    return;
  }
  launch(e.currentTarget);
};
addEventListener('pagehide', () => LIVE.on && tx({t: 'bye'}));

/* join from a link (?race=CODE), or come back after switching city */
function liveBoot() {
  let back = null;
  try {
    back = JSON.parse(sessionStorage.getItem('md-live') || 'null');
    sessionStorage.removeItem('md-live');
  } catch {}
  const m = location.search.match(/[?&]race=([A-Z0-9]{4,8})/i);
  if (back && back.room) liveOpen(false, back.room, back.me, back.name);
  else if (m) liveOpen(false, m[1].toUpperCase());
}
