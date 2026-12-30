/* Akhada (c) 2026 Surya Karthik. game.js: combat, computer fighter, supers, camera, rounds, menus */
import * as THREE from 'three';
import {FIGHTERS, POSE, REST, applyPose, newPose, chappal, autoRickshaw, gossipAunty, ink} from './fighters.js';
import {buildArena, RING} from './arena.js';
import {makeSupers} from './supers.js';
import {audio, music, hype, sfx, setMute, snd, engine, suspend} from './audio.js';
import {makeNet} from './net.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const angd = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const touch = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const buzz = ms => touch && navigator.vibrate && navigator.vibrate(ms);

/* ---------- renderer ---------- */
const ren = new THREE.WebGLRenderer({canvas: $('c'), antialias: true, powerPreference: 'high-performance'});
let PR = Math.min(devicePixelRatio, touch ? 1.5 : 2);
ren.shadowMap.enabled = !touch;
ren.shadowMap.type = THREE.PCFSoftShadowMap;
const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, 0.1, 90);
const arena = buildArena(sc, touch);
const stage3d = sc.children.filter(o => o.isMesh); // hidden behind the VS card
let W = 1, HH = 1;
function resize() {
  W = innerWidth;
  HH = innerHeight;
  ren.setPixelRatio(PR);
  ren.setSize(W, HH, false);
  cam.aspect = W / HH;
  cam.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

/* ---------- small effects ---------- */
const blobTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 31);
  g.addColorStop(0, '#2a1012aa');
  g.addColorStop(1, '#2a101200');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const blob = s => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({map: blobTex, transparent: true, depthWrite: false}));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.02;
  sc.add(m);
  return m;
};
const NP = 140, dustG = new THREE.IcosahedronGeometry(0.13, 0), dust = new THREE.InstancedMesh(dustG, new THREE.MeshLambertMaterial(), NP), parts = [], D = new THREE.Object3D(), C = new THREE.Color();
dust.frustumCulled = false;
sc.add(dust);
for (let i = 0; i < NP; i++) {
  parts.push({l: 0, m: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), g: 0, s: 1});
  dust.setColorAt(i, C.set('#fff'));
}
let pi = 0;
function puff(x, y, z, n, col, sp = 3, up = 2, g = 5, s = 1, life = 0.5) {
  for (let i = 0; i < n; i++) {
    const q = parts[pi], a = rnd(0, 6.28), r = rnd(0.3, 1) * sp;
    q.p.set(x, y, z);
    q.v.set(Math.cos(a) * r, rnd(0.2, 1) * up, Math.sin(a) * r);
    q.l = q.m = life * rnd(0.7, 1.3);
    q.g = g;
    q.s = s * rnd(0.6, 1.5);
    dust.setColorAt(pi, C.set(Array.isArray(col) ? pick(col) : col));
    pi = (pi + 1) % NP;
  }
  dust.instanceColor.needsUpdate = true;
}
const MIT = ['#d9814a', '#e8a06a', '#b85f36'];
function starTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  for (const [r, q, f] of [[60, 26, '#2a1012'], [53, 23, '#ffbe2b'], [34, 15, '#fffaf0']]) {
    x.beginPath();
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 6.283, d = i % 2 ? q : r * (i % 4 ? 0.82 : 1);
      x.lineTo(64 + Math.cos(a) * d, 64 + Math.sin(a) * d);
    }
    x.fillStyle = f;
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const stTex = starTex(), stars = [0, 1, 2, 3].map(() => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: stTex, transparent: true, depthTest: false}));
  s.visible = false;
  s.userData.t = 0;
  sc.add(s);
  return s;
});
let si = 0;
function star(x, y, z, k) {
  const s = stars[si++ % 4];
  s.position.set(x, y, z);
  s.material.rotation = rnd(0, 6);
  s.userData = {t: 0.17, k};
  s.visible = true;
}
const V = new THREE.Vector3();
const labels = [];
function label(cls, text, at, life, rise = 0) {
  const e = document.createElement('div');
  e.className = cls;
  e.textContent = text;
  $('world').append(e);
  const L = {e, at, life, t: 0, rise, w: e.offsetWidth, h: e.offsetHeight, say: cls === 'say'};
  labels.push(L);
  return L;
}
const pop = (f, text, cls = '') => {
  if (ON.host && G && !ON.inHurt) tx({t: 'pop', s: f.side, text, cls});
  if (ON.guest && !ON.applying) return;
  pop0(f, text, cls);
};
const pop0 = (f, text, cls = '') => {
  labels.filter(l => l.own === f).forEach(l => (l.t = l.life));
  const x = f.x, z = f.z;
  label('pop ' + cls, text, () => V.set(x, 2.6, z), 0.95, 46).own = f;
};
function say(f, text, life = 1.8) {
  labels.filter(l => l.talk === f).forEach(l => (l.t = l.life));
  label('say', text, () => V.set(f.x, f.y + 2.45, f.z), life).talk = f;
}
function clearLabels() {
  labels.forEach(l => l.e.remove());
  labels.length = 0;
}
function crowdSay() {
  const p = pick(arena.people.filter(q => q.z < -2 && Math.abs(q.x) < 6.5));
  label('say', pick(['Maar!', 'Kya maara!', 'Ek aur!', 'Aiyo!', 'Oho!', 'Paisa vasool!']), () => V.set(p.x, 2.5, p.z), 1.1);
}
let shake = 0, stop = 0, slow = 0, flashT = 0;
const hitstop = s => (stop = Math.max(stop, s));

/* fires on finger lift: Chrome on Android drops the click right after a swipe. The late click is ignored. */
let lastTap = -1e4;
function onTap(e, fn) {
  let d = null;
  e.addEventListener('pointerdown', v => (d = v.pointerType === 'mouse' ? null : {id: v.pointerId, x: v.clientX, y: v.clientY}));
  e.addEventListener('pointercancel', () => (d = null));
  e.addEventListener('pointerup', v => {
    if (!d || d.id !== v.pointerId || e.disabled || Math.hypot(v.clientX - d.x, v.clientY - d.y) > 16) return;
    d = null;
    lastTap = performance.now();
    fn();
  });
  e.addEventListener('click', () => performance.now() - lastTap > 450 && fn());
}

/* ---------- fighters ---------- */
const models = {}; // one model per fighter, built once and reused
const model = id => (models[id] ??= FIGHTERS[id].make());
class Fighter {
  constructor(id, side) {
    this.d = FIGHTERS[id];
    this.side = side;
    this.root = model(id);
    this.big = 1;
    this.sc = this.base = this.root.userData.scale;
    this.b = this.root.userData.bones;
    this.cur = newPose();
    this.shadow = blob(1.9);
    this.wins = 0;
    this.stats = {hits: 0, combo: 0, dodges: 0};
    this.sp = 0;
    sc.add(this.root);
    this.reset();
  }
  reset() {
    this.x = this.side ? 2.1 : -2.1;
    this.z = 0;
    this.y = this.vx = this.vz = this.vy = 0;
    this.yaw = this.side ? -Math.PI / 2 : Math.PI / 2;
    this.hp = this.lag = 100;
    this.inv = this.cd = this.dcd = this.chain = this.chT = this.combo = this.cbT = 0;
    this.big = this.sq = 1;
    this.sqv = 0;
    this.hide = this.pan = false;
    this.buf = null;
    this.mx = this.mz = 0;
    this.guard = false;
    this.ai = {t: 0, mx: 0, mz: 0};
    this.set('idle');
  }
  set(st, data) {
    this.st = st;
    this.t = 0;
    this.a = data || null;
    this.done = false;
  }
  get free() {
    return this.st === 'idle';
  }
  get hittable() {
    return this.inv <= 0 && !['down', 'rise', 'held', 'air', 'ko', 'act', 'spin', 'flat'].includes(this.st);
  }
  dispose() {
    sc.remove(this.root, this.shadow);
    this.shadow.geometry.dispose();
    this.shadow.material.dispose();
  }
}
const MOVE = {
  p1: {w: 0.09, h: 0.09, r: 0.15, reach: 1.75, dmg: 5, push: 3.2, stun: 0.34, lunge: 5, pw: 'p1w', ph: 'p1'},
  p2: {w: 0.08, h: 0.09, r: 0.16, reach: 1.8, dmg: 5, push: 3.2, stun: 0.36, lunge: 5, pw: 'p2w', ph: 'p2'},
  p3: {w: 0.15, h: 0.1, r: 0.32, reach: 1.9, dmg: 9, push: 8, knock: 1, lunge: 6, pw: 'p3w', ph: 'p3'},
  k: {w: 0.2, h: 0.12, r: 0.28, reach: 2.4, dmg: 10, push: 8.5, stun: 0.42, lunge: 3, pw: 'kw', ph: 'k'},
  ck: {w: 0.27, h: 0.08, r: 0.42, reach: 0, dmg: 5, push: 5, stun: 0.34, lunge: 0, pw: 'kw', ph: 'k', shot: 1},
  g: {w: 0.17, h: 0.1, r: 0.36, reach: 1.55, dmg: 13, lunge: 6, pw: 'gw', ph: 'g', grab: 1}
};
let G = null, mode = 'menu', shots = [], sup = null, cine = null, T = 0;
/* online 1v1: the host's phone decides hits, damage and rounds; each phone moves its own fighter.
   Each phone sees itself on the left, so the guest's world is the host's turned 180 degrees. */
const ON = {on: false, host: false, guest: false, applying: false, inHurt: false, lat: 0.08, peerPick: null, peerName: '', lastRx: 0, room: '', net: null};
const RX = (x, z) => (ON.guest ? [-x, -z] : [x, z]);
const RY = y => (ON.guest ? y + Math.PI : y);
const SIDE = s => (ON.guest ? 1 - s : s); // host-frame side <-> my side (works both ways)
const tx = (p, rel = true) => ON.on && ON.net && ON.net.send(p, rel);
const foe = f => G.f[1 - f.side];

function attack(f, kind) {
  if (kind === 's') {
    if (ON.guest && !ON.applying) return false; // the host confirms supers
    return f.sp >= 100 && !sup && startSuper(f);
  }
  if (kind === 'd') {
    if (f.dcd > 0) return;
    let x = f.mx, z = f.mz;
    if (Math.hypot(x, z) < 0.3) {
      x = -Math.sin(f.yaw);
      z = -Math.cos(f.yaw);
    }
    const l = Math.hypot(x, z);
    f.set('dodge', {x: x / l, z: z / l});
    f.dcd = 0.62;
    f.inv = 0.3;
    sfx('dodge');
    puff(f.x, 0.1, f.z, 6, MIT, 2, 1.2);
    return true;
  }
  let m;
  if (kind === 'p') {
    if (f.chT <= 0) f.chain = 0;
    f.chain = (f.chain % 3) + 1;
    m = 'p' + f.chain;
    f.chT = 0.75;
  } else if (kind === 'k') m = f.d.id === 'aunty' ? 'ck' : 'k';
  else m = 'g';
  f.set('atk', {...MOVE[m], key: m, kind});
  if (f.d.reach && kind === 'p') f.a.reach += f.d.reach;
  if (kind === 'k' && f.chT > 0 && f.chain === 2) f.a.knock = 1;
  if (kind !== 'p') f.chain = 0;
  sfx('swing');
  return true;
}
const moveName = (f, a) => (a.key === 'p3' ? f.d.moves.p3 : f.d.moves[a.kind]);
const gain = (f, n) => {
  const was = f.sp;
  if (!(sup && sup.f === f)) f.sp = Math.min(100, f.sp + n);
  if (was < 100 && f.sp >= 100 && f.side === 0) {
    sfx('ready');
    tip(touch ? 'Super is ready. Tap it!' : 'Super is ready. Press L', 2.4);
  }
};
function hurt(f, by, dmg, o, force) {
  if (ON.guest && !ON.applying) return false;
  if (ON.host && G) {
    ON.inHurt = true;
    try {
      return hurt0(f, by, dmg, o);
    } finally {
      ON.inHurt = false;
    }
  }
  return hurt0(f, by, dmg, o, force);
}
function hurt0(f, by, dmg, o, force) {
  const dx = f.x - o.x, dz = f.z - o.z, l = Math.hypot(dx, dz) || 1, nx = dx / l, nz = dz / l;
  const blocked = force ? force === 'block' : f.guard && f.free && !o.grab && !o.sup;
  if (ON.host) {
    const [ox, oz] = [o.x, o.z];
    tx({t: 'hit', to: f.side, by: by.side, dmg, res: blocked ? 'block' : 'hit', o: {x: +ox.toFixed(2), z: +oz.toFixed(2), push: o.push, knock: o.knock, up: o.up, stun: o.stun, grab: o.grab, sup: o.sup}});
  }
  if (blocked) {
    f.hp = Math.max(1, f.hp - dmg * 0.15);
    f.vx = nx * o.push * 0.8;
    f.vz = nz * o.push * 0.8;
    f.set('block');
    sfx('block');
    hitstop(0.045);
    puff(f.x - nx * 0.5, 1.2, f.z - nz * 0.5, 5, ['#fff', '#9fd9ea'], 3, 2, 6, 0.6, 0.3);
    pop(f, 'Blocked', 'q');
    gain(f, 5);
    return false;
  }
  const mul = (by.side === 1 ? G.lv.dmg : 1) * (o.sup ? 1 : by.d.pow);
  f.hp -= dmg * mul;
  by.stats.hits++;
  by.combo++;
  by.cbT = 1.3;
  by.stats.combo = Math.max(by.stats.combo, by.combo);
  if (by.side === 0 && by.combo > 1) {
    $('combo').textContent = by.combo + ' hits';
    $('combo').style.opacity = 1;
  }
  gain(by, o.sup ? 0 : dmg * 1.55);
  gain(f, dmg * 0.9);
  const ko = f.hp <= 0, big = o.knock || ko || by.combo >= 5; // fifth hit always knocks down, so nobody gets stuck in a loop
  f.hp = Math.max(0, f.hp);
  f.yaw = Math.atan2(-nx, -nz);
  star(f.x - nx * 0.45, 1.35, f.z - nz * 0.45 + 0.1, big ? 2.3 : 1.4);
  puff(f.x - nx * 0.4, 1.3, f.z - nz * 0.4, big ? 12 : 6, ['#ffbe2b', '#fffaf0', '#ff7a2c'], big ? 5 : 3.5, 3, 9, 0.65, 0.4);
  sfx(big ? 'big' : 'hit');
  hitstop(ko ? 0.2 : big ? 0.12 : 0.065);
  shake = Math.max(shake, big ? 0.42 : 0.16);
  f.flash = 0.09;
  if (f.side === 0 || by.side === 0) buzz(big ? 45 : 18);
  f.vx = nx * o.push;
  f.vz = nz * o.push;
  if (big) {
    f.vy = o.up || 5;
    f.set('air');
    sfx('crowd');
    arena.cheer(1);
    if (Math.random() < 0.4) crowdSay();
    else if (!ko && Math.random() < 0.5) say(f, pick(f.d.hit), 1.2);
  } else {
    f.set('hurt', {stun: o.stun || 0.35});
    arena.cheer(0.35);
  }
  if (ko) knockout(f, by);
  return true;
}
function connect(f, a) {
  if (ON.guest) return;
  const o = foe(f), dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz);
  if (d > a.reach || Math.abs(angd(f.yaw, Math.atan2(dx, dz))) > 0.95) return;
  if (!o.hittable) {
    if (o.st === 'dodge' && !o.a.got) {
      o.a.got = 1;
      o.stats.dodges++;
      gain(o, 12);
      pop(o, 'Miss!', 'q');
      slow = Math.max(slow, 0.16);
    }
    return;
  }
  f.done = true;
  if (a.grab) {
    if (o.st === 'atk' && !o.a.grab && o.t < o.a.w + o.a.h) return; // punches beat grabs
    f.set('throw');
    o.set('held');
    f.inv = 1;
    sfx('swing');
    tx({t: 'grab', by: f.side});
    pop(o, moveName(f, a), 'f');
    hitstop(0.06);
    return;
  }
  if (hurt(o, f, a.dmg, {x: f.x, z: f.z, ...a})) pop(o, moveName(f, a), a.knock ? 'f' : '');
}
function stepFighter(f, dt) {
  f.t += dt;
  for (const k of ['inv', 'dcd', 'chT', 'cbT', 'flash']) f[k] = Math.max(0, (f[k] || 0) - dt);
  if (f.cbT <= 0 && f.combo) {
    f.combo = 0;
    if (!f.side) $('combo').style.opacity = 0;
  }
  const o = foe(f), dx = o.x - f.x, dz = o.z - f.z, toY = Math.atan2(dx, dz), d = Math.hypot(dx, dz);
  const mv = Math.min(1, Math.hypot(f.mx, f.mz));
  f.guard = false;
  if (f.st === 'idle') {
    const s = f.d.speed * (f.side ? G.lv.spd : 1), away = mv > 0.3 ? (f.mx * dx + f.mz * dz) / (d * Math.hypot(f.mx, f.mz) || 1) : 0;
    f.guard = away < -0.55 && d < 3.6;
    const q = f.guard ? 0.62 : 1;
    f.vx += (f.mx * s * q - f.vx) * Math.min(1, dt * 14);
    f.vz += (f.mz * s * q - f.vz) * Math.min(1, dt * 14);
    f.yaw += angd(f.yaw, toY) * Math.min(1, dt * 13);
  } else if (f.st === 'atk') {
    const a = f.a;
    if (f.t < a.w) {
      f.yaw += angd(f.yaw, toY) * Math.min(1, dt * 16);
      const near = d > 1.15 && d < 3 ? 1 : 0;
      f.vx = Math.sin(f.yaw) * a.lunge * near;
      f.vz = Math.cos(f.yaw) * a.lunge * near;
    } else {
      f.vx *= 1 - Math.min(1, dt * 12);
      f.vz *= 1 - Math.min(1, dt * 12);
      if (f.t < a.w + a.h && !f.done) {
        if (a.shot) {
          f.done = true;
          throwChappal(f, a);
        } else connect(f, a);
      }
    }
    if (f.st === 'atk' && f.t > a.w + a.h + a.r) f.set('idle');
    // punches chain early so tapping feels fluid
    if (f.st === 'atk' && f.done && a.kind === 'p' && a.key !== 'p3' && f.t > a.w + a.h + 0.03 && f.buf && f.buf.k !== 's') f.set('idle');
  } else if (f.st === 'dodge') {
    const s = 10.5 * (1 - f.t / 0.36);
    f.vx = f.a.x * Math.max(0, s);
    f.vz = f.a.z * Math.max(0, s);
    if (f.t > 0.31) f.set('idle');
  } else if (f.st === 'hurt' || f.st === 'block') {
    f.vx *= 1 - Math.min(1, dt * 7);
    f.vz *= 1 - Math.min(1, dt * 7);
    if (f.t > (f.st === 'block' ? 0.2 : f.a.stun)) f.set('idle');
  } else if (f.st === 'throw') {
    f.vx = f.vz = 0;
    const k = clamp(f.t / 0.3, 0, 1);
    if (o.st === 'held') {
      if (f.t < 0.46) {
        o.x = lerp(o.x, f.x + Math.sin(f.yaw) * 0.12, k);
        o.z = lerp(o.z, f.z + Math.cos(f.yaw) * 0.12, k);
        o.y = lerp(o.y, 1.05, k);
        o.yaw = f.yaw + Math.PI / 2;
      } else {
        o.x = f.x + Math.sin(f.yaw) * 0.7;
        o.z = f.z + Math.cos(f.yaw) * 0.7;
        o.inv = 0;
        o.st = 'idle';
        hurt(o, f, MOVE.g.dmg, {x: f.x, z: f.z, push: 7, knock: 1, up: 2.5, grab: 1});
      }
    }
    if (f.t > 0.85) f.set('idle');
  } else if (f.st === 'act') f.vx = f.vz = 0;
  else if (f.st === 'spin') {
    // you steer the spin; with no stick it drifts to the rival
    const own = mv > 0.3;
    f.vx += ((own ? f.mx * 4.4 : (dx / (d || 1)) * 2.5) - f.vx) * Math.min(1, dt * 5);
    f.vz += ((own ? f.mz * 4.4 : (dz / (d || 1)) * 2.5) - f.vz) * Math.min(1, dt * 5);
    f.yaw += f.w * dt;
  } else if (f.st === 'flat') {
    f.vx = f.vz = 0;
    if (f.t > 0.9) {
      sfx('boing');
      f.pan = false;
      f.set('rise');
    }
  } else if (f.st === 'air') {
    f.vy -= 17 * dt;
    f.y += f.vy * dt;
    if (f.y <= 0 && f.vy < 0) {
      f.y = 0;
      sfx('thud');
      shake = Math.max(shake, 0.2);
      puff(f.x, 0.15, f.z, 14, MIT, 3.5, 2, 5, 1.2, 0.6);
      f.set(f.hp <= 0 ? 'ko' : 'down');
    }
  } else if (f.st === 'down') {
    f.vx *= 1 - Math.min(1, dt * 6);
    f.vz *= 1 - Math.min(1, dt * 6);
    if (f.t > 0.55) f.set('rise');
  } else if (f.st === 'rise') {
    f.vx = f.vz = 0;
    if (f.t > 0.3) {
      f.set('idle');
      f.inv = 1; // one safe second after every knockdown
    }
  } else {
    f.vx *= 1 - Math.min(1, dt * 6);
    f.vz *= 1 - Math.min(1, dt * 6);
  }
  if (f.buf) {
    f.buf.t -= dt;
    if (f.free) {
      const k = f.buf.k;
      f.buf = null;
      attack(f, k);
    } else if (f.buf.t <= 0) f.buf = null;
  }
  if (f.st !== 'held') {
    f.x += f.vx * dt;
    f.z += f.vz * dt;
  }
  const r = Math.hypot(f.x, f.z), lim = RING - 0.25;
  if (r > lim) {
    f.x *= lim / r;
    f.z *= lim / r;
    if (f.st === 'air' && Math.hypot(f.vx, f.vz) > 5) {
      f.vx *= -0.45;
      f.vz *= -0.45;
      shake = Math.max(shake, 0.3);
      puff(f.x, 0.5, f.z, 8, ['#fff0d2', '#e0352e'], 3, 3);
    }
  }
}
function separate(a, b) {
  if ([a, b].some(f => ['held', 'air', 'down', 'ko', 'throw', 'act', 'spin', 'flat'].includes(f.st) || (f.st === 'dodge' && f.inv > 0))) return;
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01, m = 1.0 - d;
  if (m > 0) {
    a.x -= (dx / d) * m * 0.5;
    a.z -= (dz / d) * m * 0.5;
    b.x += (dx / d) * m * 0.5;
    b.z += (dz / d) * m * 0.5;
  }
}
/* flying chappal */
const chMesh = chappal();
function throwChappal(f, a) {
  const m = chMesh.clone();
  sc.add(m);
  shots.push({m, f, a, x: f.x + Math.sin(f.yaw) * 0.7, z: f.z + Math.cos(f.yaw) * 0.7, y: 1.05, vx: Math.sin(f.yaw) * 9.5, vz: Math.cos(f.yaw) * 9.5, t: 0});
}
function stepShots(dt) {
  shots = shots.filter(s => {
    s.t += dt;
    s.x += s.vx * dt;
    s.z += s.vz * dt;
    if (s.dead) {
      s.vy -= 16 * dt;
      s.y += s.vy * dt;
    }
    s.m.position.set(s.x, s.y, s.z);
    s.m.rotation.set(s.t * 17, s.t * 5, 0);
    const o = foe(s.f), d = Math.hypot(o.x - s.x, o.z - s.z);
    if (!s.dead && d < 0.72 && o.y < 1) {
      if (o.hittable) {
        if (hurt(o, s.f, s.a.dmg, {x: s.x - s.vx, z: s.z - s.vz, ...s.a})) pop(o, s.f.d.moves.k, s.a.knock ? 'f' : '');
        Object.assign(s, {dead: 1, vy: 4.5, vx: -s.vx * 0.25, vz: -s.vz * 0.25});
      } else if (o.st === 'dodge' && !o.a.got) {
        o.a.got = 1;
        o.stats.dodges++;
        gain(o, 12);
        pop(o, 'Miss!', 'q');
      }
    }
    if (s.y < 0 || s.t > 1.1) {
      sc.remove(s.m);
      return false;
    }
    return true;
  });
}

/* ---------- supers ---------- */
const auto = autoRickshaw();
auto.visible = false;
auto.scale.setScalar(0.95);
sc.add(auto);
const autoSh = blob(3.4);
autoSh.visible = false;
const gang = new THREE.Group();
gang.visible = false;
sc.add(gang);
const A2 = [['#1f9d6b', '#ffc62b'], ['#e8643a', '#26a69a'], ['#7b4fc4', '#ff9d1c'], ['#2f6fd0', '#f06aa7']];
{
  const base = A2.map(c => gossipAunty(...c));
  for (let i = 0; i < 12; i++) {
    const m = base[i % 4].clone(), a = (i / 12) * 6.283 + 0.26;
    m.position.set(Math.sin(a) * (RING + 0.95), 0, Math.cos(a) * (RING + 0.95));
    m.rotation.y = a + Math.PI;
    gang.add(m);
  }
}
const GOS = ['Shaadi kab?', 'Log kya kahenge?', 'Tch tch tch', 'So late?', 'Sharma ji ka beta…', 'Arre baap re', 'Rishta hai!', 'Job lagi?', 'Kitna package?', 'Itna patla?', 'Maine dekha tha', 'Batao batao'];
let bubs = [];
function makeBubbles() {
  bubs = GOS.map((t, i) => {
    const c = document.createElement('canvas');
    c.width = 384;
    c.height = 176;
    const x = c.getContext('2d');
    x.lineWidth = 11;
    x.strokeStyle = '#2a1012';
    x.fillStyle = i % 2 ? '#fffaf0' : '#ffd9ea';
    x.beginPath();
    x.roundRect(9, 9, 366, 118, 44);
    x.moveTo(168, 122);
    x.lineTo(192, 164);
    x.lineTo(222, 122);
    x.stroke();
    x.fill();
    x.fillStyle = '#2a1012';
    x.textAlign = 'center';
    let s = 52;
    do x.font = `800 ${s--}px Mukta, sans-serif`;
    while (x.measureText(t).width > 322);
    x.fillText(t, 192, 86);
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: tx, transparent: true}));
    sp.visible = false;
    sc.add(sp);
    return sp;
  });
}
const zone = new THREE.Mesh(new THREE.RingGeometry(0.97, 1.03, 64), new THREE.MeshBasicMaterial({color: '#ff4f9a', transparent: true, opacity: 0.9, side: THREE.DoubleSide}));
zone.rotation.x = -Math.PI / 2;
zone.position.y = 0.05;
zone.visible = false;
sc.add(zone);

/* shared hit rule for the supers in supers.js: max hits, cooldown, and a clean dodge */
const SUP = makeSupers({
  sc,
  foe,
  strike(s, o, dmg, opt, names, max, cd = 0.6) {
    if (ON.guest) return false;
    if (o.hittable && s.cd <= 0 && s.n < max) {
      s.n++;
      s.cd = cd;
      if (hurt(o, s.f, dmg, {...opt, sup: 1})) pop(o, pick(names), opt.knock ? 'f' : '');
      return true;
    }
    if (o.st === 'dodge' && !o.a.got) {
      o.a.got = 1;
      o.stats.dodges++;
      pop(o, 'Miss!', 'q');
    }
    return false;
  },
  puff: (x, y, z, n, sp, size) => puff(x, y, z, n, MIT, sp, 2, 5, size, 0.6),
  shake: v => (shake = Math.max(shake, v)),
  sfx,
  say,
  engine,
  word: (x, z, t) => label('pop q', t, () => V.set(x, 2, z), 0.9, 40),
  boxBurst(x, z) {
    puff(x, 0.7, z, 26, ['#c98d4e', '#e2b377', '#fffaf0'], 6, 6, 11, 1.9, 0.8);
    shake = 0.5;
  },
  /* something huge lands on a spot: anyone under it goes flat */
  slam(s, o, x, z, rad, dmg, name) {
    if (ON.guest) return false;
    sfx('big');
    sfx('thud');
    shake = Math.max(shake, 0.65);
    puff(x, 0.1, z, 24, MIT, 6, 2.5, 5, 1.5, 0.7);
    arena.cheer(1.3);
    if (Math.hypot(o.x - x, o.z - z) > rad) return false;
    if (!o.hittable) {
      if (o.st === 'dodge') this.strike(s, o, 0, {}, [''], 0);
      return false;
    }
    s.n++;
    hurt(o, s.f, dmg, {x: o.x, z: o.z - 0.1, push: 0, knock: 1, sup: 1});
    pop(o, name, 'f');
    sfx('splat');
    Object.assign(o, {vx: 0, vz: 0, vy: 0, y: 0, yaw: 0, pan: true});
    o.set(o.hp <= 0 ? 'ko' : 'flat');
    tx({t: 'flat', to: o.side});
    return true;
  },
  end: () => endSuper(),
  cheer: v => arena.cheer(v)
});
function startSuper(f) {
  f.sp = 0;
  f.flash = 0;
  f.set('super');
  f.inv = 1.2;
  cine = {f, t: 0};
  hype('build', f.d.id);
  $('tip').style.opacity = tipT = 0;
  sfx('super');
  $('cimg').src = face[f.d.id];
  $('cname').textContent = f.d.sup;
  $('csub').textContent = f.d.supSub;
  $('card').className = f.side ? 'r' : '';
  $('card').hidden = false;
  arena.cheer(1);
  buzz(60);
  sup = {f, id: f.d.id, t: 0, n: 0, cd: 0, dealt: 0, seed: (Math.random() * 1e6) | 0};
  if (ON.host) tx({t: 'sup', s: f.side, seed: sup.seed});
  return true;
}
function beginSuper() {
  $('card').hidden = true;
  cine = null;
  hype('drop', sup.id);
  shake = Math.max(shake, 0.35);
  sup.f.set('idle');
  if (sup.f.d.cry) say(sup.f, sup.f.d.cry, 1.2);
  if (sup.id === 'anna') {
    auto.visible = autoSh.visible = true;
    Object.assign(sup, {ang: -2.4 + (ON.guest ? Math.PI : 0), r: 9.5});
    sfx('horn');
    engine(true);
    if (sup.f.side) tip('Dodge through the auto', 2.2);
  } else if (SUP[sup.id]) {
    SUP[sup.id].begin(sup);
    if (sup.f.side) tip(sup.f.d.tip, 2.2);
  } else {
    gang.visible = zone.visible = true;
    bubs.forEach(b => (b.visible = true));
    sfx('pop');
    if (sup.f.side) tip('Stay near the centre', 2.2);
  }
}
function endSuper() {
  if (!sup) return;
  hype('fight');
  if (SUP[sup.id]) SUP[sup.id].end(sup);
  auto.visible = autoSh.visible = gang.visible = zone.visible = false;
  bubs.forEach(b => (b.visible = false));
  engine(false);
  $('card').hidden = true;
  cine = null;
  sup = null;
}
function stepSuper(dt) {
  if (!sup || cine) return; // wait for the intro card to finish before the super moves
  const s = sup, o = foe(s.f);
  s.t += dt;
  s.cd -= dt;
  s.threat = 0;
  arena.cheer(0.6); // crowd jumps for the whole super
  if (SUP[s.id]) return SUP[s.id].step(s, dt);
  if (s.id === 'anna') {
    const LEN = 5.4, or = Math.hypot(o.x, o.z), out = s.t > LEN;
    s.ang += dt * (out ? 1.6 : 2.75);
    const tr = out ? 14 : clamp(or, 1, RING - 0.7);
    s.r += (tr - s.r) * Math.min(1, dt * (out ? 1.5 : 1.9));
    const x = Math.sin(s.ang) * s.r, z = Math.cos(s.ang) * s.r;
    auto.position.set(x, 0.05 + Math.abs(Math.sin(s.t * 21)) * 0.05 + (Math.abs(s.r - RING - 0.5) < 1 ? 0.55 * (1 - Math.abs(s.r - RING - 0.5)) : 0), z);
    auto.rotation.set(0, s.ang + Math.PI / 2 + 0.5, 0.1 + Math.sin(s.t * 9) * 0.03);
    autoSh.position.set(x, 0.025, z);
    if (Math.random() < dt * 42) puff(x - Math.cos(s.ang) * 1.1, 0.15, z + Math.sin(s.ang) * 1.1, 1, MIT, 1.4, 1.6, 2, 1.35, 0.7);
    if (Math.hypot(o.x - x, o.z - z) < 1.3) {
      if (o.hittable && s.cd <= 0 && s.n < 2) {
        s.n++;
        s.cd = 1;
        if (hurt(o, s.f, 15, {x, z, push: 9, knock: 1, up: 6.5, sup: 1})) pop(o, s.n > 1 ? 'Return Empty!' : 'Side, side!', 'f');
        sfx('horn');
      } else if (o.st === 'dodge' && !o.a.got) {
        o.a.got = 1;
        o.stats.dodges++;
        pop(o, 'Miss!', 'q');
      }
    }
    if (out && s.r > 12.5) endSuper();
  } else {
    const LEN = 5, k = clamp(s.t / LEN, 0, 1), r = lerp(RING - 0.2, 1.15, k * k * (3 - 2 * k));
    gang.children.forEach((m, i) => {
      const u = clamp(s.t * 4 - i * 0.12, 0, 1) * clamp((LEN + 0.7 - s.t) * 4, 0, 1);
      m.scale.setScalar(Math.max(0.01, u * 1.12));
      m.position.y = Math.abs(Math.sin(s.t * 7 + i)) * 0.18;
      m.rotation.z = Math.sin(s.t * 6 + i * 2) * 0.1;
    });
    bubs.forEach((b, i) => {
      const a = (i / 12) * 6.283 + s.t * 0.35, q = 0.62 + 0.38 * (r / RING);
      b.position.set(Math.sin(a) * r, 1.15 + (i % 2) * 0.55 + Math.sin(s.t * 5 + i) * 0.08, Math.cos(a) * r);
      b.scale.set(2.35 * q, 1.08 * q, 1).multiplyScalar(clamp(s.t * 5, 0, 1));
    });
    zone.scale.setScalar(r);
    const d = Math.hypot(o.x, o.z), lim = r - 0.35;
    if (d > lim && s.t > 0.4 && !['held', 'ko'].includes(o.st)) {
      const g = Math.max(0, lim) / d;
      o.x = lerp(o.x, o.x * g, Math.min(1, dt * 9));
      o.z = lerp(o.z, o.z * g, Math.min(1, dt * 9));
      if (o.hittable && s.cd <= 0 && s.n < 3) {
        s.n++;
        s.cd = 0.75;
        if (hurt(o, s.f, 5, {x: o.x * 2, z: o.z * 2, push: 5, stun: 0.3, sup: 1})) pop(o, pick(['Tch tch!', 'Haww!', 'Arre arre!']));
      }
    }
    if (s.t > LEN) {
      bubs.forEach(b => b.visible && puff(b.position.x, 1.3, b.position.z, 3, ['#fffaf0', '#ffd9ea', '#ff4f9a'], 4, 3, 7, 0.9));
      sfx('pop');
      if (o.hittable && d < 1.9) {
        if (hurt(o, s.f, 12, {x: o.x - 0.01, z: o.z - 0.3, push: 6, knock: 1, up: 7.5, sup: 1})) pop(o, 'Log Kya Kahenge!', 'f');
      }
      endSuper();
    }
  }
}

/* ---------- computer fighter ---------- */
const LV = [
  {dmg: 0.6, spd: 0.82, think: [0.42, 0.75], aggr: 0.42, def: 0.12, sup: 0.25},
  {dmg: 0.85, spd: 0.95, think: [0.22, 0.45], aggr: 0.66, def: 0.36, sup: 0.5},
  {dmg: 1, spd: 1.05, think: [0.1, 0.24], aggr: 0.88, def: 0.66, sup: 0.9}
];
function think(f, dt) {
  const L = G.lv, A = f.ai, o = foe(f), dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d;
  A.t -= dt;
  // danger from the player's super
  if (sup && sup.f === o) {
    if (sup.id === 'anna' && f.free && f.dcd <= 0 && !A.sawAuto) {
      const near = Math.hypot(auto.position.x - f.x, auto.position.z - f.z) < 2.1;
      if (near) {
        A.sawAuto = 0.9;
        if (Math.random() < L.def) return attack(f, 'd');
      }
    }
    if (sup.threat && f.free && f.dcd <= 0 && !A.sawAuto) {
      A.sawAuto = 0.7;
      if (Math.random() < 0.15 + L.def) {
        const q = Math.random() < 0.5 ? 1 : -1;
        if (sup.id === 'gym' && d < 3.6) (f.mx = -nx), (f.mz = -nz);
        else if (sup.id !== 'delivery') (f.mx = -nz * q), (f.mz = nx * q);
        return attack(f, 'd');
      }
    }
    if (sup.id === 'gym' && sup.ph === 'spin' && d < 4.8 && Math.random() < 0.25 + L.def) {
      const e = Math.hypot(f.x, f.z) > RING - 1 ? 1 : 0;
      f.mx = -nx * (1 - e * 0.6) - nz * e;
      f.mz = -nz * (1 - e * 0.6) + nx * e;
      return;
    }
    if (sup.id === 'aunty' && Math.hypot(f.x, f.z) > 1.2 && Math.random() < 0.3 + L.def) {
      const r = Math.hypot(f.x, f.z);
      f.mx = -f.x / r;
      f.mz = -f.z / r;
      return;
    }
  }
  A.sawAuto = Math.max(0, (A.sawAuto || 0) - dt);
  if (o.st === 'atk' && o.t < 0.05 && !A.saw && d < 2.7) {
    A.saw = 1;
    if (f.free && Math.random() < L.def) {
      if (Math.random() < 0.45) {
        f.mx = -nz * (Math.random() < 0.5 ? 1 : -1);
        f.mz = nx * Math.sign(f.mx || 1);
        attack(f, 'd');
      } else {
        A.mx = -nx;
        A.mz = -nz;
        A.t = 0.4;
      }
    }
  }
  if (o.st !== 'atk') A.saw = 0;
  if (A.t <= 0) {
    A.t = rnd(...L.think);
    const side = Math.random() < 0.5 ? 1 : -1;
    if (f.sp >= 100 && !sup && f.free && Math.random() < L.sup) return attack(f, 's');
    if (!o.hittable && o.st !== 'dodge') {
      // give the fallen fighter room
      A.mx = -nx * 0.5 + nz * side * 0.6;
      A.mz = -nz * 0.5 - nx * side * 0.6;
    } else if (d < 1.95 && Math.random() < L.aggr) {
      const r = Math.random();
      A.mx = A.mz = 0;
      if (o.guard || (r > 0.82 && d < 1.6)) f.buf = {k: 'g', t: 0.2};
      else if (r > 0.6) f.buf = {k: 'k', t: 0.2};
      else {
        f.buf = {k: 'p', t: 0.2};
        A.more = Math.random() < L.aggr ? 2 : 1;
      }
    } else if (f.d.id === 'aunty' && d > 2.6 && d < 5 && Math.random() < L.aggr * 0.22) f.buf = {k: 'k', t: 0.2};
    else if (d > 1.7) {
      const s = Math.random() < 0.3 ? side * 0.7 : 0;
      A.mx = nx - nz * s;
      A.mz = nz + nx * s;
    } else {
      A.mx = -nx * 0.7 + nz * side * 0.7;
      A.mz = -nz * 0.7 - nx * side * 0.7;
    }
  }
  if (A.more > 0 && f.st === 'atk' && f.done && f.a.kind === 'p' && !f.buf) {
    A.more--;
    f.buf = {k: Math.random() < 0.25 ? 'k' : 'p', t: 0.3};
  }
  const l = Math.max(1, Math.hypot(A.mx, A.mz));
  const close = d < 1.25 && A.mx * nx + A.mz * nz > 0;
  f.mx = close ? 0 : A.mx / l;
  f.mz = close ? 0 : A.mz / l;
}

/* ---------- animation ---------- */
function animate(f, dt) {
  let p, k = 15;
  const w = Math.hypot(f.vx, f.vz);
  f.wk = (f.wk || 0) + dt * (2.5 + w * 2.6);
  if (f.st === 'atk') {
    p = f.t < f.a.w ? POSE[f.a.pw] : f.t < f.a.w + f.a.h + 0.07 ? POSE[f.a.ph] : REST;
    k = f.t < f.a.w ? 26 : f.t < f.a.w + f.a.h + 0.07 ? 46 : 14;
  } else if (f.st === 'throw') {
    p = f.t < 0.44 ? POSE.lift : f.t < 0.68 ? POSE.slam : REST;
    k = f.t < 0.44 ? 16 : 32;
  } else if (f.st === 'act') {
    p = POSE[f.a.pose];
    k = 17;
  } else if (f.st === 'flat') {
    p = POSE.down;
    k = 60;
  } else if (f.st === 'super') p = POSE[f.d.supPose];
  else if (f.st === 'hurt') {
    p = POSE.hurt;
    k = 34;
  } else if (f.st === 'block') {
    p = POSE.guard;
    k = 34;
  } else if (f.st === 'win') {
    const b = Math.sin(T * 8.5);
    p = {...POSE[f.d.winPose], y: 0.82 + Math.abs(b) * 0.08, hips: [0, b * 0.4, b * 0.1]};
  } else if (f.st === 'show') {
    p = {...POSE.stand, y: 0.85 + Math.sin(T * 2.4) * 0.012, head: [0, Math.sin(T * 0.9) * 0.16, Math.sin(T * 1.3) * 0.05], ...(f.t > 0.35 && f.t < 1.7 ? POSE[f.d.supPose] : {})};
  } else if (POSE[{ko: 'down', rise: ''}[f.st] ?? f.st]) p = POSE[f.st === 'ko' ? 'down' : f.st];
  else {
    const s = Math.sin(f.wk * 1.5), c = Math.cos(f.wk * 1.5), m = clamp(w / 4, 0, 1);
    const base = f.guard ? {...REST, ...POSE.guard} : REST;
    p = {
      ...base,
      lL: [base.lL[0] + s * 0.75 * m, 0, 0.1], lR: [base.lR[0] - s * 0.75 * m, 0, -0.12],
      sL: [base.sL[0] + Math.max(0, c) * 0.8 * m, 0, 0], sR: [base.sR[0] + Math.max(0, -c) * 0.8 * m, 0, 0],
      spine: [base.spine[0], base.spine[1] + s * 0.14 * m, Math.sin(T * 3) * 0.02],
      y: base.y + Math.sin(T * 5.5 + f.side) * 0.018 + Math.abs(s) * 0.05 * m
    };
  }
  applyPose(f.root, f.cur, p, k, dt);
  const b = f.b;
  b.cloth.rotation.x = lerp(b.cloth.rotation.x, clamp(0.12 + w * 0.11 + Math.sin(T * 6) * 0.05, -0.2, 1), Math.min(1, dt * 9));
  const bl = (T + f.side * 1.3) % 3.4 < 0.11 || ['hurt', 'air', 'down', 'ko', 'held', 'flat'].includes(f.st);
  b.eyes.scale.y = bl ? 0.18 : 1;
  f.sc += (f.base * f.big - f.sc) * Math.min(1, dt * 7);
  // papad mode: squash flat, then spring back with a wobble
  if (f.pan) {
    f.sq = Math.max(0.09, f.sq - dt * 14);
    f.sqv = 0;
  } else {
    f.sqv += ((1 - f.sq) * 260 - f.sqv * 13) * dt;
    f.sq += f.sqv * dt;
  }
  const wide = f.sc * clamp(1 + (1 - f.sq) * 0.42, 0.7, 1.5);
  f.root.scale.set(wide, f.sc * Math.max(0.06, f.sq), wide);
  f.root.position.set(f.x, f.y, f.z);
  f.root.rotation.y = f.yaw;
  f.root.visible = !f.hide && !(f.inv > 0 && f.free && mode === 'fight' && Math.sin(T * 42) > 0.45);
  f.root.userData.mat.emissive.set(f.flash > 0 ? '#ffffff' : '#000000');
  f.root.userData.mat.emissiveIntensity = f.flash > 0 ? 0.75 : 0;
  f.shadow.position.set(f.x, 0.022 + f.side * 0.002, f.z);
  f.shadow.scale.setScalar((f.sc / f.base) * clamp(1 - f.y * 0.2, 0.4, 1) * (['down', 'ko'].includes(f.st) ? 1.3 : 1));
  f.shadow.visible = !f.hide && (touch || f.y > 0.1 || mode === 'menu');
}

/* ---------- camera ---------- */
const cp = new THREE.Vector3(0, 9, 10), ct = new THREE.Vector3(), tp = new THREE.Vector3(), tt = new THREE.Vector3();
let snap = true;
function camera(dt, raw) {
  const land = W > HH, short = HH <= 480;
  let k = 5, ox = 0, oy = 0;
  if (mode === 'menu' && mstep === 'vs') {
    tt.set(0, 1.2, 0);
    tp.set(0, 1.5, land ? (short ? 7.4 : 8) : Math.max(8.4, 2.05 / (Math.tan((cam.fov * Math.PI) / 360) * cam.aspect)));
    oy = land ? 0.02 : -0.07;
  } else if (mode === 'menu') {
    tt.set(0, 1.02, 0);
    const z = land ? 6.6 : 8.7;
    tp.set(Math.sin(T * 0.25) * 0.35, 2.15, z);
    if (short) ox = 0.2;
    else if (wide()) {
      // laptop: big fighter on the left, card on the right
      const z2 = 6.1;
      tp.z = z2;
      ox = 0.5 - stageW() / 2;
      oy = 0.5 + (0.17 * 8.7) / z2 - 0.93;
    } else {
      const top = HH - sheetH - 34, z2 = 8.7 * Math.max(1, (0.4 * HH) / Math.max(120, top - 126));
      tp.z = z2;
      oy = 0.5 + (0.17 * 8.7) / z2 - top / HH;
    }
  } else if (cine) {
    const f = cine.f;
    tt.set(f.x, 1.35, f.z);
    tp.set(f.x + Math.sin(f.yaw) * 2.6 + 0.4, 2.3, f.z + 4.4);
    k = 11;
    oy = 0.13;
  } else {
    const [a, b] = G.f, mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, sepx = Math.abs(a.x - b.x), sepz = Math.abs(a.z - b.z);
    const tv = Math.tan((cam.fov * Math.PI) / 360), th = tv * cam.aspect;
    const act = sup ? 3.2 : 0;
    let d = Math.max((sepx / 2 + (short ? 2.3 : 1.1) + act * 0.45) / th, (sepz * 0.4 + 2.5 + act * 0.6) / tv, land ? 8.2 : 9);
    if (sup) d = Math.max(d, land ? 13 : 17.5);
    d = Math.min(d, land ? 14 : 21);
    if (mode === 'ko') {
      const f = G.ko;
      tt.set(f.x, 0.8, f.z);
      d = land ? 6.5 : 9;
      k = 3.5;
    } else if (sup) tt.set(mx * 0.45, 0.7, mz * 0.45);
    else tt.set(mx * 0.95, 0.7, mz * 0.95);
    const giant = sup && sup.id === 'baraati' && sup.ph !== 'out';
    if (giant) {
      tt.y = 2.2;
      tt.x = lerp(tt.x, sup.f.x, 0.5);
      d = land ? 16 : 21;
    }
    const e = giant ? 0.68 : land ? 0.8 : 0.9;
    tp.set(tt.x, tt.y + Math.sin(e) * d, tt.z + Math.cos(e) * d);
    oy = short ? -0.05 : land ? 0 : 0.045;
  }
  const f = snap ? 1 : 1 - Math.exp(-k * raw);
  snap = false;
  cp.lerp(tp, f);
  ct.lerp(tt, f);
  cam.position.copy(cp);
  shake = Math.max(0, shake - raw * 1.5);
  if (shake && !calm) {
    cam.position.x += Math.sin(T * 91) * shake * 0.3;
    cam.position.y += Math.sin(T * 77 + 1) * shake * 0.3;
  }
  cam.lookAt(ct);
  poster.visible = mode === 'menu' && mstep === 'me';
  if (poster.visible) {
    // placed in camera space, so it fills the stage on any screen
    const q = cp.z + 1.1, h = 2 * Math.tan((cam.fov * Math.PI) / 360) * q, w = h * cam.aspect;
    const tw = (short ? 0.36 : wide() ? Math.min(stageW() * 0.9, (0.4 * HH) / poster.userData.r / W) : land ? Math.min(0.62, (0.19 * HH) / poster.userData.r / W) : 0.95) * w;
    const sy = (short ? 44 : 62) / HH + (tw * poster.userData.r) / h / 2;
    poster.position.set(0, (0.5 - oy - sy) * h, -q);
    poster.scale.set(tw, tw * poster.userData.r, 1);
  }
  if (vsCard.visible) {
    const q = cp.z + 1.7, h = 2 * Math.tan((cam.fov * Math.PI) / 360) * q;
    vsCard.position.set(0, 0, -q);
    vsCard.scale.set(h * cam.aspect * 1.08, h * 1.5, 1);
  }
  cam.setViewOffset(W, HH, ox * W, oy * HH, W, HH);
}

/* ---------- input ---------- */
const keys = {}, stick = {x: 0, z: 0, id: null};
const press = k => {
  if (mode !== 'fight' || cine) return;
  const f = G.f[0];
  if (k === 's' && f.sp < 100) return;
  if (ON.on) tx({t: 'pr', k});
  const d = ON.host ? Math.min(0.12, ON.lat) : 0;
  if (d > 0.01) setTimeout(() => G && G.f[0] === f && (f.buf = {k, t: 0.26}), d * 1000);
  else f.buf = {k, t: 0.26};
};
for (const [id, k] of [['bp', 'p'], ['bk', 'k'], ['bg', 'g'], ['bd', 'd'], ['bs', 's']]) {
  const e = $(id), up = () => e.classList.remove('down');
  e.addEventListener('pointerdown', ev => {
    ev.preventDefault();
    e.classList.add('down');
    audio();
    press(k);
  });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(n, up);
}
{
  const z = $('stickzone'), s = $('stick'), nub = s.firstElementChild;
  let ox = 0, oy = 0;
  const move = e => {
    if (e.pointerId !== stick.id) return;
    let x = (e.clientX - ox) / 46, y = (e.clientY - oy) / 46;
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    stick.x = l < 0.16 ? 0 : x;
    stick.z = l < 0.16 ? 0 : y;
    nub.style.transform = `translate(${x * 40}px,${y * 40}px)`;
  };
  z.addEventListener('pointerdown', e => {
    e.preventDefault();
    audio();
    if (stick.id !== null) return;
    stick.id = e.pointerId;
    try {
      z.setPointerCapture(e.pointerId);
    } catch {}
    const r = s.getBoundingClientRect(), tx = parseFloat(s.dataset.x || 0), ty = parseFloat(s.dataset.y || 0);
    const hx = r.left + 62 - tx, hy = r.top + 62 - ty;
    ox = Math.max(e.clientX, 66);
    oy = Math.min(e.clientY, HH - 66);
    s.dataset.x = ox - hx;
    s.dataset.y = oy - hy;
    s.style.transform = `translate(${ox - hx}px,${oy - hy}px)`;
    move(e);
  });
  z.addEventListener('pointermove', move);
  const end = e => {
    if (e.pointerId !== stick.id) return;
    stick.id = null;
    stick.x = stick.z = 0;
    nub.style.transform = s.style.transform = '';
    s.dataset.x = s.dataset.y = 0;
  };
  z.addEventListener('pointerup', end);
  z.addEventListener('pointercancel', end);
}
const KEY = {KeyJ: 'p', KeyK: 'k', KeyI: 'g', KeyL: 's', Space: 'd', ShiftLeft: 'd'};
addEventListener('keydown', e => {
  if (e.repeat) return;
  keys[e.code] = 1;
  if (e.code === 'Escape' || e.code === 'KeyP') return mode === 'pause' ? resume() : pause();
  if (mode === 'menu') {
    if (!$('lobby').hidden) return;
    if (mstep !== 'vs' && e.code === 'ArrowLeft') show(-1);
    if (mstep !== 'vs' && e.code === 'ArrowRight') show(1);
    if (e.code === 'Enter' && document.activeElement === document.body) mstep === 'vs' ? !reel && startMatch() : toStep('vs');
    return;
  }
  if (KEY[e.code] && mode === 'fight') {
    e.preventDefault();
    audio();
    press(KEY[e.code]);
  }
});
addEventListener('keyup', e => (keys[e.code] = 0));
addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());

/* ---------- faces for HUD, rendered once from the 3D models ---------- */
const face = {};
function shootFaces() {
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
  s.add(new THREE.HemisphereLight('#fff', '#a86a8c', 2));
  const l = new THREE.DirectionalLight('#fff', 2.4);
  l.position.set(-2, 3, 4);
  s.add(l);
  ren.setPixelRatio(1);
  ren.setSize(256, 256, false);
  ren.setClearColor(0, 0);
  for (const id in FIGHTERS) {
    const r = model(id);
    r.rotation.y = 0.35;
    r.scale.setScalar(1);
    r.position.set(0, 0, 0);
    s.add(r);
    applyPose(r, newPose(), POSE.stand, 99, 1);
    c.position.set(0, 2.05, 3.75);
    c.lookAt(0, 1.86, 0);
    ren.render(s, c);
    face[id] = ren.domElement.toDataURL('image/png');
    s.remove(r);
  }
  // painted portraits replace the 3D snapshots wherever a face is shown (roster, HUD, cards)
  for (const id in FIGHTERS) {
    const im = new Image();
    im.onload = () => {
      face[id] = im.src;
      const b = document.querySelector(`#roster [data-id=${id}] img`);
      if (b) b.src = im.src;
    };
    im.src = `art/${id}-face.jpg`;
    new Image().src = `art/${id}.webp`; // warm the cache for the versus screen
  }
  resize();
}

/* ---------- flow ---------- */
const IDS = Object.keys(FIGHTERS);
let rival = 'aunty', beat = false;
let sel = 'anna', lvl = 1, tipT = 0, shown = null;
try {
  sel = FIGHTERS[localStorage.getItem('ak-f')] ? localStorage.getItem('ak-f') : 'anna';
  rival = FIGHTERS[localStorage.getItem('ak-r')] ? localStorage.getItem('ak-r') : 'aunty';
  lvl = clamp(parseInt(localStorage.getItem('ak-lv') ?? 0) || 0, 0, 2);
} catch {}
const save = () => {
  try {
    localStorage.setItem('ak-f', sel);
    localStorage.setItem('ak-r', rival);
    localStorage.setItem('ak-lv', lvl);
  } catch {}
};
function tip(t, s) {
  $('tip').textContent = t;
  $('tip').style.opacity = 1;
  tipT = s;
}
function big(t, ms) {
  const e = $('big');
  e.classList.remove('on');
  void e.offsetWidth;
  e.textContent = t;
  e.classList.add('on');
  big.t = ms / 1000;
}
let queue = [];
const later = (s, fn) => queue.push({t: s, fn});
function clearMatch() {
  queue = [];
  endSuper();
  shots.forEach(s => sc.remove(s.m));
  shots = [];
  clearLabels();
  $('big').classList.remove('on');
  $('combo').style.opacity = 0;
  $('tip').style.opacity = 0;
  if (G) G.f.forEach(f => f.dispose());
  G = null;
  dropMenu();
}
/* menu has two steps: pick yourself, then the VS card where a reel spins and picks your rival */
let sheetH = 330;
let mstep = 'me', reel = null, leaving = [], pair = null, drag = null;
function menu() {
  clearMatch();
  mode = 'menu';
  for (const i of ['hud', 'over', 'pause']) $(i).hidden = true;
  $('menu').hidden = false;
  snap = true;
  toStep('me');
}
function dropMenu() {
  leaving.forEach(f => f.dispose());
  leaving = [];
  if (pair) pair.forEach(f => f && f.dispose());
  if (reel) reel.f.forEach(f => f.dispose());
  pair = reel = null;
  if (shown) shown.dispose();
  shown = null;
  vsCard.visible = false;
}
function toStep(st) {
  dropMenu();
  mstep = st;
  music(st === 'vs');
  stage3d.forEach(o => (o.visible = st !== 'vs'));
  snap = true;
  const vs = st === 'vs';
  $('menu').dataset.step = st;
  $('bback').hidden = st === 'me';
  $('prev').hidden = $('next').hidden = $('pick').hidden = vs;
  $('vsui').hidden = !vs;
    $('msub').textContent = vs ? '' : 'Choose your fighter';
  if (vs) return showVs();
  show(0);
}
const cur = () => sel;
function show(dir, id) {
  let to = id || sel;
  if (dir) to = IDS[(IDS.indexOf(to) + dir + IDS.length) % IDS.length];
  if (id && !dir) dir = IDS.indexOf(id) > IDS.indexOf(cur()) ? 1 : -1;
  sel = to;
  if (rival === sel) rival = nextOf(sel);
  leaving = leaving.filter(f => (f.d.id === to ? (f.dispose(), false) : true));
  if (shown) {
    if (dir && shown.d.id !== to) {
      shown.tx = -dir * 4.6;
      leaving.push(shown);
    } else shown.dispose();
  }
  shown = new Fighter(to, 0);
  shown.x = dir ? dir * 4.2 : 0;
  shown.z = shown.tx = 0;
  shown.yaw = dir ? -dir * 1.4 : 0;
  shown.set('show');
  const d = shown.d;
  $('mname').textContent = d.name;
  fit($('mname'), $('pick').clientWidth - 44, HH <= 480 ? 38 : 60);
  $('mline').textContent = d.line;
  $('msup').children[1].textContent = d.sup;
  $('msup').children[2].textContent = d.supSub;
  $('bpick').textContent = 'Fight as ' + d.name;
  setSeg();
  sheetH = $('pick').offsetHeight;
  document.querySelectorAll('#roster button').forEach(b => b.setAttribute('aria-checked', b.dataset.id === to));
  save();
}
/* poster title: the word stands in the scene, behind the fighter's head */
const poster = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({transparent: true, fog: false, toneMapped: false}));
poster.visible = false;
cam.add(poster);
function paintPoster() {
  const c = document.createElement('canvas'), x = c.getContext('2d'), F = 300, TALL = 1.62;
  x.font = `${F}px Gajraj`;
  const word = 'AKHADA', w = x.measureText(word).width, pad = 46;
  c.width = Math.ceil(w + pad * 2);
  c.height = Math.ceil(F * 0.72 * TALL + pad * 2 + 34);
  x.font = `${F}px Gajraj`;
  x.lineJoin = 'round';
  const m = x.measureText(word), base = pad + m.actualBoundingBoxAscent * TALL;
  c.height = Math.ceil(base + pad + 34);
  x.font = `${F}px Gajraj`;
  x.lineJoin = 'round';
  const put = (dy, f) => {
    x.save();
    x.translate(pad, base + dy);
    x.scale(1, TALL);
    f();
    x.restore();
  };
  for (let i = 34; i >= 0; i -= 2) put(i, () => ((x.lineWidth = 34), (x.strokeStyle = '#2a1012'), x.strokeText(word, 0, 0)));
  for (let i = 20; i > 0; i -= 2) put(i, () => ((x.fillStyle = '#e0352e'), x.fillText(word, 0, 0)));
  const g = x.createLinearGradient(0, -m.actualBoundingBoxAscent, 0, 0);
  g.addColorStop(0, '#ffe27a');
  g.addColorStop(0.5, '#ffc531');
  g.addColorStop(0.5, '#ffab1c');
  g.addColorStop(1, '#ff9a14');
  put(0, () => ((x.fillStyle = g), x.fillText(word, 0, 0)));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  poster.material.map = t;
  poster.material.needsUpdate = true;
  poster.userData.r = c.height / c.width;
}
/* biggest size that still fits a box */
const ruler = document.createElement('canvas').getContext('2d');
function fit(el, w, max) {
  ruler.font = '100px Gajraj';
  const long = Math.max(...el.textContent.toUpperCase().split('\n').map(t => ruler.measureText(t).width));
  el.style.fontSize = Math.min(max, (w / long) * 100).toFixed(1) + 'px';
}
/* VS card: two painted halves behind two floating fighters */
const vsCv = document.createElement('canvas');
vsCv.width = vsCv.height = 1024;
const vsTx = new THREE.CanvasTexture(vsCv);
vsTx.colorSpace = THREE.SRGBColorSpace;
const vsCard = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: vsTx, fog: false, toneMapped: false}));
vsCard.visible = false;
cam.add(vsCard);
sc.add(cam);
function paintVs(a, b) {
  const x = vsCv.getContext('2d'), land = W > HH;
  const zig = [[560, -20], [505, 250], [560, 330], [470, 600], [535, 680], [450, 1044]];
  [[a, [[-20, -20], ...zig, [-20, 1044]], 0.26], [b, [[1044, -20], ...zig, [1044, 1044]], 0.74]].forEach(([c, pts, cx]) => {
    x.save();
    x.beginPath();
    pts.forEach(p => x.lineTo(...p));
    x.clip();
    const base = new THREE.Color(c), dk = base.clone().lerp(new THREE.Color('#4a1016'), 0.55), hex = q => '#' + q.getHexString();
    x.fillStyle = hex(dk);
    x.fillRect(0, 0, 1024, 1024);
    x.fillStyle = hex(base.clone().lerp(new THREE.Color('#4a1016'), 0.22));
    const oy = land ? 480 : 470;
    for (let i = 0; i < 14; i++) {
      const g = (i / 14) * 6.283;
      x.beginPath();
      x.moveTo(cx * 1024, oy);
      x.lineTo(cx * 1024 + Math.cos(g) * 1500, oy + Math.sin(g) * 1500);
      x.lineTo(cx * 1024 + Math.cos(g + 0.22) * 1500, oy + Math.sin(g + 0.22) * 1500);
      x.fill();
    }
    x.restore();
  });
  for (const [w, c] of [[34, '#2a1012'], [16, '#ffbe2b']]) {
    x.beginPath();
    zig.forEach(p => x.lineTo(...p));
    x.lineWidth = w;
    x.lineJoin = 'miter';
    x.strokeStyle = c;
    x.stroke();
  }
  vsTx.needsUpdate = true;
}
const setSeg = () => document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-checked', +b.dataset.d === lvl));
const GAP = 3.1; // space between fighters on the reel
function showVs() {
  const last = rival, pool = IDS.filter(i => i !== sel);
  rival = pick(pool.filter(i => i !== last)); // never the same rival twice in a row
  save();
  // shuffle, so the order on the reel gives nothing away
  for (let i = pool.length; i--; ) {
    const j = (Math.random() * (i + 1)) | 0;
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  pair = [new Fighter(sel, 0), null];
  Object.assign(pair[0], {x: -5, z: 0, yaw: 0.5});
  pair[0].set('show');
  reel = {
    f: pool.map(id => {
      const f = new Fighter(id, 1);
      f.set('show');
      f.t = 9;
      return f;
    }),
    t: 0,
    at: -1,
    len: calm ? 0.7 : 2.5,
    end: (calm ? 1 : 4) * pool.length + pool.indexOf(rival)
  };
  paintVs(pair[0].d.color, '#8a4a3c');
  vsCard.visible = true;
  pair[0].hide = true;
  $('pa').src = `art/${pair[0].d.id}.webp`;
  $('pb').removeAttribute('src');
  $('va').textContent = pair[0].d.name.replace(' ', '\n');
  fit($('va'), vsW(), vsMax());
  $('vb').textContent = '';
  $('vsui').className = '';
  void $('vsui').offsetWidth;
  $('vsui').className = 'in';
}
function stepReel(dt) {
  const R = reel, n = R.f.length;
  R.t = Math.min(R.len, R.t + dt);
  const u = R.t / R.len, pos = R.end * (1 - Math.pow(1 - u, 3.4)), at = Math.round(pos);
  R.f.forEach((f, i) => {
    let k = (((pos - i) % n) + n) % n;
    if (k > n / 2) k -= n;
    f.x = vsX();
    f.z = 0;
    f.y = 0.3 - k * GAP;
    f.yaw = -0.45;
    animate(f, dt);
    f.shadow.visible = false;
    f.hide = true;
  });
  if (at !== R.at) {
    R.at = at;
    $('vb').textContent = R.f[at % n].d.name;
    $('pb').src = `art/${R.f[at % n].d.id}.webp`;
    sfx('tick');
    if (u > 0.55) buzz(8);
  }
  if (u >= 1) land();
}
function land() {
  const w = reel.f.find(f => f.d.id === rival);
  reel.f.forEach(f => f !== w && f.dispose());
  reel = null;
  pair[1] = w;
  Object.assign(w, {x: vsX(), y: 0.3, t: 0, flash: 0.12});
  w.hide = true;
  $('pb').src = `art/${w.d.id}.webp`;
  paintVs(pair[0].d.color, w.d.color);
  $('vb').textContent = w.d.name.replace(' ', '\n');
  fit($('vb'), vsW(), vsMax());
  $('vsui').classList.add('hit');
  // enough time to read the card, then straight into the ring
  later(1.8, () => mode === 'menu' && pair && pair[1] === w && startMatch());
  sfx('big');
  sfx('ready');
  buzz(40);
  shake = 0.4;
}
/* laptop layout: matches the 900px rule in style.css */
const wide = () => W >= 900 && HH > 480 && W > HH, stageW = () => (W * 0.95 - 420) / W;
const vsW = () => W * (W > HH ? 0.2 : 0.43), vsMax = () => (W > HH ? HH * 0.18 : 84);
const vsX = () => (W > HH ? 1.75 : 1);
function stepMenu(dt) {
  if (pair) {
    if (reel) stepReel(dt);
    pair.forEach((f, i) => {
      if (!f) return;
      f.t += dt;
      f.flash = Math.max(0, (f.flash || 0) - dt);
      const tx = (i ? 1 : -1) * vsX();
      f.x += (tx - f.x) * Math.min(1, dt * 9);
      f.y = 0.3 + Math.sin(T * 2.1 + i * 2.2) * 0.13;
      f.yaw = (i ? -1 : 1) * (0.42 + Math.sin(T * 1.1 + i) * 0.12);
      animate(f, dt);
      f.shadow.visible = false;
    });
    return;
  }
  for (const f of [...leaving, shown]) {
    if (!f) continue;
    f.t += dt;
    const go = f === shown && drag ? drag.x : f.tx;
    f.x += (go - f.x) * Math.min(1, dt * (drag ? 22 : 9.5));
    f.y = f === shown && !drag ? Math.abs(Math.sin(clamp(Math.abs(f.x) / 4.2, 0, 1) * Math.PI * 2)) * 0.35 : 0;
    f.yaw += angd(f.yaw, f === shown ? f.d.turn || 0 : f.tx > 0 ? 1.3 : -1.3) * Math.min(1, dt * 7);
    animate(f, dt);
  }
  leaving = leaving.filter(f => (Math.abs(f.x - f.tx) < 0.35 ? (f.dispose(), false) : true));
}
const nextOf = (id, skip) => {
  let i = IDS.indexOf(id);
  do i = (i + 1) % IDS.length;
  while (IDS[i] === skip);
  return IDS[i];
};
function roster() {
  $('roster').replaceChildren(
    ...IDS.map(id => {
      const b = document.createElement('button'), m = document.createElement('img');
      b.dataset.id = id;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-label', FIGHTERS[id].name);
      b.style.setProperty('--fc', FIGHTERS[id].color);
      m.src = face[id];
      m.alt = '';
      b.append(m);
      onTap(b, () => {
        if (id === cur()) return;
        audio();
        sfx('ui');
        show(0, id);
      });
      return b;
    })
  );
}
function startMatch() {
  clearMatch();
  stage3d.forEach(o => (o.visible = true));
  music(true);
  audio();
  $('menu').hidden = $('over').hidden = $('pause').hidden = true;
  $('hud').hidden = false;
  G = {lv: LV[lvl], round: 1, time: 60, f: []};
  G.f = [new Fighter(sel, 0), new Fighter(rival, 1)];
  G.f.forEach((f, i) => {
    $('im' + i).src = face[f.d.id];
    $('im' + i).style.background = f.d.color;
    $('n' + i).textContent = f.d.name;
    $('w' + i).querySelectorAll('i').forEach(e => e.classList.remove('on'));
  });
  snap = true;
  mode = 'intro';
  hud(true);
  later(0.3, () => say(G.f[0], pick(G.f[0].d.intro), 1.4));
  later(1.5, () => say(G.f[1], pick(G.f[1].d.intro), 1.4));
  if (ON.on) {
    G.lv = {dmg: 1, spd: 1};
    $('n1').textContent = ON.peerName || G.f[1].d.name;
  }
  if (!ON.guest) later(2.8, round);
}
function round() {
  if (ON.host) tx({t: 'round', n: G.round});
  mode = 'intro';
  endSuper();
  clearLabels();
  G.time = 60;
  G.f.forEach(f => f.reset());
  hud(true);
  big('Round ' + G.round, 900);
  sfx('bell');
  later(1.1, () => {
    big('Shuru!', 650);
    sfx('crowd');
    arena.cheer(1);
    mode = 'fight';
    if (G.round === 1) tip(touch ? 'Walk back to block. Dodge goes through anything' : 'WASD to move. Walk back to block', 4.5);
  });
}
function knockout(f, by) {
  if (mode !== 'fight' || ON.guest) return;
  mode = 'ko';
  G.ko = f;
  slow = 1.1;
  sfx('crowd');
  endRound(by, f.hp <= 0 ? 'Chitt!' : 'Time up!');
}
function endRound(by, text) {
  if (ON.host) tx({t: 'end', by: by ? by.side : -1, text});
  big(text, 1500);
  sfx('bell');
  arena.cheer(1.4);
  G.f.forEach(f => (f.buf = null, f.mx = f.mz = 0));
  if (by) {
    by.wins++;
    $('w' + by.side).children[by.wins - 1].classList.add('on');
  }
  later(1.5, () => {
    endSuper();
    if (by) {
      by.set('win');
      by.yaw = 0;
      say(by, pick(by.d.win), 1.7);
      G.ko = by;
    }
  });
  later(3.5, () => {
    if (ON.guest) return; // the host moves the match on
    if (by && by.wins >= 2) return results(by);
    if (by || G.round < 3) G.round++;
    round();
  });
}
function results(w) {
  if (ON.host) tx({t: 'res', w: w.side});
  mode = 'over';
  const me = G.f[0], won = w === me;
  $('hud').hidden = true;
  $('oimg').src = face[w.d.id];
  beat = won;
  $('brematch').textContent = won ? 'Next rival' : 'Rematch';
  $('otitle').textContent = won ? 'You won!' : w.d.name + ' won';
  $('oline').textContent = won ? FIGHTERS[rival].name + ' is down.' : 'Chai first. Then rematch.';
  if (ON.on) {
    $('otitle').textContent = won ? 'You won!' : (ON.peerName || 'Your friend') + ' won';
    $('oline').textContent = won ? 'Send a screenshot to ' + (ON.peerName || 'them') + ' 😎' : 'Rematch. Settle it.';
    $('brematch').textContent = ON.host ? 'Rematch' : 'Host starts the rematch';
    $('brematch').disabled = !ON.host;
    $('bchange').textContent = 'Leave';
  } else {
    $('brematch').disabled = false;
    $('bchange').textContent = 'Change fighter';
  }
  $('o1').textContent = me.stats.hits;
  $('o2').textContent = me.stats.combo;
  $('o3').textContent = me.stats.dodges;
  $('over').hidden = false;
  clearLabels();
}
let was = 'fight';
function pause() {
  if (ON.on || !['fight', 'intro', 'ko'].includes(mode)) return;
  was = mode;
  mode = 'pause';
  const d = G.f[0].d, m = d.moves;
  $('moves').replaceChildren(
    ...[[m.p, 'Punch'], [m.p3, 'Punch ×3'], [m.k, 'Kick'], [m.g, 'Grab, beats block'], [d.sup, 'Super, when full']].map(([a, b]) => {
      const li = document.createElement('li'), x = document.createElement('b'), y = document.createElement('span');
      x.textContent = a;
      y.textContent = b;
      li.append(x, y);
      return li;
    })
  );
  $('pause').hidden = false;
  suspend(true);
}
function resume() {
  $('pause').hidden = true;
  mode = was;
  suspend(false);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause();
    suspend(true);
  } else if (mode !== 'pause') suspend(false);
});
function mute(t) {
  if (t) setMute(!snd.muted);
  $('bmute').innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/>${snd.muted ? '<path d="m17 9 5 6m0-6-5 6"/>' : '<path d="M17 8.500a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12"/>'}</svg>`;
  $('bmute').setAttribute('aria-label', snd.muted ? 'Turn sound on' : 'Turn sound off');
  $('bmute2').textContent = snd.muted ? 'Sound: off' : 'Sound: on';
}
const tap = (id, fn) => onTap($(id), () => (audio(), sfx('ui'), fn()));
tap('prev', () => show(-1));
tap('next', () => show(1));
tap('bpick', () => toStep('vs'));
tap('bback', () => toStep('me'));
/* swipe on the stage */
{
  const m = $('stage');
  m.addEventListener('pointerdown', e => {
    if (reel) reel.t = Math.max(reel.t, reel.len * 0.86); // tap to hurry the reel
    if (mstep === 'vs') return void (!reel && pair && pair[1].t > 0.5 && startMatch()); // or tap to skip
    drag = {id: e.pointerId, x0: e.clientX, x: shown.x, at: performance.now()};
    try {
      m.setPointerCapture(e.pointerId);
    } catch {}
  });
  m.addEventListener('pointermove', e => {
    if (drag && e.pointerId === drag.id) drag.x = ((e.clientX - drag.x0) / Math.min(W, HH)) * 3.2;
  });
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0, fast = performance.now() - drag.at < 350;
    drag = null;
    if (Math.abs(dx) > (fast ? 28 : W * 0.2)) {
      audio();
      sfx('ui');
      show(dx < 0 ? 1 : -1);
    }
  };
  m.addEventListener('pointerup', up);
  m.addEventListener('pointercancel', () => (drag = null));
}
tap('brematch', () => {
  save();
  if (ON.on) {
    if (!ON.host) return;
    tx({t: 'go', h: sel, g: rival});
    return startOnline(sel, rival);
  }
  if (!beat) return startMatch();
  menu();
  toStep('vs');
});
tap('bchange', () => (ON.on ? leaveOnline() : menu()));
tap('bquit', () => (suspend(false), menu()));
tap('bmute', () => mute(1));
tap('bmute2', () => mute(1));
onTap($('bpause'), pause);
onTap($('bresume'), resume);
document.querySelectorAll('.seg button').forEach(b =>
  onTap(b, () => {
    lvl = +b.dataset.d;
    sfx('ui');
    document.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-checked', x === b));
    save();
  })
);

/* ---------- HUD ---------- */
const hc = {};
const setS = (id, prop, v) => {
  if (hc[id + prop] !== v) $(id).style[prop] = hc[id + prop] = v;
};
function hud(force) {
  if (!G) return;
  if (force) for (const k in hc) delete hc[k];
  G.f.forEach((f, i) => {
    f.lag = f.lag > f.hp ? Math.max(f.hp, f.lag - 0.7) : f.hp;
    setS('h' + i, 'transform', `scaleX(${(f.hp / 100).toFixed(3)})`);
    setS('lg' + i, 'transform', `scaleX(${(f.lag / 100).toFixed(3)})`);
    setS('s' + i, 'transform', `scaleX(${(f.sp / 100).toFixed(2)})`);
    $('h' + i).classList.toggle('low', f.hp < 30);
    $('s' + i).parentNode.classList.toggle('full', f.sp >= 100);
  });
  const p = Math.round(G.f[0].sp);
  if (hc.p !== p) {
    hc.p = p;
    $('bs').style.setProperty('--f', p);
    $('bs').classList.toggle('full', p >= 100);
  }
  const t = Math.max(0, Math.ceil(G.time));
  if (hc.t !== t) $('time').textContent = hc.t = t;
}
// keep floating words below the health bars, pause button and combo counter
let hudY = 0;
addEventListener('resize', () => (hudY = 0));
function hudTop() {
  if (!hudY) {
    const r = $('bpause').getBoundingClientRect(), c = $('combo').getBoundingClientRect();
    hudY = r.bottom > 0 ? Math.max(104, r.bottom + 8, innerHeight > innerWidth ? c.bottom + 8 : 0) : 104;
  }
  return hudY;
}
function drawLabels(dt) {
  for (let i = labels.length; i--; ) {
    const l = labels[i];
    l.t += dt;
    if (l.t >= l.life) {
      l.e.remove();
      labels.splice(i, 1);
      continue;
    }
    l.at().project(cam);
    const k = Math.min(1, l.t * 9), s = l.say ? k : 1 + (1 - k) * 0.9;
    const x = clamp(((V.x + 1) / 2) * W, l.w / 2 + 8, W - l.w / 2 - 8), y = clamp(((1 - V.y) / 2) * HH - l.h - l.rise * Math.sqrt(l.t / l.life), hudTop(), HH - 40);
    l.e.style.transform = `translate(${(x - l.w / 2).toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(2)})${l.say ? '' : ' rotate(-5deg)'}`;
    l.e.style.opacity = Math.min(1, (l.life - l.t) * 5);
  }
}

/* ---------- main loop ---------- */
function sim(dt) {
  if (cine) {
    cine.t += dt;
    G.f.forEach(f => (f === cine.f ? animate(f, dt) : (f.root.visible = false)));
    if (cine.t > 1.25) beginSuper();
    return;
  }
  const [a, b] = G.f;
  if (mode === 'fight') {
    let x = stick.x + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), z = stick.z + (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    const l = Math.max(1, Math.hypot(x, z));
    if (!G.auto) {
      const [ix, iz] = netStick(x / l, z / l);
      a.mx = ix;
      a.mz = iz;
    } else think(a, dt);
    if (!ON.on) think(b, dt);
    if (cine) return;
    G.time -= dt;
    if (ON.guest) G.time = Math.max(0.01, G.time);
    else if (G.time <= 0) {
      G.time = 0;
      mode = 'ko';
      const w = Math.abs(a.hp - b.hp) < 0.5 ? null : a.hp > b.hp ? a : b;
      G.ko = w || a;
      endRound(w, w ? 'Time up!' : 'Draw!');
    }
  }
  G.f.forEach(f => stepFighter(f, dt));
  if (ON.on) netCorrect(b, dt);
  separate(a, b);
  stepShots(dt);
  if (mode === 'fight' || sup) stepSuper(dt);
  G.f.forEach(f => animate(f, dt));
}
function step(raw) {
  if (mode === 'pause') return;
  T += raw;
  for (const q of queue) q.t -= raw;
  const due = queue.filter(q => q.t <= 0);
  if (due.length) {
    queue = queue.filter(q => q.t > 0);
    due.forEach(q => q.fn());
  }
  let dt = raw;
  if (slow > 0) {
    slow -= raw;
    dt *= 0.32;
  }
  if (stop > 0) {
    stop -= raw;
    dt = 0;
  }
  if (G && mode !== 'menu') {
    if (dt) for (let l = dt; l > 1e-4 && G; l -= 1 / 60) sim(Math.min(l, 1 / 60));
    hud();
  } else if (mode === 'menu') {
    stepMenu(raw);
  }
  parts.forEach((q, i) => {
    if (q.l > 0) {
      q.l -= dt;
      q.v.y -= q.g * dt;
      q.p.addScaledVector(q.v, dt);
      if (q.p.y < 0.05) {
        q.p.y = 0.05;
        q.v.multiplyScalar(0.6);
      }
    }
    D.position.copy(q.p);
    D.scale.setScalar(q.l > 0 ? q.s * Math.min(1, (q.l / q.m) * 1.6) : 0.0001);
    D.updateMatrix();
    dust.setMatrixAt(i, D.matrix);
  });
  dust.instanceMatrix.needsUpdate = true;
  for (const s of stars)
    if (s.visible) {
      s.userData.t -= raw;
      s.scale.setScalar(s.userData.k * (1.15 - s.userData.t * 2.6));
      if (s.userData.t <= 0) s.visible = false;
    }
  if (big.t > 0 && (big.t -= raw) <= 0) $('big').classList.remove('on');
  if (tipT > 0 && (tipT -= raw) <= 0) $('tip').style.opacity = 0;
  netTick(raw);
  arena.update(T, raw);
  camera(dt, raw);
  drawLabels(raw);
}
let last = 0, slowF = 0, okF = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const raw = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  step(raw);
  if (mode !== 'pause') ren.render(sc, cam);
  // keep weak phones smooth: drop sharpness when frames run long
  if (mode === 'fight') {
    raw > 0.024 ? slowF++ : okF++;
    if (slowF + okF > 120) {
      if (slowF > 50 && PR > 0.8) {
        PR = Math.max(0.75, PR - 0.25);
        resize();
      }
      slowF = okF = 0;
    }
  }
}
/* ---------- online 1v1 ---------- */
const stickHist = [];
// host's own stick lags by the network delay, so both players' moves land equally late
function netStick(x, z) {
  if (!ON.host) return [x, z];
  const now = performance.now(), d = Math.min(0.12, ON.lat) * 1000;
  stickHist.push({t: now, x, z});
  while (stickHist.length > 2 && stickHist[1].t <= now - d) stickHist.shift();
  const h = stickHist[0];
  return h.t <= now - d ? [h.x, h.z] : [0, 0];
}
let lastMx = 9, lastMz = 9, mvT = 0, posT = 0, hpT = 0, pingT = 0;
// the other phone's fighter: driven by its stick + presses, nudged toward where it says it is
function netCorrect(f, dt) {
  const n = f.net;
  if (!n || ['air', 'held', 'throw', 'down', 'flat', 'ko', 'rise', 'spin', 'super', 'win'].includes(f.st) || sup) return;
  const age = Math.min(0.3, (performance.now() - n.at) / 1000 + ON.lat);
  const tx_ = n.x + n.vx * age, tz_ = n.z + n.vz * age, ex = tx_ - f.x, ez = tz_ - f.z, e = Math.hypot(ex, ez);
  if (e > 2.2) {
    f.x = tx_;
    f.z = tz_;
  } else {
    const k = Math.min(1, dt * 7);
    f.x += ex * k;
    f.z += ez * k;
  }
}
function netTick(raw) {
  if (!ON.on || !G || ON.net.mode === 'off') return;
  const now = performance.now();
  if (now - pingT > 2000) {
    pingT = now;
    tx({t: 'png', ts: now}, false);
  }
  if (now - ON.lastRx > 8000 && mode !== 'over') {
    ON.lastRx = now;
    big('Friend left', 1600);
    later(1.8, () => leaveOnline(true));
    return;
  }
  if (mode !== 'fight' && mode !== 'ko') return;
  const me = G.f[0];
  // my stick, in the host's frame, when it changes (and a heartbeat every 250ms)
  const [mx, mz] = RX(me.mx, me.mz);
  if (Math.abs(mx - lastMx) + Math.abs(mz - lastMz) > 0.12 || now - mvT > 250) {
    lastMx = mx;
    lastMz = mz;
    mvT = now;
    tx({t: 'mv', x: +mx.toFixed(2), z: +mz.toFixed(2)}, false);
  }
  // where I am, 15 times a second
  if (now - posT > 66) {
    posT = now;
    const [x, z] = RX(me.x, me.z), [vx, vz] = RX(me.vx, me.vz);
    tx({t: 'pos', x: +x.toFixed(2), z: +z.toFixed(2), vx: +vx.toFixed(2), vz: +vz.toFixed(2)}, false);
  }
  // host: health, super meters and the clock
  if (ON.host && now - hpT > 200) {
    hpT = now;
    tx({t: 'hp', h: G.f.map(f => +f.hp.toFixed(1)), s: G.f.map(f => Math.round(f.sp)), tm: +G.time.toFixed(1)}, false);
  }
}
function netMsg(m) {
  ON.lastRx = performance.now();
  const f = G && G.f;
  switch (m.t) {
    case 'joined':
      tx({t: 'pick', id: sel, name: myName()});
      lobbyDraw();
      break;
    case 'full':
      $('lst').textContent = 'This fight is full. Ask for a new link.';
      break;
    case 'nonet':
      $('lst').textContent = 'Could not connect. Check your internet and try again.';
      break;
    case 'bye':
      if (G && mode !== 'menu') {
        big('Friend left', 1600);
        later(1.8, () => leaveOnline(true));
      } else {
        ON.peerPick = null;
        ON.peerName = '';
        lobbyDraw();
      }
      break;
    case 'pick':
      ON.peerPick = m.id;
      ON.peerName = String(m.name || 'Friend').slice(0, 16);
      lobbyDraw();
      break;
    case 'go':
      if (ON.guest) startOnline(m.g, m.h);
      break;
    case 'png':
      tx({t: 'pong', ts: m.ts}, false);
      break;
    case 'pong':
      ON.lat = lerp(ON.lat, Math.min(0.4, (performance.now() - m.ts) / 2000), 0.4);
      break;
    case 'mv':
      if (f) [f[1].mx, f[1].mz] = RX(m.x, m.z);
      break;
    case 'pos':
      if (f) {
        const [x, z] = RX(m.x, m.z), [vx, vz] = RX(m.vx, m.vz);
        f[1].net = {x, z, vx, vz, at: performance.now()};
      }
      break;
    case 'pr':
      if (!f || mode !== 'fight') break;
      if (m.k === 's') {
        if (ON.host) f[1].buf = {k: 's', t: 0.6}; // host checks the meter and starts it
      } else f[1].buf = {k: m.k, t: 0.26};
      break;
    case 'sup':
      if (f && ON.guest && !sup) {
        ON.applying = true;
        startSuper(f[SIDE(m.s)]);
        if (sup) sup.seed = m.seed;
        ON.applying = false;
      }
      break;
    case 'hit':
      if (f && ON.guest) {
        const [x, z] = RX(m.o.x, m.o.z);
        ON.applying = true;
        hurt(f[SIDE(m.to)], f[SIDE(m.by)], m.dmg, {...m.o, x, z}, m.res);
        ON.applying = false;
      }
      break;
    case 'pop':
      if (f && ON.guest) pop0(f[SIDE(m.s)], m.text, m.cls);
      break;
    case 'grab':
      if (f && ON.guest) {
        const a = f[SIDE(m.by)], o = foe(a);
        a.set('throw');
        o.set('held');
        a.inv = 1;
        sfx('swing');
      }
      break;
    case 'flat':
      if (f && ON.guest) {
        const o = f[SIDE(m.to)];
        Object.assign(o, {vx: 0, vz: 0, vy: 0, y: 0, pan: true});
        o.set(o.hp <= 0 ? 'ko' : 'flat');
      }
      break;
    case 'hp':
      if (f && ON.guest) {
        m.h.forEach((v, i) => (f[SIDE(i)].hp = v));
        m.s.forEach((v, i) => (f[SIDE(i)].sp = v));
        G.time = m.tm;
      }
      break;
    case 'end':
      if (f && ON.guest && mode !== 'over') {
        mode = 'ko';
        const by = m.by < 0 ? null : f[SIDE(m.by)];
        G.ko = by ? foe(by) : f[0];
        slow = 1.1;
        endRound(by, m.text);
      }
      break;
    case 'round':
      if (f && ON.guest) {
        G.round = m.n;
        round();
      }
      break;
    case 'res':
      if (f && ON.guest) results(f[SIDE(m.w)]);
      break;
  }
}
/* ---------- lobby ---------- */
const myName = () => {
  try {
    return localStorage.getItem('ak-name') || '';
  } catch {
    return '';
  }
};
const roomCode = () => Array.from({length: 5}, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[(Math.random() * 31) | 0]).join('');
function lobbyDraw() {
  const slot = (i, id, name, sub) => {
    const e = $('ls' + i);
    const im = e.querySelector('img');
    if (id) im.src = face[id];
    im.style.visibility = id ? '' : 'hidden';
    e.querySelector('img').style.background = id ? FIGHTERS[id].color : '#fff0d21f';
    e.querySelector('b').textContent = name;
    e.querySelector('small').textContent = sub;
    e.classList.toggle('wait', !id);
  };
  const joined = !!(ON.net && ON.net.peer);
  slot(0, sel, myName() || 'You', FIGHTERS[sel].name);
  slot(1, joined ? ON.peerPick : null, joined ? ON.peerName || 'Friend' : 'Waiting…', joined && ON.peerPick ? FIGHTERS[ON.peerPick].name : 'not here yet');
  $('lroom').textContent = ON.room;
  document.querySelectorAll('#lroster button').forEach(b => {
    b.setAttribute('aria-checked', b.dataset.id === sel);
    b.disabled = b.dataset.id === ON.peerPick;
  });
  const same = joined && ON.peerPick === sel;
  $('lgo').hidden = !ON.host || !joined;
  $('lshare').className = joined ? 'alt' : 'go';
  $('lgo').disabled = !joined || !ON.peerPick || same;
  $('lgo').textContent = joined ? 'Start fight' : 'Waiting for friend';
  $('lshare').hidden = !ON.host || joined;
  $('lst').textContent = !ON.net || ON.net.mode === 'wait' && !joined
    ? ON.host
      ? 'Send the link. Your friend picks a fighter, then you start.'
      : 'Joining…'
    : same
      ? 'Same fighter! One of you pick another.'
      : ON.host
        ? 'Ready when you are.'
        : 'Pick your fighter. The host starts the fight.';
}
function lobbyRoster() {
  $('lroster').replaceChildren(
    ...IDS.map(id => {
      const b = document.createElement('button'), m = document.createElement('img');
      b.dataset.id = id;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-label', FIGHTERS[id].name);
      b.style.setProperty('--fc', FIGHTERS[id].color);
      m.src = face[id];
      m.alt = '';
      b.append(m);
      onTap(b, () => {
        if (b.disabled || id === sel) return;
        sfx('ui');
        sel = id;
        save();
        tx({t: 'pick', id: sel, name: myName()});
        lobbyDraw();
      });
      return b;
    })
  );
}
function openOnline(host, room) {
  audio();
  if (ON.net) ON.net.close();
  Object.assign(ON, {on: true, host, guest: !host, room: room || roomCode(), peerPick: null, peerName: '', lastRx: performance.now()});
  ON.net = makeNet(netMsg, () => lobbyDraw());
  if (host)
    try {
      history.replaceState(null, '', '?fight=' + ON.room + (/[?&]local=1/.test(location.search) ? '&local=1' : ''));
    } catch {}
  $('lname').value = myName();
  lobbyRoster();
  $('lobby').hidden = false;
  lobbyDraw();
  ON.net.open(ON.room, host);
}
function startOnline(mine, theirs) {
  sel = mine;
  rival = theirs;
  $('lobby').hidden = true;
  stickHist.length = 0;
  lastMx = lastMz = 9;
  ON.lastRx = performance.now();
  $('bpause').hidden = true;
  startMatch();
}
function leaveOnline(quiet) {
  if (ON.net) ON.net.close();
  Object.assign(ON, {on: false, host: false, guest: false, net: null, peerPick: null});
  $('lobby').hidden = true;
  $('bpause').hidden = false;
  try {
    history.replaceState(null, '', location.pathname);
  } catch {}
  if (!quiet || mode !== 'menu') menu();
}
tap('bfriend', () => openOnline(true));
tap('lbx', () => leaveOnline());
tap('lgo', () => {
  if (!ON.host || $('lgo').disabled) return;
  tx({t: 'go', h: sel, g: ON.peerPick});
  startOnline(sel, ON.peerPick);
});
tap('lshare', async () => {
  const url = location.origin + location.pathname + '?fight=' + ON.room;
  const text = 'Fight me in Akhada 🥊 ' + url;
  try {
    if (navigator.share) return await navigator.share({title: 'Akhada', text: 'Fight me in Akhada 🥊', url});
  } catch {
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    $('lst').textContent = 'Link copied. Send it to your friend.';
  } catch {
    $('lst').textContent = url;
  }
});
$('lname').addEventListener('input', e => {
  const v = e.target.value.slice(0, 16);
  try {
    localStorage.setItem('ak-name', v);
  } catch {}
  tx({t: 'pick', id: sel, name: v});
  $('ls0').querySelector('b').textContent = v || 'You';
});
setInterval(() => ON.on && ON.net && ON.net.peer && $('lobby').hidden === false && tx({t: 'pick', id: sel, name: myName()}), 3000);

async function boot() {
  try {
    await Promise.race([Promise.all([document.fonts.load('800 40px Mukta'), document.fonts.load('40px Gajraj')]), new Promise(r => setTimeout(r, 2500))]);
  } catch {}
  makeBubbles();
  paintPoster();
  shootFaces();
  roster();
  mute();
  menu();
  step(0.016);
  ren.compile(sc, cam);
  ren.render(sc, cam);
  $('load').classList.add('off');
  if (/[?&]local=1/.test(location.search)) window.AK = {ON, get G() { return G; }, get mode() { return mode; }, get sup() { return sup; }};
  lobbyRoster();
  {
    // Online friend mode is switched off for launch (not yet tested on real phones). Flip to true to bring it back.
    const ONLINE_ON = false;
    const m = ONLINE_ON && /[?&]fight=([A-Z0-9]{4,8})/i.exec(location.search);
    if (m) openOnline(false, m[1].toUpperCase());
  }
  if (location.hash === '#lab') window.LAB = {step, render: () => ren.render(sc, cam), startMatch, toStep, get G() { return G; }, get mode() { return mode; }, get sup() { return sup; }, FIGHTERS, set(a, b, l) { sel = a; rival = b; lvl = l; }, press, attack, ren};
  else requestAnimationFrame(loop);
}
boot();
