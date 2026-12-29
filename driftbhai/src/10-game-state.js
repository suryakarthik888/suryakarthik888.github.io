/* 10-game-state.js — Speech bubbles, race state, input, reset/start race */
/* ---------- bubbles ---------- */
const bubs = [];
const pv = new THREE.Vector3();
function bubble(obj, text, life = 1.8, y = 2.6) {
  const same = bubs.find(b => b.obj === obj);
  if (same) {
    same.el.remove();
    bubs.splice(bubs.indexOf(same), 1);
  }
  if (bubs.length >= (small() ? 1 : 2)) {
    bubs[0].el.remove();
    bubs.shift();
  }
  const el = document.createElement('div');
  el.className = 'bub';
  el.textContent = text;
  $('labels').append(el);
  bubs.push({obj, el, t: life, y, w: el.offsetWidth, h: el.offsetHeight});
}
function project(obj, y) {
  obj.getWorldPosition(pv);
  pv.y += y;
  pv.project(cam);
  return pv.z < 1 ? [(pv.x * 0.5 + 0.5) * innerWidth, (-pv.y * 0.5 + 0.5) * innerHeight] : null;
}
function moveLabels(dt) {
  for (let i = bubs.length - 1; i >= 0; i--) {
    const b = bubs[i];
    b.t -= dt;
    const p = project(b.obj, b.y);
    if (b.t <= 0 || !p) {
      b.el.remove();
      bubs.splice(i, 1);
      continue;
    }
    b.el.style.transform = `translate(${clamp(p[0] - b.w / 2, 6, innerWidth - b.w - 6)}px,${clamp(p[1] - b.h - 8, 90, innerHeight - 160)}px)`;
  }
  for (const r of riv) {
    const p = mode === 'race' && !r.off ? project(r.c.g, 2.1) : null;
    const d = r.c.g.position.distanceTo(car.g.position);
    if (!p || d > 70 || d < 4.5) {
      r.tag.style.opacity = 0;
      continue;
    }
    r.tag.style.opacity = clamp(1.3 - d / 60, 0, 1);
    if (!r.tagW) r.tagW = r.tag.offsetWidth || 80;
    r.tag.style.transform = `translate(${(p[0] - r.tagW / 2) | 0}px,${(p[1] - 14) | 0}px)`;
  }
}

/* HUD writes only touch the DOM when the value changes */
const HUD = {rev: -1, f: 0, last: {}};
function setText(id, v) {
  v = String(v);
  if (HUD.last[id] !== v) {
    HUD.last[id] = v;
    $(id).textContent = v;
  }
}
function setHTML(id, v) {
  if (HUD.last[id] !== v) {
    HUD.last[id] = v;
    $(id).innerHTML = v;
  }
}
/* one place decides how a frame is drawn: with bloom (composer) or straight to screen */
function renderFrame(scene) {
  if (bloom.enabled) {
    rp.scene = scene;
    comp.render();
  } else ren.render(scene, cam);
}

/* ---------- game ---------- */
const LAPS = 3;
let S = null,
  mode = 'garage';
const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = 1;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => (keys[e.code] = 0));
const tch = {l: 0, r: 0, brk: 0, gas: 0};
function tz(e) {
  tch.l = tch.r = 0;
  if (mode !== 'race') return;
  for (const t of e.touches) {
    if (t.target.closest && t.target.closest('button,.sheet')) continue;
    // left half is the steering side (pedals live on the right thumb)
    if (t.clientX < innerWidth / 4) tch.l = 1;
    else if (t.clientX < innerWidth / 2) tch.r = 1;
  }
}
['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(ev => addEventListener(ev, tz, {passive: true}));
const place = (i, lane) => {
  const s = T[((i % N) + N) % N];
  return {x: s.p.x + s.r.x * lane, z: s.p.z + s.r.z * lane, h: Math.atan2(s.t.x, s.t.z)};
};
function reset() {
  pwReset();
  const st = N - 34,
    p0 = place(st, -3.4);
  const U = SAVE.up;
  S = {
    x: p0.x,
    z: p0.z,
    h: p0.h,
    vx: 0,
    vz: 0,
    w: 0,
    steer: 0,
    idx: st,
    prog: st - N,
    lap: 1,
    t: 0,
    count: 3.4,
    shown: 4,
    lapT: 0,
    best: null,
    laps: [],
    drift: 0,
    dT: 0,
    dScore: 0,
    dCalm: 0,
    mult: 1,
    total: 0,
    bestDrift: 0,
    off: 0,
    msgT: 0,
    done: 0,
    slides: 0,
    hold: 0,
    place: 4,
    stuck: 0,
    dm: 0,
    vmax: 55 + U.engine * 3.2 + (SAVE.car === 2 ? -2 : SAVE.car === 3 ? 4 : 0),
    acc: 20 + U.engine * 2.2 + (SAVE.car === 2 ? -1 : SAVE.car === 3 ? 2 : 0),
    hand: 5,
    tyre: U.tyres,
    offroad: SAVE.car === 2
  };
  trails.forEach(clearTrail);
  tails.forEach(t => (t.hist.length = 0));
  car.g.position.set(S.x, roadY(st), S.z);
  car.g.rotation.y = S.h;
  const grid = [
    [N - 34, 4.2],
    [N - 44, -4.2],
    [N - 56, 4.2]
  ];
  riv.forEach((r, k) => {
    const [i, l] = grid[k];
    Object.assign(r, {s: i, prog: i - N, v: 0, lane: l, laneT: l, ang: 0, done: 0, talk: 4 + k * 5, lapsDone: 0});
    r.tr.forEach(clearTrail);
    const p = place(i, l);
    r.c.g.position.set(p.x, roadY(i), p.z);
    r.c.g.rotation.y = p.h;
  });
  bikes.forEach(b => {
    b.s = (N * 0.12 + b.k * 7) % N;
    b.lane = -5 + (b.k % 2) * 1.6;
    b.told = 0;
  });
  crowds.forEach(c => (c.told = 0));
  liveReset();
}
function say(t, d = 1.2, sub = '') {
  const m = $('msg');
  m.replaceChildren(t);
  m.style.fontSize =
    Math.round(Math.max(22, Math.min(62, (innerWidth * 0.86) / (String(t).length * 0.66 + 0.6)))) + 'px';
  if (sub) {
    const s = document.createElement('small');
    s.textContent = sub;
    m.append(s);
  }
  m.classList.add('on');
  S.msgT = d;
}
const LOST = MAP.city
    ? ['Slide lost', 'Slide lost, bhai', 'Arre yaar!', 'Road ne dhokha diya']
    : ['Slide lost', 'Slide lost, bhai', 'Arre yaar!', 'Snow ne dhokha diya'],
  NICE = [
    'Clean drift',
    'Kya drift!',
    'Bhai level',
    'Smooth like ghee',
    MAP.city === 'blr' ? 'Sakkath!' : MAP.city === 'vzg' ? 'Keka!' : MAP.city === 'mum' ? 'Jhakaas!' : 'Pahadi king'
  ];
const fmt = t => (t == null ? '—' : `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`),
  ord = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th');
const _wp = new THREE.Vector3(); // reused scratch vector (avoids garbage every frame)
const v3 = new THREE.Vector3(),
  camPos = new THREE.Vector3(),
  camLook = new THREE.Vector3();
let shake = 0,
  camOc = 0,
  photo = null;
function ghostInit(r) {
  r.mats = [];
  r.c.g.traverse(o => {
    if (o.isMesh && o.material && !r.mats.includes(o.material)) r.mats.push(o.material);
  });
  r.mats.forEach(m => {
    if (!m.transparent) {
      m.transparent = true;
      m.opacity = 1;
      m.needsUpdate = true;
    }
  });
}
function ghost(r, ro) {
  r.go = lerp(r.go || 0, ro, 0.15);
  const on = r.go > 0.04;
  if (!r.mats) ghostInit(r);
  if (on !== !!r.gh) {
    r.gh = on;
    r.mats.forEach(m => {
      m.depthWrite = !on;
      if (!on) m.opacity = 1;
    });
  }
  if (on) r.mats.forEach(m => (m.opacity = 1 - 0.72 * r.go));
}
function snap() {
  const f = $('flash');
  f.classList.remove('on');
  f.offsetWidth;
  f.classList.add('on');
  if (!AC || muted) return;
  const t = AC.currentTime;
  [0, 0.07].forEach((d, i) => {
    const s = AC.createBufferSource();
    s.buffer = AC.noise;
    const bf = AC.createBiquadFilter();
    bf.type = 'highpass';
    bf.frequency.value = i ? 2500 : 1200;
    const g = AC.createGain();
    g.gain.setValueAtTime(0.25, t + d);
    g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.06);
    s.connect(bf);
    bf.connect(g);
    g.connect(AC.master);
    s.start(t + d, rr(0, 1));
    s.stop(t + d + 0.07);
  });
}
