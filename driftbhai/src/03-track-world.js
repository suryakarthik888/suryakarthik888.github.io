/* 03-track-world.js — Track curve + samples, textures, road ribbons, terrain, mountains, trees, lamps, flags, signboards, houses, snowfall */
/* ---------- track ---------- */
const curve = new THREE.CatmullRomCurve3(
  MAP.cp.map(([x, z]) => new THREE.Vector3(x, 0, z)),
  true,
  'centripetal',
  0.5
);
const N = 2400,
  TW = 15;
const T = [];
{
  const pts = curve.getSpacedPoints(N);
  for (let i = 0; i < N; i++) {
    const p = pts[i],
      u = i / N;
    p.y = (7 * Math.sin(u * Math.PI * 2 * 2 + 0.4) + 4 * Math.sin(u * Math.PI * 2 * 3)) * (MAP.city ? 0.1 : 1);
    T.push({p, t: null, r: null, u});
  }
  for (let i = 0; i < N; i++) {
    const a = T[(i - 1 + N) % N].p,
      b = T[(i + 1) % N].p,
      t = new THREE.Vector3().subVectors(b, a);
    t.y = 0;
    t.normalize();
    T[i].t = t;
    T[i].r = new THREE.Vector3(t.z, 0, -t.x);
  }
  for (let i = 0; i < N; i++) {
    const a = T[i].t,
      b = T[(i + 30) % N].t;
    T[i].k = Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z);
  }
}
const SEG = curve.getLength() / N;
let BX = {a: 1e9, b: -1e9, c: 1e9, d: -1e9};
for (const s of T) {
  BX.a = Math.min(BX.a, s.p.x);
  BX.b = Math.max(BX.b, s.p.x);
  BX.c = Math.min(BX.c, s.p.z);
  BX.d = Math.max(BX.d, s.p.z);
}
const CX = (BX.a + BX.b) / 2,
  CZ = (BX.c + BX.d) / 2;
function nearest(x, z, from) {
  let best = from,
    bd = 1e9;
  const lo = from == null ? 0 : from - 80,
    hi = from == null ? N : from + 80,
    st = from == null ? 3 : 1;
  for (let k = lo; k < hi; k += st) {
    const i = (k + N) % N,
      p = T[i].p,
      d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  if (from == null) {
    const b0 = best;
    for (let k = b0 - 4; k <= b0 + 4; k++) {
      const i = (k + N) % N,
        p = T[i].p,
        d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
  }
  return best;
}
const roadY = i => T[((i % N) + N) % N].p.y;
const groundY = (x, z) => {
  const j = nearest(x, z, null),
    d = Math.hypot(T[j].p.x - x, T[j].p.z - z);
  let y =
    T[j].p.y +
    0.1 +
    (MAP.city
      ? sstep(TW / 2 + 4, 120, d) * (noise(x, z) * 2 + 0.6)
      : sstep(TW / 2 + 5, 150, d) * (noise(x, z) * 26 + 12 + d * 0.18));
  if (MAP.coastZ) {
    const d2 = MAP.coastZ(x) - z;
    {
      const rg = MAP.city === 'mum' ? 3 : 16;
      if (d2 < rg) y = lerp(-3.4, y, sstep(0, rg, d2));
    }
  }
  return {y, d};
};

/* textures */
function canvasTex(w, h, draw, rep = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (rep) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
  }
  t.anisotropy = 8;
  return t;
}
const roadTex = MAP.city
  ? canvasTex(256, 512, (x, w, h) => {
      x.fillStyle = '#3a3f46';
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 6000; i++) {
        const v = R();
        x.fillStyle = `rgba(${v > 0.5 ? 220 : 10},${v > 0.5 ? 220 : 12},${v > 0.5 ? 220 : 16},${R() * 0.08})`;
        x.fillRect(R() * w, R() * h, R() * 3, R() * 3);
      }
      for (let i = 0; i < 30; i++) {
        x.fillStyle = `rgba(0,0,0,${R() * 0.12})`;
        x.beginPath();
        x.ellipse(R() * w, R() * h, rr(8, 30), rr(4, 14), R() * 3, 0, 7);
        x.fill();
      }
      x.fillStyle = 'rgba(240,240,236,.9)';
      x.fillRect(8, 0, 7, h);
      x.fillRect(w - 15, 0, 7, h);
      x.fillStyle = 'rgba(240,240,236,.75)';
      for (let y = 0; y < h; y += 128) {
        x.fillRect(w / 3 - 3, y, 6, 60);
        x.fillRect((w * 2) / 3 - 3, y, 6, 60);
      }
    })
  : canvasTex(256, 512, (x, w, h) => {
      x.fillStyle = '#3b4651';
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 5000; i++) {
        const v = R();
        x.fillStyle = `rgba(${v > 0.5 ? 230 : 20},${v > 0.5 ? 240 : 30},${v > 0.5 ? 250 : 40},${R() * 0.07})`;
        x.fillRect(R() * w, R() * h, R() * 3, R() * 3);
      }
      for (let s = 0; s < 2; s++) {
        const g = x.createLinearGradient(s ? w : 0, 0, s ? w - 70 : 70, 0);
        g.addColorStop(0, 'rgba(235,245,252,.95)');
        g.addColorStop(0.5, 'rgba(235,245,252,.35)');
        g.addColorStop(1, 'rgba(235,245,252,0)');
        x.fillStyle = g;
        x.fillRect(s ? w - 70 : 0, 0, 70, h);
      }
      for (let i = 0; i < 120; i++) {
        x.fillStyle = `rgba(235,245,252,${R() * 0.25})`;
        x.beginPath();
        x.ellipse(R() * w, R() * h, rr(6, 30), rr(2, 8), 0, 0, 7);
        x.fill();
      }
      x.fillStyle = 'rgba(255,255,255,.18)';
      for (let y = 0; y < h; y += 128) x.fillRect(w / 2 - 3, y, 6, 64);
    });
const snowTex = canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#dfeef6';
  x.fillRect(0, 0, w, h);
  for (let i = 0; i < 3000; i++) {
    x.fillStyle = `rgba(${R() > 0.5 ? 255 : 150},${R() > 0.5 ? 255 : 180},255,${R() * 0.12})`;
    x.fillRect(R() * w, R() * h, 2, 2);
  }
});
const glowTex = canvasTex(
  128,
  128,
  (x, w, h) => {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,190,110,.45)');
    g.addColorStop(0.4, 'rgba(255,160,80,.14)');
    g.addColorStop(1, 'rgba(255,150,70,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  },
  false
);
const flakeTex = canvasTex(
  32,
  32,
  x => {
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.5, 'rgba(255,255,255,.6)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
  },
  false
);

function ribbon(off0, off1, y0, y1, vScale, mat) {
  const pos = [],
    uv = [],
    idx = [];
  let dist = 0;
  for (let i = 0; i <= N; i++) {
    const s = T[i % N];
    if (i) dist += T[i % N].p.distanceTo(T[i - 1].p);
    const a = s.p.clone().addScaledVector(s.r, off0),
      b = s.p.clone().addScaledVector(s.r, off1);
    a.y += y0;
    b.y += y1;
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
    uv.push(0, dist / vScale, 1, dist / vScale);
    if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) {
    for (let k = 0; k < idx.length; k += 3) {
      const t = idx[k + 1];
      idx[k + 1] = idx[k + 2];
      idx[k + 2] = t;
    }
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  sc.add(m);
  return m;
}
ribbon(
  -TW / 2,
  TW / 2,
  0.02,
  0.02,
  32,
  new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: MAP.city ? 0.85 : MAP.stars ? 0.6 : 0.9,
    metalness: MAP.city ? 0 : MAP.stars ? 0.06 : 0,
    color: '#d7e2ea'
  })
);
const snowMat = new THREE.MeshStandardMaterial({map: snowTex, roughness: 0.85, color: '#eaf6fb'});
if (MAP.city) {
  const kerb = new THREE.MeshStandardMaterial({
      map: canvasTex(64, 64, (x, w, h) => {
        x.fillStyle = '#f2c21a';
        x.fillRect(0, 0, w, h / 2);
        x.fillStyle = '#16181b';
        x.fillRect(0, h / 2, w, h / 2);
      }),
      roughness: 0.8
    }),
    fp = new THREE.MeshStandardMaterial({
      map: canvasTex(128, 128, (x, w, h) => {
        x.fillStyle = '#8e9196';
        x.fillRect(0, 0, w, h);
        x.strokeStyle = '#6f7276';
        x.lineWidth = 2;
        for (let i = 0; i <= 4; i++) {
          x.beginPath();
          x.moveTo(i * 32, 0);
          x.lineTo(i * 32, h);
          x.stroke();
          x.beginPath();
          x.moveTo(0, i * 32);
          x.lineTo(w, i * 32);
          x.stroke();
        }
        for (let i = 0; i < 900; i++) {
          x.fillStyle = `rgba(0,0,0,${R() * 0.08})`;
          x.fillRect(R() * w, R() * h, 2, 2);
        }
      }),
      roughness: 0.95
    });
  ribbon(TW / 2, TW / 2 + 0.45, 0.02, 0.22, 3, kerb);
  ribbon(-TW / 2 - 0.45, -TW / 2, 0.22, 0.02, 3, kerb);
  ribbon(TW / 2 + 0.45, TW / 2 + 3.8, 0.22, 0.22, 4, fp);
  ribbon(-TW / 2 - 3.8, -TW / 2 - 0.45, 0.22, 0.22, 4, fp);
} else {
  ribbon(TW / 2, TW / 2 + 3, 0.02, 0.55, 12, snowMat);
  ribbon(-TW / 2 - 3, -TW / 2, 0.55, 0.02, 12, snowMat);
  ribbon(TW / 2 + 3, TW / 2 + 5.5, 0.55, 0.15, 12, snowMat);
  ribbon(-TW / 2 - 5.5, -TW / 2 - 3, 0.15, 0.55, 12, snowMat);
}
/* start line */
{
  const s = T[0],
    m = new THREE.Mesh(
      new THREE.PlaneGeometry(TW, 1.6),
      new THREE.MeshStandardMaterial({
        map: canvasTex(
          256,
          32,
          (x, w, h) => {
            for (let i = 0; i < 16; i++)
              for (let j = 0; j < 2; j++) {
                x.fillStyle = (i + j) % 2 ? '#111' : '#f4f4f4';
                x.fillRect(i * 16, j * 16, 16, 16);
              }
          },
          false
        ),
        roughness: 0.5
      })
    );
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = Math.atan2(s.t.x, s.t.z);
  m.position.set(s.p.x, s.p.y + 0.04, s.p.z);
  m.receiveShadow = true;
  sc.add(m);
}
/* terrain */
{
  const S = 1500,
    G = touch ? 130 : 180;
  const g = new THREE.PlaneGeometry(S, S, G, G);
  g.rotateX(-Math.PI / 2);
  const pa = g.attributes.position;
  const col = [];
  const samp = [];
  for (let i = 0; i < N; i += 6) samp.push(T[i]);
  for (let v = 0; v < pa.count; v++) {
    const x = pa.getX(v) + CX,
      z = pa.getZ(v) + CZ;
    let bd = 1e9,
      by = 0;
    for (const s of samp) {
      const d = (s.p.x - x) ** 2 + (s.p.z - z) ** 2;
      if (d < bd) {
        bd = d;
        by = s.p.y;
      }
    }
    bd = Math.sqrt(bd);
    const n = noise(x, z),
      far = sstep(TW / 2 + 5, 150, bd);
    let y,
      k = 0.82 + n * 0.12 + far * 0.06,
      cc = null;
    if (MAP.city) {
      y = by + 0.1 + sstep(TW / 2 + 4, 120, bd) * (n * 2 + 0.6);
      if (MAP.city === 'vzg' && z < MAP.coastZ(x) - 160) y += sstep(240, 560, bd) * (n * 45 + 55);
      if (bd < TW / 2 + 3.9) y = by - 0.6;
      const gc = new THREE.Color(MAP.ground);
      cc = [gc.r * (0.9 + n * 0.15), gc.g * (0.9 + n * 0.15), gc.b * (0.9 + n * 0.15)];
      if (MAP.coastZ) {
        const d2 = MAP.coastZ(x) - z;
        {
          const rg = MAP.city === 'mum' ? 3 : 16;
          if (d2 < rg) y = lerp(-3.4, y, sstep(0, rg, d2));
        }
        if (d2 < 34 && MAP.city === 'vzg') {
          const t = sstep(14, 34, d2);
          cc = [lerp(0.92, cc[0], t), lerp(0.8, cc[1], t), lerp(0.58, cc[2], t)];
        }
      }
    } else {
      y = by + 0.1 + far * (n * 26 + 12 + bd * 0.18);
      if (bd < TW / 2 + 5.5) y = by - 0.6;
    }
    pa.setXYZ(v, x, y, z);
    cc ? col.push(...cc) : col.push(k, k + 0.04, k + 0.07);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(
    g,
    MAP.city
      ? new THREE.MeshStandardMaterial({roughness: 0.95, vertexColors: true})
      : new THREE.MeshStandardMaterial({color: '#e8f4fa', map: snowTex, roughness: 0.9, vertexColors: true})
  );
  m.receiveShadow = true;
  sc.add(m);
}
if (MAP.peaks) {
  const mat = new THREE.MeshStandardMaterial({color: MAP.peaks, roughness: 1, flatShading: true});
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + R() * 0.2,
      d = rr(820, 1100),
      h = rr(180, 420) * (SAVE.map === 'rohtang' ? 1.3 : 1);
    const g = new THREE.ConeGeometry(rr(160, 300), h, 6 + ((R() * 4) | 0), 3);
    const pa = g.attributes.position;
    for (let v = 0; v < pa.count; v++) pa.setX(v, pa.getX(v) + rr(-14, 14));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.position.set(CX + Math.cos(a) * d, h / 2 - 40, CZ + Math.sin(a) * d);
    if (MAP.coastZ && m.position.z > MAP.coastZ(m.position.x) - 200) continue;
    sc.add(m);
  }
}
/* trees */
if (!MAP.city) {
  const n = touch ? 850 : 1500,
    trunk = new THREE.CylinderGeometry(0.25, 0.35, 2, 6),
    c1 = new THREE.ConeGeometry(2.6, 4.2, 7),
    c2 = new THREE.ConeGeometry(2, 3.6, 7),
    c3 = new THREE.ConeGeometry(1.3, 3, 7),
    cap = new THREE.ConeGeometry(0.9, 1.6, 7);
  const mg = new THREE.MeshStandardMaterial({color: '#17392f', roughness: 0.9, flatShading: true}),
    ms = new THREE.MeshStandardMaterial({color: '#eaf6fb', roughness: 0.8, flatShading: true}),
    mt = new THREE.MeshStandardMaterial({color: '#3a2a20'});
  const parts = [
    [trunk, mt, 1],
    [c1, mg, 2.8],
    [c2, mg, 4.6],
    [c3, mg, 6.2],
    [cap, ms, 7.3]
  ];
  const inst = parts.map(([g, m]) => {
    const im = new THREE.InstancedMesh(g, m, n);
    im.castShadow = true;
    im.receiveShadow = true;
    sc.add(im);
    return im;
  });
  const M = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    sv = new THREE.Vector3();
  let k = 0,
    tries = 0;
  while (k < n && tries < n * 20) {
    tries++;
    const i = (R() * N) | 0,
      s = T[i],
      side = R() < 0.5 ? -1 : 1,
      off = rr(TW / 2 + 8, TW / 2 + 120) * side;
    const x = s.p.x + s.r.x * off,
      z = s.p.z + s.r.z * off;
    const G = groundY(x, z);
    if (G.d < TW / 2 + 7) continue;
    const sc0 = rr(0.7, 1.5);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6);
    parts.forEach(([g, m, h], pi) => {
      M.compose(new THREE.Vector3(x, G.y - 0.3 + h * sc0, z), q, sv.set(sc0, sc0, sc0));
      inst[pi].setMatrixAt(k, M);
    });
    k++;
  }
  inst.forEach(im => {
    im.count = k;
    im.instanceMatrix.needsUpdate = true;
  });
}
/* lamps */
const bulbMat = new THREE.MeshBasicMaterial({
  color: MAP.lamps ? new THREE.Color(4, 2.6, 1.3) : new THREE.Color('#d8d2c0'),
  toneMapped: !MAP.lamps
});
{
  const poleM = new THREE.MeshStandardMaterial({color: '#2a3138', metalness: 0.6, roughness: 0.4});
  const pool = new THREE.MeshBasicMaterial({
    map: glowTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  for (let i = 0; i < N; i += 42) {
    const s = T[i],
      side = (i / 42) % 2 ? 1 : -1,
      o = s.p.clone().addScaledVector(s.r, (TW / 2 + 1.6) * side);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 6.5, 6), poleM);
    pole.position.set(o.x, o.y + 3.25, o.z);
    pole.castShadow = true;
    sc.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.8), poleM);
    arm.position.set(o.x - s.r.x * side * 0.9, o.y + 6.4, o.z - s.r.z * side * 0.9);
    arm.lookAt(o.x, o.y + 6.4, o.z);
    sc.add(arm);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), bulbMat);
    b.position.set(o.x - s.r.x * side * 1.7, o.y + 6.25, o.z - s.r.z * side * 1.7);
    sc.add(b);
    if (MAP.lamps) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), pool);
      p.rotation.x = -Math.PI / 2;
      p.position.set(b.position.x, s.p.y + 0.06, b.position.z);
      sc.add(p);
    }
  }
}
/* prayer flags + fairy lights */
if (!MAP.city) {
  const cols = ['#2f6fe0', '#f4f6f8', '#e53935', '#2eaa4a', '#ffd21f'];
  const fg = new THREE.PlaneGeometry(0.55, 0.4);
  const mats = cols.map(
    c =>
      new THREE.MeshStandardMaterial({
        color: c,
        side: THREE.DoubleSide,
        roughness: 0.9,
        emissive: c,
        emissiveIntensity: 0.15
      })
  );
  const fairy = new THREE.MeshBasicMaterial({color: new THREE.Color(3, 2.2, 1.2), toneMapped: false}),
    fred = new THREE.MeshBasicMaterial({color: new THREE.Color(3.5, 0.6, 0.5), toneMapped: false}),
    fgreen = new THREE.MeshBasicMaterial({color: new THREE.Color(0.6, 3, 1), toneMapped: false});
  for (let i = 21; i < N; i += 126) {
    const s = T[i],
      a = s.p.clone().addScaledVector(s.r, TW / 2 + 1.2),
      b = s.p.clone().addScaledVector(s.r, -TW / 2 - 1.2);
    a.y += 5.4;
    b.y += 5.4;
    for (const pt of [a, b]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.07, 5.4, 5),
        new THREE.MeshStandardMaterial({color: '#5a4636'})
      );
      pole.position.set(pt.x, pt.y - 2.7, pt.z);
      sc.add(pole);
    }
    const fl = !MAP.lamps || ((i / 126) | 0) % 2 === 0;
    for (let k = 1; k < 22; k++) {
      const t = k / 22,
        p = a.clone().lerp(b, t);
      p.y -= Math.sin(t * Math.PI) * 1.3;
      if (fl) {
        const m = new THREE.Mesh(fg, mats[k % 5]);
        m.position.copy(p);
        m.position.y -= 0.22;
        m.lookAt(p.x + s.t.x, p.y - 0.22, p.z + s.t.z);
        sc.add(m);
      } else {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 5, 4), k % 3 == 0 ? fred : k % 3 == 1 ? fairy : fgreen);
        m.position.copy(p);
        sc.add(m);
      }
    }
  }
}
/* signboards */
function board(lines, bg = '#0f5a3c', fg = '#ffffff') {
  return canvasTex(
    512,
    256,
    (x, w, h) => {
      x.fillStyle = bg;
      x.beginPath();
      x.roundRect(6, 6, w - 12, h - 12, 22);
      x.fill();
      x.strokeStyle = fg;
      x.lineWidth = 8;
      x.beginPath();
      x.roundRect(20, 20, w - 40, h - 40, 14);
      x.stroke();
      x.fillStyle = fg;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.font = 'italic 900 64px Inter, sans-serif';
      x.fillText(lines[0], w / 2, lines[1] ? h * 0.4 : h / 2);
      if (lines[1]) {
        x.font = '800 38px Inter, sans-serif';
        x.fillText(lines[1], w / 2, h * 0.68);
      }
    },
    false
  );
}
{
  const items = [
    [['MAGGI POINT', '2 KM AHEAD']],
    [['ROHTANG 51', 'NO CHAINS? NO ENTRY'], '#1a4fa0'],
    [['HORN OK', 'PLEASE'], '#c0392b'],
    [['SLIDE ZONE', 'PAINT THE SNOW'], '#111827', '#ffd21f'],
    [['MANALI', 'CITY OF DRIFTS'], '#0f5a3c'],
    [['DRIVE SLOW', 'OR DRIFT FAST'], '#1a4fa0'],
    [['CHAI ₹20', 'MAGGI ₹60'], '#7a3b0c'],
    [['SOLANG', 'VALLEY →'], '#0f5a3c']
  ];
  (MAP.signs || items).forEach(([l, bg, fg], k) => {
    const i = (((k * N) / items.length + 90) | 0) % N,
      s = T[i],
      o = s.p.clone().addScaledVector(s.r, TW / 2 + 4.2);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.5), new THREE.MeshBasicMaterial({map: board(l, bg, fg)}));
    m.position.set(o.x, o.y + 3.6, o.z);
    m.lookAt(o.x - s.t.x * 6 - s.r.x * 3, o.y + 3.6, o.z - s.t.z * 6 - s.r.z * 3);
    sc.add(m);
    for (const d of [-1.9, 1.9]) {
      const p = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 2.4, 5),
        new THREE.MeshStandardMaterial({color: '#444'})
      );
      p.position.copy(m.position).add(new THREE.Vector3(0, -2.4, 0));
      p.position.x += Math.cos(m.rotation.y) * d;
      p.position.z -= Math.sin(m.rotation.y) * d;
      sc.add(p);
    }
  });
}
/* houses */
if (!MAP.city) {
  const wall = new THREE.MeshStandardMaterial({color: '#6b4a3a', roughness: 0.9}),
    roof = new THREE.MeshStandardMaterial({color: '#dfeef5', roughness: 0.8}),
    win = new THREE.MeshBasicMaterial({
      color: MAP.lamps ? new THREE.Color(3, 1.9, 0.9) : new THREE.Color('#4a5866'),
      toneMapped: !MAP.lamps
    });
  const W = BX.b - BX.a,
    H = BX.d - BX.c,
    spots = [
      [BX.b + 90, CZ - H * 0.2],
      [BX.b + 70, CZ + H * 0.3],
      [CX, BX.c - 90],
      [BX.a - 90, CZ + H * 0.3],
      [BX.a - 80, CZ - H * 0.2],
      [CX - W * 0.2, BX.d + 90]
    ];
  for (const [cx, cz] of spots)
    for (let k = 0; k < 14; k++) {
      const x = cx + rr(-60, 60),
        z = cz + rr(-60, 60),
        G = groundY(x, z);
      if (G.d < 40) continue;
      const w = rr(5, 9),
        h = rr(4, 8),
        dd = rr(5, 8),
        g = new THREE.Group();
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), wall);
      b.position.y = h / 2;
      b.castShadow = true;
      g.add(b);
      const r = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, dd) * 0.78, 3, 4), roof);
      r.position.y = h + 1.4;
      r.rotation.y = Math.PI / 4;
      g.add(r);
      for (let wy = 1.6; wy < h - 1; wy += 2.4)
        for (const side of [-1, 1])
          if (R() < 0.75) {
            const wm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.1), win);
            wm.position.set(rr(-w / 3, w / 3), wy, side * (dd / 2 + 0.02));
            if (side < 0) wm.rotation.y = Math.PI;
            g.add(wm);
          }
      g.position.set(x, G.y - 0.5, z);
      g.rotation.y = R() * 6;
      sc.add(g);
    }
}
/* snowfall */
const SNOWN = Math.round((touch ? 1400 : 2600) * MAP.snow);
const snowG = new THREE.BufferGeometry(),
  snowP = new Float32Array(SNOWN * 3);
for (let i = 0; i < SNOWN; i++) {
  snowP[i * 3] = rr(-60, 60);
  snowP[i * 3 + 1] = rr(0, 40);
  snowP[i * 3 + 2] = rr(-60, 60);
}
snowG.setAttribute('position', new THREE.BufferAttribute(snowP, 3));
const snow = new THREE.Points(
  snowG,
  new THREE.PointsMaterial({
    color: '#ffffff',
    size: 0.13,
    map: flakeTex,
    transparent: true,
    opacity: 0.9,
    depthWrite: false
  })
);
sc.add(snow);
