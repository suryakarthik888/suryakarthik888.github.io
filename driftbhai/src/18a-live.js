/* 18a-live.js — Race a friend live: room link, lobby, real-time car sync (Supabase Realtime broadcast) */
const LIVE = {
  on: 0,
  room: null,
  host: 0,
  me: null,
  name: '',
  peer: null,
  peerName: '',
  ch: null,
  ready: 0,
  lastRx: 0,
  sendT: 0,
  map: null,
  started: 0
};
const SB_URL = 'https://nlvcqphdosjwfamjsaga.supabase.co',
  SB_KEY = 'sb_publishable_q0YkCPtZ16bfa1-YDCk0BA__LFE3XN1';
const NICKS = ['Turbo Tharun', 'Drift Raja', 'Gaadi Guru', 'Speed Sundar', 'Brake Illa', 'Horn OK Please'];

function liveId() {
  return Math.random().toString(36).slice(2, 8);
}
function roomCode() {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 5; i++) s += A[(Math.random() * A.length) | 0];
  return s;
}
function liveURL() {
  return location.origin + location.pathname + '?race=' + LIVE.room;
}

/* ---------- transport ---------- */
async function liveConnect() {
  const local = /[?&]local=1/.test(location.search);
  if (local) {
    const bc = new BroadcastChannel('drift-' + LIVE.room);
    bc.onmessage = e => liveRx(e.data);
    LIVE.ch = {send: p => bc.postMessage(p)};
    liveStatus();
    return;
  }
  setStatus('Connecting…');
  try {
    const {createClient} = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    const sb = createClient(SB_URL, SB_KEY, {realtime: {params: {eventsPerSecond: 20}}});
    const ch = sb.channel('drift-' + LIVE.room, {config: {broadcast: {self: false}}});
    ch.on('broadcast', {event: 'm'}, ({payload}) => liveRx(payload));
    await new Promise((res, rej) => {
      const to = setTimeout(() => rej(new Error('timeout')), 9000);
      ch.subscribe(st => {
        if (st === 'SUBSCRIBED') {
          clearTimeout(to);
          res();
        } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') {
          clearTimeout(to);
          rej(new Error(st));
        }
      });
    });
    LIVE.ch = {send: p => ch.send({type: 'broadcast', event: 'm', payload: p})};
    liveStatus();
  } catch (e) {
    setStatus('Could not connect. Check your internet and try again.');
  }
}
function tx(p) {
  if (LIVE.ch) LIVE.ch.send(Object.assign({from: LIVE.me}, p));
}

/* ---------- messages ---------- */
function liveRx(p) {
  if (!p || p.from === LIVE.me) return;
  LIVE.lastRx = performance.now();
  if (p.t === 'hello' || p.t === 'hi') {
    if (LIVE.peer && LIVE.peer !== p.from) return; // room is 1 v 1
    const isNew = !LIVE.peer;
    LIVE.peer = p.from;
    LIVE.peerName = p.name || 'Friend';
    if (!LIVE.host && p.host && p.map && p.map !== SAVE.map) {
      // guest follows the host's city
      SAVE.map = p.map;
      persist();
      try {
        sessionStorage.setItem('md-live', JSON.stringify({room: LIVE.room, me: LIVE.me, name: LIVE.name}));
      } catch {}
      setStatus('Loading ' + MAPS[p.map].name + '…');
      setTimeout(() => location.reload(), 400);
      return;
    }
    if (p.t === 'hello') tx({t: 'hi', name: LIVE.name, host: LIVE.host, map: SAVE.map});
    if (isNew) {
      try {
        navigator.vibrate && navigator.vibrate(40);
      } catch {}
    }
    liveStatus();
  } else if (p.t === 'name') {
    LIVE.peerName = p.name;
    liveStatus();
    if (riv[0].live) riv[0].tag.textContent = LIVE.peerName;
  } else if (p.t === 'go') {
    liveStart(false);
  } else if (p.t === 's') {
    const r = riv[0];
    if (!r.live) return;
    r.net = p;
    r.netT = performance.now();
    if (p.done && !r.done) r.done = p.ft || 1;
  } else if (p.t === 'bye') {
    LIVE.peer = null;
    if (riv[0].live) riv[0].tag.textContent = LIVE.peerName + ' (left)';
    liveStatus();
  }
}

/* ---------- lobby UI ---------- */
function setStatus(t) {
  $('lvst').textContent = t;
}
function liveStatus() {
  const both = !!LIVE.peer;
  $('lvroom').textContent = LIVE.room;
  $('lvme').textContent = LIVE.name + (LIVE.host ? ' (you, host)' : ' (you)');
  $('lvpeer').textContent = both ? LIVE.peerName : 'Waiting…';
  $('lvpeer').classList.toggle('wait', !both);
  $('lvshare').hidden = !LIVE.host || both;
  $('lvgo').hidden = !LIVE.host;
  $('lvgo').disabled = !both;
  $('lvgo').textContent = both ? 'Start race' : 'Waiting for friend';
  setStatus(
    LIVE.host
      ? both
        ? `${LIVE.peerName} is in! Hit start.`
        : 'Send the link to a friend. They join, you race.'
      : both
        ? `Waiting for ${LIVE.peerName} to start…`
        : 'Joining…'
  );
}
function openLobby() {
  $('lobby').hidden = false;
  $('lvname').value = LIVE.name;
  liveStatus();
}
function liveHost() {
  LIVE.on = 1;
  LIVE.host = 1;
  LIVE.room = roomCode();
  LIVE.me = liveId();
  LIVE.name = SAVE.name || pick(NICKS);
  try {
    history.replaceState(null, '', '?race=' + LIVE.room + (/[?&]local=1/.test(location.search) ? '&local=1' : ''));
  } catch {}
  openLobby();
  liveConnect().then(liveHelloLoop);
}
function liveJoin(room, me, name) {
  LIVE.on = 1;
  LIVE.host = 0;
  LIVE.room = room;
  LIVE.me = me || liveId();
  LIVE.name = name || SAVE.name || pick(NICKS);
  openLobby();
  liveConnect().then(liveHelloLoop);
}
function liveHelloLoop() {
  // keep saying hello until the other phone answers
  const tick = () => {
    if (!LIVE.on) return;
    if (!LIVE.peer) tx({t: 'hello', name: LIVE.name, host: LIVE.host, map: SAVE.map});
    setTimeout(tick, LIVE.peer ? 4000 : 1200);
  };
  tick();
}
function liveLeave() {
  tx({t: 'bye'});
  Object.assign(LIVE, {on: 0, room: null, host: 0, peer: null, ch: null, started: 0});
  $('lobby').hidden = true;
  try {
    history.replaceState(null, '', location.pathname);
  } catch {}
  riv.forEach(r => {
    r.live = 0;
    r.off = 0;
    r.c.g.visible = true;
    r.tag.textContent = r.name;
  });
  openGarage();
}

$('friend').onclick = () => {
  audio();
  if (AC && AC.state === 'suspended') AC.resume();
  liveHost();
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
  const text = `race me in Drift Bhai 🏎️ ${LIVE.name} vs you, live`;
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
    setStatus('Link copied! Send it to your friend.');
  } catch {
    prompt('Copy this link', url);
  }
};
$('lvgo').onclick = () => {
  if (!LIVE.peer) return;
  tx({t: 'go'});
  setTimeout(() => liveStart(true), 350); // let the message land first so both lights go green together
};

/* ---------- race ---------- */
function liveStart() {
  if (mode === 'race' && !S.done) return;
  audio();
  if (AC && AC.state === 'suspended') AC.resume();
  $('lobby').hidden = true;
  startRace();
}
/* called from reset(): turn the race into a 1v1 */
function liveReset() {
  if (!LIVE.on) return;
  riv.forEach((r, k) => {
    if (k === 0) {
      r.live = 1;
      r.off = 0;
      r.net = null;
      r.c.g.visible = true;
      r.tag.textContent = LIVE.peerName || 'Friend';
      r.tagW = 0;
      // friend starts on the grid next to you
      const p = place(N - 34, 3.4);
      r.prog = N - 34 - N;
      r.s = N - 34;
      r.c.g.position.set(p.x, roadY(N - 34), p.z);
      r.c.g.rotation.y = p.h;
    } else {
      r.off = 1;
      r.live = 0;
      r.prog = -1e9;
      r.c.g.visible = false;
      r.tag.style.opacity = 0;
    }
  });
  // power-ups off for a fair 1v1
  pwS.boxes.forEach(b => {
    b.off = 1e9;
    b.g.visible = false;
  });
  pwS.rivCd = 1e9;
}
const _lq = new THREE.Quaternion();
function liveRival(r, dt) {
  const n = r.net;
  if (!n) return;
  const g = r.c.g,
    k = 1 - Math.exp(-dt * 12);
  // extrapolate a little from the last packet so it doesn't stutter between updates
  const age = Math.min(0.25, (performance.now() - r.netT) / 1000);
  const tx_ = n.x + n.vx * age,
    tz_ = n.z + n.vz * age;
  g.position.x = lerp(g.position.x, tx_, k);
  g.position.z = lerp(g.position.z, tz_, k);
  g.position.y = lerp(g.position.y, n.y, k);
  let dh = n.h - g.rotation.y;
  dh = Math.atan2(Math.sin(dh), Math.cos(dh));
  g.rotation.y += dh * k;
  r.prog = n.p;
  r.v = n.v;
  r.c.wheels.forEach(w => w.children.forEach(o => (o.rotation.x += (n.v * dt) / 0.37)));
  if (performance.now() - r.netT > 6000 && !r.done) r.tag.textContent = (LIVE.peerName || 'Friend') + ' (lagging)';
  else if (r.tag.textContent !== LIVE.peerName && LIVE.peer) r.tag.textContent = LIVE.peerName;
}
// send my car ~10 times a second
setInterval(() => {
  if (!LIVE.on || !LIVE.peer || mode !== 'race' || !S) return;
  tx({
    t: 's',
    x: +S.x.toFixed(2),
    z: +S.z.toFixed(2),
    y: +car.g.position.y.toFixed(2),
    h: +S.h.toFixed(3),
    vx: +S.vx.toFixed(2),
    vz: +S.vz.toFixed(2),
    v: +Math.hypot(S.vx, S.vz).toFixed(1),
    p: +S.prog.toFixed(1),
    done: S.done ? 1 : 0,
    ft: S.done ? +S.t.toFixed(2) : 0
  });
}, 100);

/* results tweaks */
function liveResults(pl) {
  if (!LIVE.on) return;
  const nm = LIVE.peerName || 'your friend';
  $('eh').textContent = pl === 1 ? `You beat ${nm}! 🏆` : `${nm} took this one`;
  const nx = $('again');
  nx.dataset.next = '';
  nx.textContent = 'Rematch';
}
$('again').onclick = e => {
  if (LIVE.on) {
    if (!LIVE.peer) {
      openLobby();
      return;
    }
    tx({t: 'go'});
    setTimeout(() => liveStart(true), 350);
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
  if (back && back.room) liveJoin(back.room, back.me, back.name);
  else if (m) liveJoin(m[1].toUpperCase());
}
