/* 09-audio-music.js — Engine, tyre squeal/scratch, crowd, whistle, punk rock BGM */
/* ---------- audio ---------- */
let AC = null,
  muted = false,
  eng,
  engG,
  eng2,
  lp,
  scrG,
  musG,
  sqO,
  sqO2,
  sqG,
  scG,
  scL1,
  scL2;
function audio() {
  if (AC) return;
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    return;
  }
  const master = AC.createGain();
  master.gain.value = muted ? 0 : 0.8;
  master.connect(AC.destination);
  AC.master = master;
  lp = AC.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 900;
  engG = AC.createGain();
  engG.gain.value = 0;
  lp.connect(engG);
  engG.connect(master);
  eng = AC.createOscillator();
  eng.type = 'sawtooth';
  eng2 = AC.createOscillator();
  eng2.type = 'square';
  const g2 = AC.createGain();
  g2.gain.value = 0.35;
  eng.connect(lp);
  eng2.connect(g2);
  g2.connect(lp);
  eng.start();
  eng2.start();
  const nb = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate),
    d = nb.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  AC.noise = nb;
  const ns = AC.createBufferSource();
  ns.buffer = nb;
  ns.loop = true;
  const bp = AC.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 2300;
  bp.Q.value = 3;
  scrG = AC.createGain();
  scrG.gain.value = 0;
  ns.connect(bp);
  bp.connect(scrG);
  scrG.connect(master);
  ns.start();
  sqO = AC.createOscillator();
  sqO.type = 'sawtooth';
  sqO.frequency.value = 850;
  sqO2 = AC.createOscillator();
  sqO2.type = 'triangle';
  sqO2.frequency.value = 1700;
  const sqBP = AC.createBiquadFilter();
  sqBP.type = 'bandpass';
  sqBP.frequency.value = 900;
  sqBP.Q.value = 4;
  AC.sqBP = sqBP;
  const g2b = AC.createGain();
  g2b.gain.value = 0.35;
  const grain = AC.createGain();
  grain.gain.value = 0.75;
  const lfo = AC.createOscillator();
  lfo.type = 'square';
  lfo.frequency.value = 41;
  const lfoG = AC.createGain();
  lfoG.gain.value = 0.25;
  lfo.connect(lfoG);
  lfoG.connect(grain.gain);
  lfo.start();
  const jit = AC.createOscillator();
  jit.frequency.value = 6.3;
  const jitG = AC.createGain();
  jitG.gain.value = 22;
  jit.connect(jitG);
  jitG.connect(sqO.frequency);
  jit.start();
  /* rubber scratch: gritty stick-slip scrub layered under the squeal */
  {
    const sn = AC.createBufferSource();
    sn.buffer = nb;
    sn.loop = true;
    sn.playbackRate.value = 0.83;
    const hp = AC.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 380;
    const pk = AC.createBiquadFilter();
    pk.type = 'peaking';
    pk.frequency.value = 1100;
    pk.Q.value = 1.2;
    pk.gain.value = 9;
    const lp2 = AC.createBiquadFilter();
    lp2.type = 'lowpass';
    lp2.frequency.value = 3400;
    const chat = AC.createGain();
    chat.gain.value = 0.45;
    scL1 = AC.createOscillator();
    scL1.type = 'square';
    scL1.frequency.value = 17;
    const l1g = AC.createGain();
    l1g.gain.value = 0.3;
    scL1.connect(l1g);
    l1g.connect(chat.gain);
    scL1.start();
    scL2 = AC.createOscillator();
    scL2.type = 'sawtooth';
    scL2.frequency.value = 29;
    const l2g = AC.createGain();
    l2g.gain.value = 0.22;
    scL2.connect(l2g);
    l2g.connect(chat.gain);
    scL2.start();
    scG = AC.createGain();
    scG.gain.value = 0;
    sn.connect(hp);
    hp.connect(pk);
    pk.connect(lp2);
    lp2.connect(chat);
    chat.connect(scG);
    scG.connect(master);
    sn.start();
  }
  {
    const cs = AC.createBufferSource();
    cs.buffer = nb;
    cs.loop = true;
    const b1 = AC.createBiquadFilter();
    b1.type = 'bandpass';
    b1.frequency.value = 600;
    b1.Q.value = 0.7;
    const b2 = AC.createBiquadFilter();
    b2.type = 'bandpass';
    b2.frequency.value = 1400;
    b2.Q.value = 1;
    const am = AC.createGain();
    am.gain.value = 0.7;
    const l1 = AC.createOscillator();
    l1.frequency.value = 0.7;
    const lg1 = AC.createGain();
    lg1.gain.value = 0.2;
    l1.connect(lg1);
    lg1.connect(am.gain);
    l1.start();
    const l2 = AC.createOscillator();
    l2.frequency.value = 2.3;
    const lg2 = AC.createGain();
    lg2.gain.value = 0.12;
    l2.connect(lg2);
    lg2.connect(am.gain);
    l2.start();
    AC.crowdG = AC.createGain();
    AC.crowdG.gain.value = 0;
    cs.connect(b1);
    cs.connect(b2);
    b1.connect(am);
    b2.connect(am);
    am.connect(AC.crowdG);
    AC.crowdG.connect(master);
    cs.start();
  }
  sqG = AC.createGain();
  sqG.gain.value = 0;
  sqO.connect(sqBP);
  sqO2.connect(g2b);
  g2b.connect(sqBP);
  sqBP.connect(grain);
  grain.connect(sqG);
  sqG.connect(master);
  sqO.start();
  sqO2.start();
  musG = AC.createGain();
  musG.gain.value = SAVE.nomusic ? 0 : 0.3;
  musG.connect(master);
  startMusic();
}
function startMusic() {
  const sr = AC.sampleRate,
    bpm = 176;
  let step = 0,
    next = AC.currentTime + 0.2;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  /* plucked strings (Karplus-Strong), pre-rendered once per chord */
  const string = (out, f, off, decay, bright) => {
    const P = Math.max(2, Math.round(sr / f)),
      ring = new Float32Array(P);
    let lp = 0;
    for (let i = 0; i < P; i++) {
      lp = lp * (1 - bright) + (Math.random() * 2 - 1) * bright;
      ring[i] = lp;
    }
    let k = 0;
    for (let i = off; i < out.length; i++) {
      const a = ring[k],
        b = ring[(k + 1) % P];
      ring[k] = (a + b) * 0.5 * decay;
      out[i] += a;
      k = (k + 1) % P;
    }
  };
  const chordBuf = (root, dur, decay, muted) => {
    const len = Math.floor(sr * dur),
      d = new Float32Array(len);
    [0, 7, 12].forEach((iv, j) => string(d, mtof(root + iv), Math.floor(j * 0.006 * sr), decay, muted ? 0.35 : 0.75));
    let mx = 0;
    for (let i = 0; i < len; i++) mx = Math.max(mx, Math.abs(d[i]));
    for (let i = 0; i < len; i++) {
      const env = muted ? Math.exp((-i / len) * 5) : Math.min(1, (len - i) / (sr * 0.05));
      d[i] = (d[i] / mx) * env;
    }
    const bf = AC.createBuffer(1, len, sr);
    bf.copyToChannel(d, 0);
    return bf;
  };
  const bassBuf = root => {
    const len = Math.floor(sr * 0.3),
      d = new Float32Array(len);
    string(d, mtof(root - 12), 0, 0.995, 0.5);
    let mx = 0;
    for (let i = 0; i < len; i++) mx = Math.max(mx, Math.abs(d[i]));
    for (let i = 0; i < len; i++) d[i] = (d[i] / mx) * Math.min(1, (len - i) / (sr * 0.03));
    const bf = AC.createBuffer(1, len, sr);
    bf.copyToChannel(d, 0);
    return bf;
  };
  const PROG = [40, 47, 49, 45],
    B = {};
  PROG.forEach(r => {
    B[r] = {m: chordBuf(r, 0.2, 0.985, true), o: chordBuf(r, 1.1, 0.997, false), b: bassBuf(r)};
  });
  /* amp: drive -> cab, doubled and panned wide */
  const curve = new Float32Array(2048);
  for (let i = 0; i < 2048; i++) {
    const x = i / 1023.5 - 1;
    curve[i] = Math.tanh(x * 9);
  }
  const amp = pan => {
    const inG = AC.createGain();
    inG.gain.value = 2.2;
    const hp = AC.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 95;
    const sh = AC.createWaveShaper();
    sh.curve = curve;
    sh.oversample = '4x';
    const scoop = AC.createBiquadFilter();
    scoop.type = 'peaking';
    scoop.frequency.value = 700;
    scoop.gain.value = -4;
    scoop.Q.value = 0.8;
    const pres = AC.createBiquadFilter();
    pres.type = 'peaking';
    pres.frequency.value = 2400;
    pres.gain.value = 3;
    const cab = AC.createBiquadFilter();
    cab.type = 'lowpass';
    cab.frequency.value = 4800;
    cab.Q.value = 0.6;
    const out = AC.createGain();
    out.gain.value = 0.16;
    const pn = AC.createStereoPanner ? AC.createStereoPanner() : null;
    inG.connect(hp);
    hp.connect(sh);
    sh.connect(scoop);
    scoop.connect(pres);
    pres.connect(cab);
    cab.connect(out);
    if (pn) {
      pn.pan.value = pan;
      out.connect(pn);
      pn.connect(musG);
    } else out.connect(musG);
    return inG;
  };
  const L = amp(-0.65),
    Rr = amp(0.65);
  const play = (buf, t, dest, rate = 1, vol = 1) => {
    const s = AC.createBufferSource();
    s.buffer = buf;
    s.playbackRate.value = rate;
    const g = AC.createGain();
    g.gain.value = vol;
    s.connect(g);
    g.connect(dest);
    s.start(t);
  };
  const gtr = (root, t, open) => {
    const b = open ? B[root].o : B[root].m;
    play(b, t, L, 1, 1);
    play(b, t + 0.011, Rr, 1.002, 1);
  };
  const bassBus = AC.createBiquadFilter();
  bassBus.type = 'lowpass';
  bassBus.frequency.value = 700;
  const bg = AC.createGain();
  bg.gain.value = 0.5;
  bassBus.connect(bg);
  bg.connect(musG);
  /* drum kit on its own punchy bus */
  const dc = AC.createDynamicsCompressor();
  dc.threshold.value = -14;
  dc.ratio.value = 4;
  dc.attack.value = 0.003;
  dc.release.value = 0.12;
  const dB = AC.createGain();
  dB.gain.value = 1.25;
  dc.connect(dB);
  dB.connect(musG);
  const osc = (t, f0, f1, dur, vol, type = 'sine') => {
    const o = AC.createOscillator(),
      g = AC.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.6);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(dc);
    o.start(t);
    o.stop(t + dur + 0.02);
  };
  const nz = (t, type, f, q, vol, len, dest = dc) => {
    const s = AC.createBufferSource();
    s.buffer = AC.noise;
    const bf = AC.createBiquadFilter();
    bf.type = type;
    bf.frequency.value = f;
    bf.Q.value = q;
    const g = AC.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(bf);
    bf.connect(g);
    g.connect(dest);
    s.start(t, Math.random());
    s.stop(t + len);
  };
  const kc = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) {
    const x = i / 511.5 - 1;
    kc[i] = Math.tanh(x * 2.6);
  }
  const ksh = AC.createWaveShaper();
  ksh.curve = kc;
  const klp = AC.createBiquadFilter();
  klp.type = 'lowpass';
  klp.frequency.value = 1800;
  const kG = AC.createGain();
  kG.gain.value = 1.1;
  ksh.connect(klp);
  klp.connect(kG);
  kG.connect(dc);
  const kick = (t, v = 1, root = 40) => {
    const o = AC.createOscillator(),
      g = AC.createGain();
    o.frequency.setValueAtTime(118, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.05);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.4);
    g.gain.setValueAtTime(1.5 * v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    o.connect(g);
    g.connect(ksh);
    o.start(t);
    o.stop(t + 0.47);
    nz(t, 'bandpass', 2600, 1.2, 0.22 * v, 0.01);
    const b = AC.createOscillator(),
      bg2 = AC.createGain(),
      bl = AC.createBiquadFilter();
    b.type = 'sawtooth';
    b.frequency.value = mtof(root - 24);
    bl.type = 'lowpass';
    bl.frequency.value = 160;
    bg2.gain.setValueAtTime(0.55 * v, t);
    bg2.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    b.connect(bl);
    bl.connect(bg2);
    bg2.connect(musG);
    b.start(t);
    b.stop(t + 0.34);
  };
  const snare = (t, v = 1) => {
    nz(t, 'bandpass', 1800, 0.6, 0.9 * v, 0.2);
    nz(t, 'highpass', 5000, 0.5, 0.35 * v, 0.12);
    osc(t, 250, 180, 0.1, 0.45 * v, 'triangle');
  };
  const hat = (t, v = 1, open) =>
    nz(t, 'highpass', open ? 7000 : 8800, 0.6, (open ? 0.22 : 0.11) * v, open ? 0.3 : 0.045);
  const crash = t => {
    nz(t, 'highpass', 4800, 0.4, 0.6, 1.8);
    nz(t, 'bandpass', 7500, 0.8, 0.3, 1.2);
  };
  const ride = t => {
    nz(t, 'bandpass', 9500, 1.2, 0.14, 0.35);
    osc(t, 3300, 3200, 0.25, 0.035, 'triangle');
  };
  const tom = (t, f) => {
    osc(t, f, f * 0.62, 0.32, 0.9);
    nz(t, 'bandpass', f * 3, 1, 0.15, 0.06);
  };
  /* song (16th grid): 2-bar guitar intro -> drums crash in; 8 bars verse, 8 bars chorus with double kick; tom fill every 8th bar */
  const s16 = 60 / bpm / 4;
  (function tick() {
    while (next < AC.currentTime + 0.3) {
      const intro = step < 32,
        st = intro ? step : step - 32,
        s = st % 16,
        barAll = Math.floor(st / 16),
        bar = barAll % 16,
        chorus = !intro && bar >= 8,
        last = !intro && bar % 8 === 7,
        t = next;
      const root = PROG[(intro ? barAll : bar) % 4];
      if (s % 2 === 0) {
        const e = s / 2;
        if (intro) gtr(root, t, e % 4 === 0 || e % 4 === 3);
        else if (chorus) {
          if (e === 0) gtr(root, t, true);
          else gtr(root, t, e % 2 === 0 && !(last && e >= 4));
        } else gtr(root, t, false);
        play(B[root].b, t, bassBus, 1, 1);
      }
      if (intro) {
        if (barAll === 1 && s >= 8) {
          snare(t, 0.35 + (s - 8) * 0.08);
          if (s >= 12 && s % 2 === 0) kick(t, 0.8, root);
        }
      } else if (last && s >= 8) {
        const tf = [520, 520, 380, 380, 260, 260, 0, 0][s - 8];
        if (tf) tom(t, tf);
        else snare(t, 1.1);
        if (s % 4 === 0) kick(t, 1, root);
        hat(t, 0.5);
      } else {
        if (s === 0 && (bar === 0 || bar === 8 || chorus)) crash(t);
        if (chorus) {
          if (s % 4 === 0 || (bar >= 14 && s % 2 === 0)) kick(t, s % 4 === 0 ? 1 : 0.75, root);
          if (s === 4 || s === 12) snare(t, 1.1);
          if (s % 4 === 0 && s !== 0) ride(t);
          hat(t, s % 2 ? 0.45 : 0.8, s % 4 === 2);
        } else {
          if (s === 0 || s === 8 || (bar % 2 === 1 && s === 10)) kick(t, 1, root);
          if (s === 4 || s === 12) snare(t);
          if (s === 15 && bar % 2 === 0) snare(t, 0.25);
          hat(t, s % 4 === 0 ? 1 : s % 2 ? 0.45 : 0.75);
        }
      }
      step++;
      next += s16;
    }
    setTimeout(tick, 50);
  })();
}
function whistle() {
  if (!AC || muted) return;
  const t = AC.currentTime,
    wolf = R() < 0.5;
  const shape = wolf
    ? [
        [0, 1500],
        [0.22, 2650],
        [0.32, 2500],
        [0.5, 0],
        [0.62, 1400],
        [0.86, 2750],
        [1.15, 1750]
      ]
    : [
        [0, 1900],
        [0.06, 2700],
        [0.5, 2620],
        [0.62, 2300]
      ];
  const o = AC.createOscillator(),
    g = AC.createGain();
  o.type = 'sine';
  let on = 1;
  shape.forEach(([dt, f], k) => {
    if (f) {
      o.frequency[k ? 'linearRampToValueAtTime' : 'setValueAtTime'](f, t + dt);
    }
  });
  g.gain.setValueAtTime(0.0001, t);
  if (wolf) {
    g.gain.linearRampToValueAtTime(0.06, t + 0.05);
    g.gain.setValueAtTime(0.06, t + 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + 0.4);
    g.gain.linearRampToValueAtTime(0.06, t + 0.66);
    g.gain.setValueAtTime(0.055, t + 1.0);
    g.gain.linearRampToValueAtTime(0.0001, t + 1.18);
  } else {
    g.gain.linearRampToValueAtTime(0.07, t + 0.03);
    g.gain.setValueAtTime(0.065, t + 0.5);
    g.gain.linearRampToValueAtTime(0.0001, t + 0.64);
  }
  const n = AC.createBufferSource();
  n.buffer = AC.noise;
  const bf = AC.createBiquadFilter();
  bf.type = 'bandpass';
  bf.frequency.value = 2500;
  bf.Q.value = 3;
  const ng = AC.createGain();
  ng.gain.value = 0.012;
  n.connect(bf);
  bf.connect(ng);
  ng.connect(g);
  o.connect(g);
  g.connect(AC.master);
  o.start(t);
  n.start(t);
  o.stop(t + 1.25);
  n.stop(t + 1.25);
}
function cheer() {
  if (!AC || muted) return;
  const t = AC.currentTime,
    out = AC.createGain();
  out.gain.value = 1;
  out.connect(AC.master);
  /* roar swell */
  for (const [fq, q, amp] of [
    [650, 0.7, 0.4],
    [1500, 1.0, 0.18],
    [320, 0.8, 0.24],
    [1000, 0.6, 0.2]
  ]) {
    const s = AC.createBufferSource();
    s.buffer = AC.noise;
    s.playbackRate.value = rr(0.9, 1.1);
    const f = AC.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(fq * 0.8, t);
    f.frequency.linearRampToValueAtTime(fq * 1.15, t + 0.9);
    f.Q.value = q;
    const g = AC.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.35);
    g.gain.setValueAtTime(amp, t + 1.1);
    g.gain.exponentialRampToValueAtTime(0.001, t + 2.6);
    s.connect(f);
    f.connect(g);
    g.connect(out);
    s.start(t);
    s.stop(t + 2.7);
  }
  /* voices: "wooo" / "heyyy" shouts through vowel formants */
  for (let v = 0; v < 16; v++) {
    const t0 = t + rr(0, 1.1),
      dur = rr(0.5, 1.3),
      o = AC.createOscillator();
    o.type = R() < 0.5 ? 'sawtooth' : 'triangle';
    const base = rr(150, 380);
    o.frequency.setValueAtTime(base, t0);
    o.frequency.linearRampToValueAtTime(base * rr(1.2, 1.6), t0 + dur * 0.35);
    o.frequency.linearRampToValueAtTime(base * rr(0.85, 1.1), t0 + dur);
    const vib = AC.createOscillator(),
      vg = AC.createGain();
    vib.frequency.value = rr(5, 7);
    vg.gain.value = base * 0.03;
    vib.connect(vg);
    vg.connect(o.frequency);
    const ee = R() < 0.4,
      f1 = AC.createBiquadFilter(),
      f2 = AC.createBiquadFilter();
    f1.type = f2.type = 'bandpass';
    f1.frequency.value = ee ? 330 : rr(560, 760);
    f2.frequency.value = ee ? 2100 : rr(1000, 1250);
    f1.Q.value = f2.Q.value = 3.2;
    const g = AC.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(rr(0.025, 0.05), t0 + 0.12);
    g.gain.setValueAtTime(rr(0.02, 0.04), t0 + dur * 0.7);
    g.gain.linearRampToValueAtTime(0, t0 + dur);
    o.connect(f1);
    o.connect(f2);
    f1.connect(g);
    f2.connect(g);
    g.connect(out);
    o.start(t0);
    vib.start(t0);
    o.stop(t0 + dur + 0.05);
    vib.stop(t0 + dur + 0.05);
  }
  /* claps */
  for (let c = 0; c < 26; c++) {
    const t0 = t + rr(0.1, 1.8),
      s = AC.createBufferSource();
    s.buffer = AC.noise;
    const f = AC.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = rr(1200, 2200);
    f.Q.value = 1.4;
    const g = AC.createGain();
    g.gain.setValueAtTime(rr(0.08, 0.16), t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.05);
    s.connect(f);
    f.connect(g);
    g.connect(out);
    s.start(t0, rr(0, 1.5));
    s.stop(t0 + 0.06);
  }
}
function vroom() {
  if (!AC) return;
  const t = AC.currentTime,
    o = AC.createOscillator(),
    o2 = AC.createOscillator(),
    f = AC.createBiquadFilter(),
    g = AC.createGain();
  o.type = 'sawtooth';
  o2.type = 'square';
  f.type = 'lowpass';
  o.frequency.setValueAtTime(55, t);
  o.frequency.exponentialRampToValueAtTime(260, t + 0.45);
  o.frequency.exponentialRampToValueAtTime(150, t + 0.75);
  o.frequency.exponentialRampToValueAtTime(330, t + 1.15);
  o.frequency.exponentialRampToValueAtTime(90, t + 1.8);
  o2.frequency.setValueAtTime(27, t);
  o2.frequency.exponentialRampToValueAtTime(130, t + 0.45);
  o2.frequency.exponentialRampToValueAtTime(75, t + 0.75);
  o2.frequency.exponentialRampToValueAtTime(165, t + 1.15);
  o2.frequency.exponentialRampToValueAtTime(45, t + 1.8);
  f.frequency.setValueAtTime(300, t);
  f.frequency.exponentialRampToValueAtTime(2600, t + 0.45);
  f.frequency.exponentialRampToValueAtTime(900, t + 0.75);
  f.frequency.exponentialRampToValueAtTime(3200, t + 1.15);
  f.frequency.exponentialRampToValueAtTime(400, t + 1.8);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.28, t + 0.08);
  g.gain.setValueAtTime(0.28, t + 1.2);
  g.gain.exponentialRampToValueAtTime(0.001, t + 1.9);
  const g2 = AC.createGain();
  g2.gain.value = 0.5;
  o.connect(f);
  o2.connect(g2);
  g2.connect(f);
  f.connect(g);
  g.connect(AC.master);
  o.start(t);
  o2.start(t);
  o.stop(t + 2);
  o2.stop(t + 2);
}
function coinSnd() {
  if (!AC) return;
  const t = AC.currentTime;
  [988, 1319].forEach((f, i) => {
    const o = AC.createOscillator(),
      g = AC.createGain();
    o.type = 'square';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.06, t + i * 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.15);
    o.connect(g);
    g.connect(AC.master);
    o.start(t + i * 0.08);
    o.stop(t + i * 0.08 + 0.16);
  });
}
