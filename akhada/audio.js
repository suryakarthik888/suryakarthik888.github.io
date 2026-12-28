/* Akhada (c) 2026 Surya Karthik. audio.js: every sound is generated in code */
let AC, master, mus, noise, eng;
export const snd = {muted: false};
let musicOn = false; // the fighter picker is quiet, music starts with the rival spin
try {
  snd.muted = localStorage.getItem('ak-mute') === '1';
} catch {}
export function audio() {
  if (AC) {
    if (AC.state === 'suspended') AC.resume();
    return;
  }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    return;
  }
  master = AC.createGain();
  master.gain.value = snd.muted ? 0 : 0.75;
  const c = AC.createDynamicsCompressor();
  master.connect(c);
  c.connect(AC.destination);
  mus = AC.createGain();
  mus.gain.value = musicOn ? 0.32 : 0;
  mus.connect(master);
  noise = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  dhol();
}
export function setMute(m) {
  snd.muted = m;
  try {
    localStorage.setItem('ak-mute', m ? '1' : '0');
  } catch {}
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.75, AC.currentTime, 0.02);
}
export function music(on) {
  if (on === musicOn) return;
  musicOn = on;
  if (!AC) return;
  const t = AC.currentTime;
  mus.gain.cancelScheduledValues(t);
  if (on) {
    step_ = 0; // always come in on the first beat
    next = t + 0.03;
    mus.gain.setTargetAtTime(0.32, t, 0.005);
  } else mus.gain.setTargetAtTime(0, t, 0.18);
}
export function suspend(p) {
  if (AC) p ? AC.suspend() : AC.resume();
}
const env = (g, t, a, v, d) => {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
};
function tone(t, f0, f1, d, v, type = 'sine', out = master) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
  env(g, t, 0.003, v, d);
  o.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + d + 0.05);
}
function hiss(t, f, q, d, v, type = 'bandpass', out = master, a = 0.002, f1) {
  const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noise;
  s.loop = true;
  b.type = type;
  b.frequency.setValueAtTime(f, t);
  if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + d);
  b.Q.value = q;
  env(g, t, a, v, d);
  s.connect(b);
  b.connect(g);
  g.connect(out);
  s.start(t, Math.random() * 0.5);
  s.stop(t + a + d + 0.05);
}
/* ---------- music ----------
   fight: dhol loop at 124 bpm
   build: super card is up. Beat pulls away, snare roll and riser climb
   drop:  super is running. 136 bpm, four on the floor, offbeat bass, claps, and a riff for that fighter */
const LO = ['x..x..x...x.x...', 'x..x..x...x.x.xx'], HI = ['..x.xx.xx.x..xx.', '..x.xx.xx.xx.xxx'], HYPE = ['x.xxx.xxx.xxx.xx', 'x.xxx.xxxxxxxxxx'];
// two bars each, semitones above the root, '.' is a rest
const n_ = null;
const RIFF = {
  anna: {root: 220, w: 'square', n: [0, n_, 0, 3, n_, 0, 5, n_, 7, n_, 5, 3, n_, 5, 3, 0, 0, n_, 0, 3, n_, 0, 5, n_, 10, n_, 7, 5, 3, 5, 3, n_]},
  aunty: {root: 196, w: 'sawtooth', n: [0, 1, 4, 1, 0, n_, 7, n_, 8, 7, 4, 1, 0, n_, n_, n_, 0, 1, 4, 5, 7, n_, 8, n_, 10, 8, 7, 5, 4, 1, 0, n_]},
  gym: {root: 147, w: 'sawtooth', n: [0, n_, 0, 0, n_, 0, n_, 3, n_, 0, 0, n_, 6, 5, 3, n_, 0, n_, 0, 0, n_, 0, n_, 3, n_, 7, 6, n_, 5, 3, 0, n_]},
  delivery: {root: 262, w: 'square', n: [0, 4, 7, 12, 7, 4, 0, 4, 2, 5, 9, 14, 9, 5, 2, 5, 4, 7, 11, 16, 11, 7, 4, 7, 5, 9, 12, 17, 16, 14, 12, 7]},
  dadi: {root: 247, w: 'triangle', n: [0, n_, 2, 4, n_, 7, n_, 4, 9, n_, 7, 4, 2, n_, 0, n_, 0, n_, 2, 4, n_, 7, n_, 9, 12, n_, 9, 7, 4, 2, 0, n_]},
  baraati: {root: 294, w: 'sawtooth', n: [12, 12, 10, 12, n_, 7, 10, 12, n_, 12, 14, 12, 10, 7, 5, 7, 12, 12, 10, 12, n_, 7, 10, 12, 15, 14, 12, 10, 7, 5, 7, n_]}
};
let mode = 'fight', who = 'anna', bus, step_ = 0, next = 0, t0 = 0;
function synth(t, f, d, v, type, cut, out) {
  const g = AC.createGain(), l = AC.createBiquadFilter();
  l.type = 'lowpass';
  l.Q.value = 5;
  l.frequency.setValueAtTime(cut, t);
  l.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.3), t + d);
  env(g, t, 0.004, v, d);
  for (const c of [-6, 6]) {
    const o = AC.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = c;
    o.connect(l);
    o.start(t);
    o.stop(t + d + 0.05);
  }
  l.connect(g);
  g.connect(out);
}
export function hype(m, id) {
  if (!AC || (m === mode && m === 'fight')) return;
  const t = AC.currentTime, was = mode;
  mode = m;
  if (id) who = id;
  // fresh bus per section, so notes already queued in the old one stop right on the change
  const old = bus;
  old.gain.cancelScheduledValues(t);
  old.gain.setTargetAtTime(0, t, m === 'fight' ? 0.05 : 0.012);
  setTimeout(() => old.disconnect(), 700);
  bus = AC.createGain();
  bus.gain.value = m === 'drop' ? 1.3 : 1;
  bus.connect(mus);
  step_ = 0;
  t0 = t;
  next = t + 0.02;
  if (m === 'build') {
    hiss(t, 300, 1.5, 1.2, 0.9, 'bandpass', bus, 0.95, 7000);
    tone(t, 110, 880, 1.22, 0.3, 'sawtooth', bus);
  } else if (m === 'drop') {
    tone(t + 0.02, 130, 30, 0.9, 1.3, 'sine', bus);
    hiss(t + 0.02, 5200, 0.4, 1.3, 0.8, 'highpass', bus);
  } else if (was === 'drop') hiss(t + 0.02, 6000, 0.4, 0.9, 0.5, 'highpass', bus);
}
function playStep(t, st) {
  const s = step_ % 16, bar = step_ >> 4, o = bus;
  if (mode === 'build') {
    // snare roll, doubles in the second half, pitch and level climb
    const u = Math.min(1, (t - t0) / 1.25), hit = q => {
      hiss(q, 1100 + u * 2200, 1, 0.06, 0.25 + u * 0.65, 'bandpass', o);
      tone(q, 190 + u * 220, 150 + u * 180, 0.05, 0.2 + u * 0.3, 'triangle', o);
    };
    hit(t);
    if (u > 0.5) hit(t + st / 2);
    return;
  }
  const hot = mode === 'drop', b = bar % 4 === 3 ? 1 : 0, at = t + (s % 2 ? st * 0.14 : 0);
  if (LO[b][s] === 'x' && !(hot && s % 4)) {
    tone(at, 150, 62, 0.24, 0.9, 'sine', o);
    hiss(at, 300, 1, 0.04, 0.3, 'lowpass', o);
  }
  if ((hot ? HYPE[bar % 2] : HI[b])[s] === 'x') {
    tone(at, 540, 410, 0.05, 0.28, 'triangle', o);
    hiss(at, 2600, 1.4, 0.045, 0.4, 'bandpass', o);
  }
  if (s % 4 === 2) hiss(at, 8200, 2, 0.03, hot ? 0.4 : 0.13, 'bandpass', o);
  if (!hot) return;
  const R = RIFF[who] || RIFF.anna, note = R.n[step_ % 32], low = R.root / (R.root > 160 ? 4 : 2);
  if (s % 4 === 0) {
    tone(t, 190, 44, 0.22, 1.25, 'sine', o);
    hiss(t, 3500, 1, 0.012, 0.4, 'bandpass', o);
  } else synth(t, s % 4 === 2 ? low * 2 : low, st * 0.85, s % 4 === 2 ? 0.55 : 0.3, 'sawtooth', 900, o);
  if (s === 4 || s === 12) for (const q of [0, 0.012, 0.024]) hiss(t + q, 1500, 0.9, 0.11, 0.42, 'bandpass', o);
  if (note !== n_) synth(t, R.root * Math.pow(2, note / 12), st * 1.25, 0.26, R.w, 3600, o);
}
function dhol() {
  bus = AC.createGain();
  bus.connect(mus);
  next = AC.currentTime + 0.1;
  setInterval(() => {
    if (AC.state !== 'running') return;
    if (next < AC.currentTime) next = AC.currentTime + 0.03;
    while (next < AC.currentTime + 0.25) {
      const st = 60 / (mode === 'drop' ? 136 : 124) / 4;
      playStep(next, st);
      next += st;
      step_++;
    }
  }, 60);
}
export function sfx(n) {
  if (!AC || AC.state !== 'running') return;
  const t = AC.currentTime;
  if (n === 'swing') hiss(t, 700, 1.2, 0.13, 0.28, 'bandpass', master, 0.03, 2200);
  else if (n === 'hit') {
    tone(t, 210, 70, 0.12, 0.8);
    hiss(t, 1500, 0.8, 0.07, 0.6);
  } else if (n === 'big') {
    tone(t, 170, 38, 0.34, 1.1);
    hiss(t, 900, 0.6, 0.18, 0.85);
    hiss(t, 3200, 1, 0.05, 0.5);
  } else if (n === 'block') {
    tone(t, 420, 300, 0.07, 0.4, 'triangle');
    hiss(t, 2400, 3, 0.05, 0.3);
  } else if (n === 'thud') {
    tone(t, 100, 34, 0.26, 0.9);
    hiss(t, 260, 0.6, 0.2, 0.5, 'lowpass');
  } else if (n === 'dodge') hiss(t, 1800, 0.8, 0.2, 0.25, 'bandpass', master, 0.04, 500);
  else if (n === 'tick') {
    tone(t, 1150, 760, 0.035, 0.22, 'square');
    hiss(t, 3200, 2, 0.02, 0.16);
  } else if (n === 'ui') tone(t, 620, 880, 0.07, 0.22, 'triangle');
  else if (n === 'ready') [523, 659, 784].forEach((f, i) => tone(t + i * 0.07, f, f, 0.16, 0.22, 'triangle'));
  else if (n === 'pop') tone(t, 380, 900, 0.09, 0.3);
  else if (n === 'horn') for (const q of [0, 0.2, 0.33]) for (const f of [392, 494]) tone(t + q, f, f * 0.985, q ? 0.1 : 0.15, 0.2, 'square');
  else if (n === 'whoosh') hiss(t, 260, 1.4, 0.22, 0.5, 'bandpass', master, 0.06, 900);
  else if (n === 'tape') hiss(t, 2600, 2.5, 0.15, 0.42, 'bandpass', master, 0.02, 5200);
  else if (n === 'splat') {
    tone(t, 300, 45, 0.2, 0.9);
    hiss(t, 700, 1.2, 0.16, 0.8, 'lowpass');
  } else if (n === 'boing') {
    tone(t, 130, 520, 0.2, 0.5, 'triangle');
    tone(t + 0.16, 480, 240, 0.18, 0.3, 'triangle');
  } else if (n === 'grow') [130, 165, 196, 262, 330].forEach((f, i) => tone(t + i * 0.1, f, f * 1.25, 0.16, 0.35, 'square'));
  else if (n === 'shrink') [330, 262, 196, 131].forEach((f, i) => tone(t + i * 0.09, f, f * 0.75, 0.14, 0.32, 'square'));
  else if (n === 'bell') for (const [f, v] of [[880, 0.4], [1320, 0.22], [2217, 0.14]]) tone(t, f, f * 0.998, 1.1, v);
  else if (n === 'crowd') {
    hiss(t, 620, 0.8, 1.1, 0.5, 'bandpass', master, 0.12, 900);
    hiss(t, 1500, 1, 0.9, 0.22, 'bandpass', master, 0.16);
  } else if (n === 'super') {
    tone(t, 90, 420, 0.55, 0.5, 'sawtooth');
    hiss(t, 400, 0.7, 0.6, 0.4, 'bandpass', master, 0.3, 4000);
  }
}
/* two-stroke auto engine while the super runs */
export function engine(on) {
  if (!AC) return;
  if (on && !eng) {
    const o = AC.createOscillator(), l = AC.createOscillator(), lg = AC.createGain(), g = AC.createGain(), f = AC.createBiquadFilter();
    o.type = 'sawtooth';
    o.frequency.value = 88;
    l.type = 'square';
    l.frequency.value = 23;
    lg.gain.value = 26;
    l.connect(lg);
    lg.connect(o.frequency);
    f.type = 'lowpass';
    f.frequency.value = 850;
    g.gain.value = 0;
    g.gain.setTargetAtTime(0.32, AC.currentTime, 0.15);
    o.connect(f);
    f.connect(g);
    g.connect(master);
    o.start();
    l.start();
    eng = {o, l, g};
  } else if (!on && eng) {
    const e = eng;
    eng = null;
    e.g.gain.setTargetAtTime(0, AC.currentTime, 0.15);
    e.o.stop(AC.currentTime + 0.9);
    e.l.stop(AC.currentTime + 0.9);
  }
}
