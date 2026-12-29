/* 12-powerups.js — Mystery bubbles, Nitro Chai, Diwali Rocket, Kachra Dump, Nimbu-Mirchi, rival attacks */
/* ---------- power-ups: mystery bubbles, Nitro Chai, Diwali Rocket, Kachra Dump, Nimbu-Mirchi ---------- */
const PW = {
  nitro: {n: 'Nitro Chai', c: '#ff9a1a'},
  rocket: {n: 'Diwali Rocket', c: '#ff4d6d'},
  kachra: {n: 'Kachra Dump', c: '#8bc34a'},
  nimbu: {n: 'Nimbu-Mirchi', c: '#ffd21f'}
};
const PWI = {
  nitro: `<svg viewBox="0 0 40 40"><path d="M9 15h18v10a8 8 0 0 1-8 8h-2a8 8 0 0 1-8-8z" fill="#8a3d00" transform="translate(0 2.4)"/><path d="M9 15h18v10a8 8 0 0 1-8 8h-2a8 8 0 0 1-8-8z" fill="#ffb066"/><path d="M27 18h3a4 4 0 0 1 0 8h-3" fill="none" stroke="#ffb066" stroke-width="3"/><rect x="9" y="15" width="18" height="4" fill="#c85a10"/><path d="M14 11c0-3 3-3 3-6M20 11c0-3 3-3 3-6" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".85"/></svg>`,
  rocket: `<svg viewBox="0 0 40 40"><g transform="rotate(45 20 20)"><path d="M20 4c5 4 6 10 6 16v8H14v-8c0-6 1-12 6-16z" fill="#8a1430" transform="translate(0 2.4)"/><path d="M20 4c5 4 6 10 6 16v8H14v-8c0-6 1-12 6-16z" fill="#ff4d6d"/><path d="M14 22l-5 7h5zM26 22l5 7h-5z" fill="#ffd21f"/><circle cx="20" cy="16" r="3" fill="#fff"/><path d="M16 29l4 8 4-8z" fill="#ffb300"/></g></svg>`,
  kachra: `<svg viewBox="0 0 40 40"><path d="M10 14h20l-2 19H12z" fill="#2c4a14" transform="translate(0 2.4)"/><path d="M10 14h20l-2 19H12z" fill="#8bc34a"/><rect x="8" y="10" width="24" height="4" rx="2" fill="#5d8f2a"/><path d="M17 10l1-4h4l1 4" fill="none" stroke="#5d8f2a" stroke-width="2.4"/><path d="M15 18v11M20 18v11M25 18v11" stroke="#4e7a22" stroke-width="2" stroke-linecap="round"/></svg>`,
  nimbu: `<svg viewBox="0 0 40 40"><path d="M20 3v10" stroke="#fff" stroke-width="1.6"/><ellipse cx="20" cy="18.4" rx="7" ry="5.6" fill="#a88b00"/><ellipse cx="20" cy="16" rx="7" ry="5.6" fill="#ffe14d"/><path d="M15 22c-1 5 0 10 2 13M20 22c0 5 0 10 0 14M25 22c1 5 0 10-2 13" stroke="#2eaa4a" stroke-width="3.2" stroke-linecap="round" fill="none"/><ellipse cx="18" cy="14" rx="2.4" ry="1.4" fill="#fff" opacity=".6"/></svg>`
};
const pwS = {held: null, roll: 0, rockets: [], piles: [], boxes: [], sparks: [], fl: [], rivCd: 14};
{
  const bt = canvasTex(
    128,
    128,
    (x, w, h) => {
      x.font = '900 96px Inter, sans-serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillStyle = '#ffd21f';
      x.strokeStyle = '#5a3a00';
      x.lineWidth = 8;
      x.strokeText('?', w / 2, h / 2 + 6);
      x.fillText('?', w / 2, h / 2 + 6);
    },
    false
  );
  const bm = new THREE.MeshStandardMaterial({
      color: '#5cc4ff',
      transparent: true,
      opacity: 0.42,
      roughness: 0.12,
      metalness: 0,
      emissive: '#1f8fff',
      emissiveIntensity: 0.7,
      depthWrite: false
    }),
    bg = new THREE.IcosahedronGeometry(1.0, 3);
  const qc = new THREE.CatmullRomCurve3(
      [
        [-0.34, 0.52],
        [-0.3, 0.8],
        [0, 0.96],
        [0.32, 0.82],
        [0.34, 0.52],
        [0.14, 0.28],
        [0, 0.1],
        [0, -0.14]
      ].map(([x, y]) => new THREE.Vector3(x, y, 0))
    ),
    qg = new THREE.TubeGeometry(qc, 48, 0.12, 12),
    qm = new THREE.MeshStandardMaterial({
      color: '#ffc61a',
      roughness: 0.35,
      metalness: 0.1,
      emissive: '#ff8a00',
      emissiveIntensity: 0.35
    }),
    qd = new THREE.SphereGeometry(0.15, 16, 12);
  const rows = 7;
  for (let k = 0; k < rows; k++) {
    const i = Math.round(((k + 0.5) * N) / rows + N * 0.04) % N;
    for (const ln of [-4.6, 0, 4.6]) {
      const g = new THREE.Group(),
        sh = new THREE.Mesh(bg, bm);
      g.add(sh);
      const q = new THREE.Group(),
        qt = new THREE.Mesh(qg, qm),
        qdt = new THREE.Mesh(qd, qm);
      qdt.position.y = -0.46;
      q.add(qt, qdt);
      bake(q);
      q.position.y = -0.2;
      q.scale.setScalar(0.95);
      g.add(q);
      const p = T[i].p.clone().addScaledVector(T[i].r, ln);
      g.position.set(p.x, p.y + 1.25, p.z);
      sc.add(g);
      pwS.boxes.push({g, i, by: p.y + 1.25, off: 0, ph: R() * 6});
    }
  }
  const sm = new THREE.SpriteMaterial({
    map: flakeTex,
    color: '#ffb347',
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
}
/* sparks: ONE particle system (one draw, one material) instead of 140 sprites */
const SPK = 160,
  spkP = new Float32Array(SPK * 3).fill(-999),
  spkC = new Float32Array(SPK * 3),
  spkG = new THREE.BufferGeometry();
spkG.setAttribute('position', new THREE.BufferAttribute(spkP, 3));
spkG.setAttribute('color', new THREE.BufferAttribute(spkC, 3));
const spkPts = new THREE.Points(
  spkG,
  new THREE.PointsMaterial({
    size: 0.6,
    map: flakeTex,
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
);
spkPts.frustumCulled = false;
sc.add(spkPts);
for (let k = 0; k < SPK; k++) pwS.sparks.push({i: k, t: 9, life: 0, v: new THREE.Vector3(), c: new THREE.Color()});
const spark = (p, v, col, life = 0.6) => {
  const o = pwS.sparks.find(q => q.t >= q.life) || pwS.sparks[(Math.random() * SPK) | 0];
  spkP[o.i * 3] = p.x;
  spkP[o.i * 3 + 1] = p.y;
  spkP[o.i * 3 + 2] = p.z;
  o.v.copy(v);
  o.t = 0;
  o.life = life;
  o.c.set(col);
  o.on = true;
};
function pwSound(kind) {
  if (!AC || muted) return;
  const t = AC.currentTime,
    tone = (f, d, dur, type = 'square', vol = 0.06) => {
      const o = AC.createOscillator(),
        g = AC.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t + d);
      g.gain.setValueAtTime(vol, t + d);
      g.gain.exponentialRampToValueAtTime(0.001, t + d + dur);
      o.connect(g);
      g.connect(AC.master);
      o.start(t + d);
      o.stop(t + d + dur + 0.02);
    };
  const nz = (d, dur, f, type, vol, sweep) => {
    const s = AC.createBufferSource();
    s.buffer = AC.noise;
    const bf = AC.createBiquadFilter();
    bf.type = type;
    bf.frequency.setValueAtTime(f, t + d);
    if (sweep) bf.frequency.exponentialRampToValueAtTime(sweep, t + d + dur);
    const g = AC.createGain();
    g.gain.setValueAtTime(vol, t + d);
    g.gain.exponentialRampToValueAtTime(0.001, t + d + dur);
    s.connect(bf);
    bf.connect(g);
    g.connect(AC.master);
    s.start(t + d, Math.random());
    s.stop(t + d + dur);
  };
  if (kind === 'box') [880, 1175, 1568].forEach((f, i) => tone(f, i * 0.06, 0.12));
  if (kind === 'got') [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, i * 0.05, 0.14, 'triangle', 0.08));
  if (kind === 'nitro') {
    nz(0, 0.9, 400, 'bandpass', 0.4, 3000);
    tone(110, 0, 0.6, 'sawtooth', 0.08);
  }
  if (kind === 'launch') {
    nz(0, 0.7, 2500, 'bandpass', 0.25, 600);
    tone(660, 0, 0.3, 'sawtooth', 0.04);
  }
  if (kind === 'boom') {
    nz(0, 0.9, 900, 'lowpass', 0.8, 120);
    tone(70, 0, 0.5, 'sine', 0.5);
    [0, 0.08, 0.15, 0.24].forEach(d => nz(d, 0.08, 3000, 'highpass', 0.2));
  }
  if (kind === 'drop') {
    nz(0, 0.25, 500, 'lowpass', 0.5);
    tone(160, 0, 0.2, 'sine', 0.25);
  }
  if (kind === 'shield') {
    [660, 880, 1320].forEach((f, i) => tone(f, i * 0.07, 0.3, 'sine', 0.07));
  }
  if (kind === 'warn') [0, 0.18, 0.36].forEach(d => tone(1500, d, 0.1, 'square', 0.05));
}
function pwUI() {
  const b = $('pwb');
  if (!b.dataset.built) {
    b.innerHTML =
      Object.keys(PW)
        .map(k => `<span class="pwi" data-p="${k}">${ICON(k)}</span>`)
        .join('') + '<small></small>';
    b.dataset.built = 1;
  }
  if (!pwS.held && !pwS.roll) {
    if (!b.hidden) {
      b.hidden = true;
      b.dataset.k = '';
    }
    return;
  }
  b.hidden = false;
  const k = pwS.roll ? Object.keys(PW)[Math.floor(performance.now() / 90) % 4] : pwS.held,
    key = k + (pwS.roll ? 'r' : '');
  if (b.dataset.k === key) return;
  b.dataset.k = key;
  for (const e of b.querySelectorAll('.pwi')) e.style.display = e.dataset.p === k ? '' : 'none';
  b.querySelector('small').textContent = pwS.roll ? '…' : PW[k].n;
  b.style.setProperty('--pc', PW[k].c);
  b.classList.toggle('ready', !pwS.roll);
}
function pickPower() {
  const behind = S.place - 1;
  const w = {
    nitro: 1 + behind * 0.6,
    rocket: S.place === 1 ? 0.25 : 1 + behind * 0.4,
    kachra: S.place === 1 ? 1.6 : 0.7,
    nimbu: 1
  };
  let tot = 0;
  for (const k in w) tot += w[k];
  let r = Math.random() * tot;
  for (const k in w) {
    r -= w[k];
    if (r <= 0) return k;
  }
  return 'nitro';
}
function rivalAhead() {
  let best = null,
    bd = 1e9;
  for (const r of riv) {
    const d = r.prog - S.prog;
    if (d > 0 && d < bd) {
      bd = d;
      best = r;
    }
  }
  if (!best)
    for (const r of riv) {
      const d = Math.abs(r.prog - S.prog);
      if (d < bd) {
        bd = d;
        best = r;
      }
    }
  return best;
}
function firePower() {
  if (!pwS.held || pwS.roll || mode !== 'race' || S.count > 0 || S.done) return;
  const k = pwS.held;
  pwS.held = null;
  pwUI();
  if (k === 'nitro') {
    S.boost = 3;
    pwSound('nitro');
    say('NITRO CHAI!', 1);
  }
  if (k === 'nimbu') {
    S.shield = 12;
    pwSound('shield');
    say('Nazar na lage!', 1.2);
    nimbuOn(true);
  }
  if (k === 'kachra') {
    dropPile(S.x - Math.sin(S.h) * 3.5, S.z - Math.cos(S.h) * 3.5, 'p');
    liveDropPile(S.x - Math.sin(S.h) * 3.5, S.z - Math.cos(S.h) * 3.5);
    say('Kachra dumped!', 1);
  }
  if (k === 'rocket') {
    const tg = rivalAhead();
    if (tg) {
      launch2(car.g.position, tg, 'p');
      liveFireRocket(tg);
      say('DIWALI ROCKET!', 1);
    }
  }
}
function launch2(from, tg, owner) {
  const g = new THREE.Group(),
    body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.9, 10),
      new THREE.MeshStandardMaterial({color: '#e8263f', roughness: 0.5})
    ),
    nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 0.32, 10),
      new THREE.MeshStandardMaterial({color: '#ffd21f', roughness: 0.4})
    );
  body.rotation.x = nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.6;
  g.add(body, nose);
  for (let k = 0; k < 4; k++) {
    const f = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.22, 0.25),
      new THREE.MeshStandardMaterial({color: '#ffd21f'})
    );
    f.position.z = -0.35;
    f.rotation.z = (k * Math.PI) / 2;
    f.position.x = Math.sin((k * Math.PI) / 2) * 0.12;
    f.position.y = Math.cos((k * Math.PI) / 2) * 0.12;
    g.add(f);
  }
  g.position.set(from.x, from.y + 1.4, from.z);
  sc.add(g);
  pwS.rockets.push({g, from: g.position.clone(), tg, t: 0, dur: owner === 'p' ? 1.1 : 1.5, owner});
  pwSound('launch');
}
function dropPile(x, z, owner) {
  const j = nearest(x, z, S.idx),
    y = T[j].p.y,
    g = new THREE.Group(),
    cols = ['#3b3f2a', '#6b4a2a', '#2f6f3a', '#15181d', '#8a6a3a', '#d9d2c4'];
  for (let k = 0; k < 9; k++) {
    const m = new THREE.Mesh(
      R() < 0.5
        ? new THREE.BoxGeometry(rr(0.4, 0.8), rr(0.3, 0.6), rr(0.4, 0.8))
        : new THREE.SphereGeometry(rr(0.25, 0.45), 7, 5),
      new THREE.MeshStandardMaterial({color: pick(cols), roughness: 0.9})
    );
    m.position.set(rr(-1, 1), rr(0.15, 0.6), rr(-1, 1));
    m.rotation.set(rr(0, 3), rr(0, 3), 0);
    m.castShadow = true;
    g.add(m);
  }
  const peel = new THREE.Mesh(
    new THREE.TorusGeometry(0.25, 0.07, 5, 8, Math.PI),
    new THREE.MeshStandardMaterial({color: '#ffd21f'})
  );
  peel.position.set(0.5, 0.1, -0.3);
  g.add(peel);
  g.position.set(x, y + 0.02, z);
  sc.add(g);
  pwS.piles.push({g, x, z, life: 16, owner, safe: owner === 'p' ? 2 : 0});
  pwSound('drop');
}
let nimbuG = null;
function nimbuOn(on) {
  if (nimbuG) {
    nimbuG.parent && nimbuG.parent.remove(nimbuG);
    nimbuG = null;
  }
  if (!on) return;
  const g = new THREE.Group(),
    bb = new THREE.Box3().setFromObject(car.body),
    fz = bb.max.z - car.g.position.z;
  const str = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.5, 4),
    new THREE.MeshBasicMaterial({color: '#fff'})
  );
  str.position.y = -0.25;
  g.add(str);
  const lem = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 10, 8),
    new THREE.MeshStandardMaterial({color: '#ffe14d', roughness: 0.5})
  );
  lem.scale.set(1, 1.25, 1);
  lem.position.y = -0.55;
  g.add(lem);
  for (let k = 0; k < 4; k++) {
    const ch = new THREE.Mesh(
      new THREE.ConeGeometry(0.035, 0.3, 6),
      new THREE.MeshStandardMaterial({color: '#2eaa4a', roughness: 0.6})
    );
    ch.rotation.x = Math.PI;
    ch.position.set((k - 1.5) * 0.05, -0.82, 0);
    g.add(ch);
  }
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 16),
    new THREE.MeshBasicMaterial({
      color: '#ffd21f',
      transparent: true,
      opacity: 0.05,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  shell.scale.set(1.5, 1.1, 2.8);
  shell.position.set(0, -0.2, -fz * 0.45);
  g.add(shell);
  g.userData.shell = shell;
  g.position.set(0, 0.95, fz - 0.05);
  car.g.add(g);
  nimbuG = g;
}
function hitPlayer(msg) {
  if (S.shield > 0) {
    S.shield = 0;
    nimbuOn(false);
    pwSound('shield');
    say('Nimbu-Mirchi saved you!', 1.2);
    return false;
  }
  S.vx *= 0.38;
  S.vz *= 0.38;
  S.w += (Math.random() < 0.5 ? -1 : 1) * 7;
  shake = 0.7;
  S.drift = 0;
  S.dScore = 0;
  say(msg, 1.3);
  return true;
}
function pwReset() {
  pwS.held = null;
  pwS.roll = 0;
  pwS.rockets.forEach(r => sc.remove(r.g));
  pwS.rockets.length = 0;
  pwS.piles.forEach(p => sc.remove(p.g));
  pwS.piles.length = 0;
  pwS.boxes.forEach(b => {
    b.off = 0;
    b.g.visible = true;
  });
  pwS.rivCd = 14;
  if (typeof S !== 'undefined' && S) {
    S.boost = 0;
    S.shield = 0;
  }
  if (car) nimbuOn(false);
  if ($('pwb')) pwUI();
}
function stepPower(dt) {
  const now = performance.now() * 0.001,
    cp = car.g.position;
  pwUI();
  for (const b of pwS.boxes) {
    if (b.off > 0) {
      b.off -= dt;
      if (b.off <= 0) b.g.visible = true;
      continue;
    }
    b.g.position.y = b.by + Math.sin(now * 2.4 + b.ph) * 0.22;
    b.g.rotation.y += dt * 1.4;
    if (mode === 'race' && !S.done && Math.hypot(b.g.position.x - cp.x, b.g.position.z - cp.z) < 2.1) {
      b.off = 5;
      b.g.visible = false;
      for (let k = 0; k < 12; k++)
        spark(b.g.position, new THREE.Vector3(rr(-5, 5), rr(1, 6), rr(-5, 5)), '#9fe3ff', 0.5, 0.4);
      if (!pwS.held && !pwS.roll) {
        pwS.roll = 0.9;
        pwSound('box');
      }
    }
    for (const r of riv) {
      if (r.off || r.live) continue;
      const rp = r.c.g.position;
      if (b.g.visible && Math.hypot(b.g.position.x - rp.x, b.g.position.z - rp.z) < 2) {
        b.off = 5;
        b.g.visible = false;
      }
    }
  }
  if (pwS.roll > 0) {
    pwS.roll -= dt;
    if (pwS.roll <= 0) {
      pwS.roll = 0;
      pwS.held = pickPower();
      pwSound('got');
      toast(`${PW[pwS.held].n}! ${touch ? 'Tap' : 'Press space'} to use`);
    }
    pwUI();
  }
  if (S.boost > 0) {
    S.boost -= dt;
    const bk = new THREE.Vector3(0, (car.ty || 0.7) - 0.2, (car.tz || -2) - 0.2).applyMatrix4(car.g.matrixWorld);
    for (let k = 0; k < 3; k++)
      spark(
        bk,
        new THREE.Vector3(-Math.sin(S.h) * rr(6, 10) + rr(-1, 1), rr(0, 1.2), -Math.cos(S.h) * rr(6, 10) + rr(-1, 1)),
        k % 2 ? '#2fa8ff' : '#ff6a00',
        0.28,
        0.32
      );
  }
  if (S.shield > 0) {
    S.shield -= dt;
    if (nimbuG) {
      nimbuG.rotation.z = Math.sin(now * 6) * 0.25;
      nimbuG.userData.shell.material.opacity = 0.04 + Math.sin(now * 5) * 0.025;
    }
    if (S.shield <= 0) nimbuOn(false);
  }
  for (let i = pwS.rockets.length - 1; i >= 0; i--) {
    const r = pwS.rockets[i];
    r.t += dt;
    const tp = r.tg === car ? cp : r.tg.c.g.position,
      u = Math.min(1, r.t / r.dur),
      e = u * u * (3 - 2 * u),
      mid = r.from.clone().lerp(tp, 0.5);
    mid.y += 4;
    const q = 1 - e,
      np = new THREE.Vector3(
        q * q * r.from.x + 2 * q * e * mid.x + e * e * tp.x,
        q * q * r.from.y + 2 * q * e * mid.y + e * e * (tp.y + 0.8),
        q * q * r.from.z + 2 * q * e * mid.z + e * e * tp.z
      );
    r.g.lookAt(np);
    r.g.position.copy(np);
    spark(
      np,
      new THREE.Vector3(rr(-0.6, 0.6), rr(-0.2, 0.8), rr(-0.6, 0.6)),
      Math.random() < 0.5 ? '#ffd21f' : '#ff5a1a',
      0.45,
      0.45
    );
    if (u >= 1) {
      sc.remove(r.g);
      pwS.rockets.splice(i, 1);
      pwSound('boom');
      for (let k = 0; k < 34; k++)
        spark(
          np,
          new THREE.Vector3(rr(-8, 8), rr(1, 9), rr(-8, 8)),
          pick(['#ffd21f', '#ff4d6d', '#5fd0ff', '#ffffff', '#7cff6b']),
          rr(0.5, 1),
          0.6
        );
      if (r.tg === car) {
        hitPlayer('BOOM! Rocket lagi!');
      } else if (r.tg.live) {
        shake = Math.max(shake, 0.2); // the hit itself happens on their phone
      } else {
        r.tg.spin = 1.3;
        r.tg.v *= 0.4;
        shake = Math.max(shake, 0.25);
        bubble(r.tg.c.g, pick(['AREY! DIWALI ABHI NAHI!', 'MERA BUMPER!', 'KAUN THA?!']), 1.6);
      }
    }
  }
  for (let i = pwS.piles.length - 1; i >= 0; i--) {
    const p = pwS.piles[i];
    p.life -= dt;
    p.safe -= dt;
    let gone = p.life <= 0;
    if (!gone && p.safe <= 0 && Math.hypot(p.x - cp.x, p.z - cp.z) < 2.3 && mode === 'race') {
      gone = true;
      if (S.shield > 0) hitPlayer('');
      else {
        S.vx *= 0.55;
        S.vz *= 0.55;
        shake = 0.35;
        say('CHHI! Kachra!', 1.1);
      }
    }
    if (!gone && p.owner !== 'r')
      for (const r of riv)
        if (!r.off && !r.live && Math.hypot(p.x - r.c.g.position.x, p.z - r.c.g.position.z) < 2.5) {
          gone = true;
          r.spin = 0.8;
          r.v *= 0.5;
          bubble(r.c.g, pick(['CHHI! KACHRA!', 'YEH KISNE PHENKA?!', 'SWACHH BHARAT!']), 1.5);
          break;
        }
    if (gone) {
      for (let k = 0; k < 10; k++)
        spark(p.g.position, new THREE.Vector3(rr(-4, 4), rr(1, 5), rr(-4, 4)), '#8bc34a', 0.5, 0.4);
      sc.remove(p.g);
      pwS.piles.splice(i, 1);
    }
  }
  /* rivals fight back now and then: rockets at you or kachra in your path */
  if (mode === 'race' && S.count <= 0 && !S.done) {
    pwS.rivCd -= dt;
    if (pwS.rivCd <= 0) {
      const near = riv.filter(r => Math.abs(r.prog - S.prog) < 45);
      if (near.length) {
        const r = pick(near);
        if (r.prog < S.prog) {
          launch2(r.c.g.position, car, 'r');
          pwSound('warn');
          say('Rocket aa raha hai!', 1.1, 'Nimbu-Mirchi blocks it');
        } else {
          const rp = r.c.g.position;
          dropPile(rp.x - Math.sin(r.c.g.rotation.y) * 3, rp.z - Math.cos(r.c.g.rotation.y) * 3, 'r');
          bubble(r.c.g, 'KACHRA LE!', 1.4);
        }
        pwS.rivCd = rr(16, 24);
      } else pwS.rivCd = 3;
    }
  }
  let live = false;
  for (const o of pwS.sparks) {
    if (o.t >= o.life) {
      if (o.on) {
        o.on = false;
        spkP[o.i * 3 + 1] = -999;
        live = true;
      }
      continue;
    }
    live = true;
    o.t += dt;
    o.v.y -= 9 * dt;
    const j = o.i * 3,
      k = 1 - o.t / o.life;
    spkP[j] += o.v.x * dt;
    spkP[j + 1] += o.v.y * dt;
    spkP[j + 2] += o.v.z * dt;
    spkC[j] = o.c.r * k;
    spkC[j + 1] = o.c.g * k;
    spkC[j + 2] = o.c.b * k;
  }
  if (live) {
    spkG.attributes.position.needsUpdate = true;
    spkG.attributes.color.needsUpdate = true;
  }
}
