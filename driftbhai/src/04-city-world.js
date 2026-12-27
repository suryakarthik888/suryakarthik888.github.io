/* 04-city-world.js — City maps: flyovers, buildings, sea/coast, palms, Marine Drive necklace, traffic models */
/* ---------- city worlds: buildings, sea + coast, flyovers, traffic ---------- */
const TRAF = [],
  FLY = [];
let SEA = null;
if (MAP.city) {
  const night = !!MAP.night,
    inSea = (x, z) => MAP.coastZ && z > MAP.coastZ(x);
  /* flyovers first so buildings keep clear of them */
  if (MAP.city === 'blr') {
    const picks = [],
      axis = (i, fi) => {
        const s = T[i],
          an = (fi % 2 ? -1 : 1) * 1.25;
        return s.t.clone().multiplyScalar(Math.cos(an)).addScaledVector(s.r, Math.sin(an)).normalize();
      };
    const clear = (i, fi) => {
      const A = axis(i, fi),
        C = T[i].p;
      for (let d = -96; d <= 96; d += 5) {
        if (Math.abs(d) < 13) continue;
        const x = C.x + A.x * d,
          z = C.z + A.z * d,
          j = nearest(x, z, null);
        if (Math.hypot(T[j].p.x - x, T[j].p.z - z) < TW / 2 + 3) return false;
        if (Math.hypot(x - T[0].p.x, z - T[0].p.z) < 30) return false;
      }
      return true;
    };
    for (let i = 300; i < N - 200; i += 5) {
      if (Math.abs(T[i].k) < 0.12 && picks.every(j => Math.abs(i - j) > 420) && clear(i, picks.length)) picks.push(i);
      if (picks.length >= 3) break;
    }
    const con = new THREE.MeshStandardMaterial({color: '#8d9298', roughness: 0.9}),
      dk = new THREE.MeshStandardMaterial({color: '#4d535a', roughness: 0.9}),
      rail = new THREE.MeshStandardMaterial({color: '#c9ced3', roughness: 0.7}),
      ys = new THREE.MeshStandardMaterial({color: '#e8c21a', roughness: 0.7});
    const H = 8.2,
      L = 70;
    picks.forEach((i, fi) => {
      const s = T[i],
        an = (fi % 2 ? -1 : 1) * 1.25,
        A = s.t.clone().multiplyScalar(Math.cos(an)).addScaledVector(s.r, Math.sin(an)).normalize(),
        C = s.p.clone(),
        ry = Math.atan2(A.x, A.z);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(12, 1.2, L), con);
      deck.position.set(C.x, C.y + H, C.z);
      deck.rotation.y = ry;
      deck.castShadow = true;
      deck.receiveShadow = true;
      sc.add(deck);
      const under = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.5, L), dk);
      under.position.set(C.x, C.y + H - 0.8, C.z);
      under.rotation.y = ry;
      sc.add(under);
      for (const sd of [-1, 1]) {
        const rl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.0, L), rail);
        const o = new THREE.Vector3(Math.cos(ry), 0, -Math.sin(ry)).multiplyScalar(sd * 5.85);
        rl.position.set(C.x + o.x, C.y + H + 1.1, C.z + o.z);
        rl.rotation.y = ry;
        sc.add(rl);
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.18, L), ys);
        st.position.copy(rl.position);
        st.position.y -= 0.35;
        st.rotation.y = ry;
        sc.add(st);
      }
      for (const e of [-1, 1]) {
        const rp = new THREE.Mesh(new THREE.BoxGeometry(12, 1.2, 30), con);
        rp.rotation.order = 'YXZ';
        rp.rotation.y = ry;
        rp.rotation.x = e * Math.atan(H / 30);
        const m = C.clone().addScaledVector(A, e * (L / 2 + 14));
        rp.position.set(m.x, C.y + H / 2, m.z);
        rp.castShadow = true;
        sc.add(rp);
      }
      for (let d = -L / 2 + 6; d <= L / 2 - 6; d += 14) {
        const P = C.clone().addScaledVector(A, d),
          j = nearest(P.x, P.z, null);
        if (Math.hypot(T[j].p.x - P.x, T[j].p.z - P.z) < TW / 2 + 2.6) continue;
        const pl = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.1, H - 0.6, 12), con);
        pl.position.set(P.x, C.y + (H - 0.6) / 2, P.z);
        pl.castShadow = true;
        sc.add(pl);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(8, 1, 2), con);
        cap.position.set(P.x, C.y + H - 1, P.z);
        cap.rotation.y = ry;
        sc.add(cap);
      }
      const sg = new THREE.Mesh(
        new THREE.PlaneGeometry(7, 1.6),
        new THREE.MeshBasicMaterial({
          map: board([['SILK BOARD →'], ['HEBBAL ↑'], ['MARATHAHALLI ↗']][fi], '#0f5a3c'),
          side: THREE.DoubleSide
        })
      );
      sg.position.set(C.x, C.y + H - 1.1, C.z);
      sg.lookAt(C.x - s.t.x * 10, C.y + H - 1.1, C.z - s.t.z * 10);
      sg.position.addScaledVector(s.t, -6.4);
      sc.add(sg);
      const cars = [];
      FLY.push({C, A, ry, L, H, cars});
    });
  }
  const nearFly = (x, z) =>
    FLY.some(f => {
      const dx = x - f.C.x,
        dz = z - f.C.z,
        a = dx * f.A.x + dz * f.A.z,
        l = Math.abs(dx * f.A.z - dz * f.A.x);
      return Math.abs(a) < f.L / 2 + 32 && l < 16;
    });
  /* buildings, 3 height bands so windows keep their proportions */
  const wtex = lit =>
    canvasTex(64, 128, (x, w, h) => {
      x.fillStyle = MAP.facade || '#1c222b';
      x.fillRect(0, 0, w, h);
      for (let r = 0; r < 16; r++)
        for (let c = 0; c < 4; c++) {
          const on = R() < lit;
          x.fillStyle = on ? pick(['#ffd27a', '#ffe7b0', '#cfe8ff', '#ffd27a']) : night ? '#262d37' : '#5d6b78';
          x.fillRect(5 + c * 15, 4 + r * 7.9, 9, 4.6);
        }
    });
  const bands = [
      [7, 13],
      [16, 28],
      [30, 52]
    ],
    base = wtex(night ? 0.42 : 0.25),
    box = new THREE.BoxGeometry(1, 1, 1);
  box.translate(0, 0.5, 0);
  const mats = bands.map(([a, b]) => {
    const t = base.clone();
    t.needsUpdate = true;
    t.repeat.set(2, (a + b) / 2 / 8);
    return new THREE.MeshStandardMaterial({
      map: t,
      emissiveMap: t,
      emissive: '#ffffff',
      emissiveIntensity: night ? 0.85 : 0.08,
      roughness: 0.85
    });
  });
  const tot = touch ? (MAP.city === 'blr' ? 300 : 220) : MAP.city === 'blr' ? 520 : 380,
    ims = mats.map(m => {
      const im = new THREE.InstancedMesh(box, m, tot);
      im.castShadow = true;
      im.receiveShadow = true;
      sc.add(im);
      return im;
    }),
    cnt = [0, 0, 0];
  const tints = MAP.tints || ['#ffffff', '#e8ecf2', '#d8dde6', '#f2ead8', '#cfd8e3'],
    M = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    col = new THREE.Color();
  let tries = 0,
    made = 0;
  while (made < tot && tries < tot * 25) {
    tries++;
    const i = (R() * N) | 0,
      s = T[i],
      side = R() < 0.5 ? -1 : 1,
      off = rr(TW / 2 + 11, TW / 2 + (MAP.city === 'mum' ? 40 : 85)) * side,
      x = s.p.x + s.r.x * off,
      z = s.p.z + s.r.z * off;
    const w = rr(9, 17),
      dd = rr(9, 17),
      G = groundY(x, z);
    if (G.d < TW / 2 + 5 + Math.max(w, dd) * 0.72) continue;
    if (MAP.coastZ && z > MAP.coastZ(x) - 26) continue;
    if (FLY.length && nearFly(x, z)) continue;
    const bi = MAP.city === 'mum' ? (R() < 0.75 ? 1 : 0) : R() < 0.45 ? 0 : R() < 0.75 ? 1 : 2;
    const [ha, hb] = bands[bi];
    if (cnt[bi] >= tot) continue;
    const h = rr(ha, hb);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(s.t.x, s.t.z));
    M.compose(new THREE.Vector3(x, G.y - 0.4, z), q, new THREE.Vector3(w, h, dd));
    ims[bi].setMatrixAt(cnt[bi], M);
    ims[bi].setColorAt(cnt[bi], col.set(pick(tints)));
    cnt[bi]++;
    made++;
    if (night && bi === 2 && R() < 0.6) {
      const rl = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 6, 4),
        new THREE.MeshBasicMaterial({color: new THREE.Color(4, 0.3, 0.2), toneMapped: false})
      );
      rl.position.set(x, G.y + h, z);
      sc.add(rl);
    }
  }
  ims.forEach((im, k) => {
    im.count = cnt[k];
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  });
  /* sea, foam line, beach props */
  if (MAP.coastZ) {
    const WY = -1.3,
      sh = new THREE.Shape();
    sh.moveTo(-2600, MAP.coastZ(-2600));
    for (let x = -2600; x <= 2600; x += 20) sh.lineTo(x, MAP.coastZ(x));
    sh.lineTo(2600, 3600);
    sh.lineTo(-2600, 3600);
    const st = canvasTex(256, 256, (x, w, h) => {
      x.fillStyle = MAP.sea;
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) {
        x.strokeStyle = `rgba(255,255,255,${R() * 0.1})`;
        x.lineWidth = rr(1, 2.4);
        x.beginPath();
        const y = R() * h,
          x0 = R() * w;
        x.moveTo(x0, y);
        x.quadraticCurveTo(x0 + 14, y - 3, x0 + 28, y);
        x.stroke();
      }
    });
    st.repeat.set(1 / 26, 1 / 26);
    const sg = new THREE.ShapeGeometry(sh);
    sg.rotateX(Math.PI / 2);
    const sea = new THREE.Mesh(
      sg,
      new THREE.MeshStandardMaterial({map: st, roughness: 0.55, metalness: 0, side: THREE.DoubleSide})
    );
    sea.position.y = WY;
    sea.receiveShadow = true;
    sc.add(sea);
    const fp = [],
      fi = [];
    let n = 0;
    for (let x = -1400; x <= 1400; x += 6) {
      const z = MAP.coastZ(x);
      fp.push(x, WY + 0.06, z - 1.2, x, WY + 0.06, z + 2.6);
      if (n) fi.push((n - 1) * 2, (n - 1) * 2 + 1, n * 2, (n - 1) * 2 + 1, n * 2 + 1, n * 2);
      n++;
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
    fg.setIndex(fi);
    const foamM = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    sc.add(new THREE.Mesh(fg, foamM));
    SEA = {st, foamM, t: 0};
    if (MAP.city === 'vzg') {
      const np = 70,
        trunk = new THREE.CylinderGeometry(0.16, 0.27, 7, 6),
        leaf = new THREE.PlaneGeometry(0.95, 3.8);
      leaf.translate(0, 1.9, 0);
      const ti = new THREE.InstancedMesh(trunk, new THREE.MeshStandardMaterial({color: '#7a5a3a', roughness: 1}), np),
        li = new THREE.InstancedMesh(
          leaf,
          new THREE.MeshStandardMaterial({color: '#2f7a3a', roughness: 0.9, side: THREE.DoubleSide}),
          np * 8
        );
      ti.castShadow = li.castShadow = true;
      sc.add(ti, li);
      let k = 0;
      for (let x = -700; x <= 700 && k < np; x += rr(9, 16)) {
        const z = MAP.coastZ(x) - rr(5, 13),
          G = groundY(x, z);
        if (G.d < TW / 2 + 4) continue;
        const lean = rr(-0.15, 0.15);
        q.setFromEuler(new THREE.Euler(lean, 0, rr(-0.12, 0.12)));
        M.compose(new THREE.Vector3(x, G.y + 3.3, z), q, new THREE.Vector3(1, 1, 1));
        ti.setMatrixAt(k, M);
        for (let j = 0; j < 8; j++) {
          q.setFromEuler(new THREE.Euler(0, (j / 8) * 6.283 + rr(0, 0.4), 1.05 + rr(-0.15, 0.2), 'YZX'));
          M.compose(new THREE.Vector3(x + Math.sin(lean) * 0, G.y + 6.8, z), q, new THREE.Vector3(1, 1, 1));
          li.setMatrixAt(k * 8 + j, M);
        }
        k++;
      }
      ti.count = k;
      li.count = k * 8;
    }
    if (MAP.city === 'mum') {
      const tg = new THREE.TetrahedronGeometry(1.3),
        tm = new THREE.InstancedMesh(
          tg,
          new THREE.MeshStandardMaterial({color: '#7d8186', roughness: 1, flatShading: true}),
          900
        );
      sc.add(tm);
      let k = 0;
      for (let x = -900; x <= 900 && k < 900; x += 1.6) {
        for (let r = 0; r < 2; r++) {
          const z = MAP.coastZ(x) + rr(0.2, 3.2);
          q.setFromEuler(new THREE.Euler(rr(0, 6), rr(0, 6), rr(0, 6)));
          M.compose(new THREE.Vector3(x + rr(-0.6, 0.6), WY + 0.3, z), q, new THREE.Vector3(1, 1, 1));
          tm.setMatrixAt(k++, M);
        }
      }
      tm.count = k;
      /* the Queen's Necklace: tight row of warm lamps on the promenade, with reflections on the water */
      const pole = new THREE.MeshStandardMaterial({color: '#2a3138', roughness: 0.6}),
        bm = new THREE.MeshBasicMaterial({color: new THREE.Color(4, 2.7, 1.2), toneMapped: false}),
        refl = new THREE.MeshBasicMaterial({
          map: glowTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          color: '#ffb45a'
        });
      for (let x = -560; x <= 560; x += 13) {
        const z = MAP.coastZ(x) - 2.4,
          G = groundY(x, z);
        if (G.d < TW / 2 + 1.5) continue;
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.6, 5), pole);
        p.position.set(x, G.y + 2.8, z);
        sc.add(p);
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), bm);
        b.position.set(x, G.y + 5.7, z);
        sc.add(b);
        const r = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 16), refl);
        r.rotation.x = -Math.PI / 2;
        r.position.set(x, WY + 0.08, z + 11);
        sc.add(r);
      }
    }
  }
  /* traffic on the racing line */
  const glowM = (r, g, b) => new THREE.MeshBasicMaterial({color: new THREE.Color(r, g, b), toneMapped: false}),
    HL = glowM(3, 3, 2.6),
    TL = glowM(3, 0.2, 0.2);
  const wheelsOn = (g, pts, r = 0.33) => {
    const wg = new THREE.CylinderGeometry(r, r, 0.24, 12);
    wg.rotateZ(Math.PI / 2);
    const wm = new THREE.MeshStandardMaterial({color: '#15171a', roughness: 0.9});
    pts.forEach(([x, z]) => {
      const w = new THREE.Mesh(wg, wm);
      w.position.set(x, r, z);
      g.add(w);
    });
  };
  const BX3 = (g, w, h, d, x, y, z, m) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    o.castShadow = true;
    g.add(o);
    return o;
  };
  function auto() {
    const g = new THREE.Group(),
      gm = new THREE.MeshStandardMaterial({color: '#1f7a3a', roughness: 0.6}),
      ym = new THREE.MeshStandardMaterial({color: '#f2c21a', roughness: 0.6}),
      bk = new THREE.MeshStandardMaterial({color: '#15171a', roughness: 0.8});
    BX3(g, 1.35, 0.75, 2.5, 0, 0.7, 0, gm);
    BX3(g, 1.42, 0.12, 2.2, 0, 1.88, -0.15, ym);
    BX3(g, 1.38, 0.9, 0.1, 0, 1.45, -1.2, ym);
    for (const s of [-1, 1]) BX3(g, 0.08, 0.9, 0.08, s * 0.66, 1.45, 0.85, bk);
    BX3(g, 1.2, 0.5, 0.08, 0, 1.55, 1.0, new THREE.MeshStandardMaterial({color: '#0c1520', roughness: 0.2}));
    BX3(g, 0.6, 0.5, 0.4, 0, 0.65, 1.35, gm);
    BX3(g, 0.22, 0.14, 0.05, 0, 0.95, 1.56, HL);
    for (const s of [-1, 1]) BX3(g, 0.16, 0.1, 0.05, s * 0.5, 0.8, -1.27, TL);
    wheelsOn(
      g,
      [
        [0, 1.15],
        [-0.6, -0.85],
        [0.6, -0.85]
      ],
      0.28
    );
    return {g, len: 2.9, w: 1.45};
  }
  function bus() {
    const g = new THREE.Group(),
      bc = MAP.city === 'mum' ? '#c62828' : '#2d6cdf',
      bm = new THREE.MeshStandardMaterial({color: bc, roughness: 0.55}),
      wm = new THREE.MeshStandardMaterial({color: '#f4f4f4', roughness: 0.6}),
      gl = new THREE.MeshStandardMaterial({
        color: '#0e1620',
        roughness: 0.2,
        emissive: night ? '#ffd9a0' : '#000',
        emissiveIntensity: night ? 0.35 : 0
      });
    BX3(g, 2.5, 2.6, 10.5, 0, 1.75, 0, bm);
    BX3(g, 2.52, 0.35, 10.52, 0, 1.0, 0, wm);
    BX3(g, 2.54, 0.9, 9.2, 0, 2.35, -0.3, gl);
    BX3(g, 2.3, 1.2, 0.06, 0, 2.3, 5.26, gl);
    const rt = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 0.36),
      new THREE.MeshBasicMaterial({
        map: canvasTex(
          128,
          32,
          (x, w, h) => {
            x.fillStyle = '#111';
            x.fillRect(0, 0, w, h);
            x.fillStyle = '#ff9a1a';
            x.font = '900 24px Inter, sans-serif';
            x.textAlign = 'center';
            x.textBaseline = 'middle';
            x.fillText(MAP.city === 'mum' ? '123 CST' : '500D', w / 2, h / 2 + 1);
          },
          false
        )
      })
    );
    rt.position.set(0, 3.1, 5.27);
    g.add(rt);
    for (const s of [-1, 1]) {
      BX3(g, 0.3, 0.2, 0.05, s * 0.95, 0.8, 5.27, HL);
      BX3(g, 0.3, 0.3, 0.05, s * 1.0, 1.2, -5.27, TL);
    }
    wheelsOn(
      g,
      [
        [1.05, 3.6],
        [-1.05, 3.6],
        [1.05, -3.4],
        [-1.05, -3.4]
      ],
      0.5
    );
    return {g, len: 10.6, w: 2.6};
  }
  function sedan() {
    const g = new THREE.Group(),
      mum = MAP.city === 'mum',
      c = mum ? '#141518' : pick(['#e9edf1', '#9aa1a9', '#d9262e', '#2f6fe0', '#15181d', '#7a2b2b']),
      m = new THREE.MeshStandardMaterial({color: c, roughness: 0.5});
    BX3(g, 1.75, 0.7, 4.2, 0, 0.75, 0, m);
    BX3(g, 1.55, 0.6, 2.1, 0, 1.4, -0.2, mum ? new THREE.MeshStandardMaterial({color: '#f2c21a', roughness: 0.6}) : m);
    BX3(g, 1.57, 0.45, 1.9, 0, 1.42, -0.2, new THREE.MeshStandardMaterial({color: '#0c1520', roughness: 0.2}));
    for (const s of [-1, 1]) {
      BX3(g, 0.34, 0.14, 0.05, s * 0.6, 0.85, 2.11, HL);
      BX3(g, 0.3, 0.16, 0.05, s * 0.62, 0.9, -2.11, TL);
    }
    wheelsOn(g, [
      [0.82, 1.35],
      [-0.82, 1.35],
      [0.82, -1.35],
      [-0.82, -1.35]
    ]);
    return {g, len: 4.3, w: 1.8};
  }
  const mix =
    MAP.city === 'blr'
      ? ['a', 'c', 'a', 'b', 'c', 'a', 'c', 'a', 'c', 'b', 'a', 'c', 'a', 'c', 'b', 'a', 'c', 'a', 'c', 'a']
      : MAP.city === 'mum'
        ? ['c', 'c', 'c', 'c', 'c', 'b', 'a']
        : ['a', 'a', 'a', 'c', 'c'];
  FLY.forEach(fo => {
    for (let k = 0; k < 10; k++) {
      const t = k % 5 === 2 ? 'b' : k % 3 === 0 ? 'a' : 'c',
        v = t === 'a' ? auto() : t === 'b' ? bus() : sedan();
      bake(v.g, {noShadow: true});
      sc.add(v.g);
      const dir = k % 2 ? 1 : -1;
      fo.cars.push({
        g: v.g,
        d: -fo.L / 2 - 28 + ((k * 13.7) % (fo.L + 56)),
        dir,
        lane: dir * (k % 4 < 2 ? 1.6 : 4.2),
        v: t === 'b' ? rr(5, 7) : rr(6, 10)
      });
    }
  });
  mix.length = 0;
  mix.forEach((k, j) => {
    const v = k === 'a' ? auto() : k === 'b' ? bus() : sedan();
    v.g.traverse(o => {
      if (o.isMesh) o.castShadow = true;
    });
    sc.add(v.g);
    TRAF.push({
      ...v,
      s: 260 + (j * (N - 420)) / mix.length + rr(-30, 30),
      lane: pick([-4.6, 0, 4.6]),
      v: k === 'b' ? rr(8, 10) : k === 'a' ? rr(9, 12) : rr(11, 15),
      hit: 0,
      talk: 0,
      auto: k === 'a'
    });
  });
}
function horn() {
  if (!AC || muted) return;
  const t = AC.currentTime;
  [420, 520].forEach(f => {
    const o = AC.createOscillator(),
      g = AC.createGain();
    o.type = 'square';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.02);
    g.gain.setValueAtTime(0.05, t + 0.22);
    g.gain.linearRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g);
    g.connect(AC.master);
    o.start(t);
    o.stop(t + 0.32);
  });
}
const HORN_LINES = [
  'HORN OK PLEASE!',
  'ABE, SIGNAL DEKH!',
  'POOM POOM!',
  'DRIFT KARNA HAI TOH ORR JAO!',
  'MEETER PE CHALO!',
  'OYE HERO!'
];
function stepTraffic(dt) {
  for (const v of TRAF) {
    v.s = (v.s + (v.v * dt) / SEG) % N;
    const i = Math.floor(v.s),
      f = v.s % 1,
      a = T[i],
      c = T[(i + 1) % N];
    const x = lerp(a.p.x, c.p.x, f) + a.r.x * v.lane,
      z = lerp(a.p.z, c.p.z, f) + a.r.z * v.lane;
    v.g.position.set(x, lerp(a.p.y, c.p.y, f), z);
    v.g.rotation.y = Math.atan2(a.t.x, a.t.z);
    if (v.auto) v.g.rotation.z = Math.sin(performance.now() * 0.012 + v.s) * 0.02;
    if (mode !== 'race') continue;
    const dx = S.x - x,
      dz = S.z - z,
      al = dx * a.t.x + dz * a.t.z,
      lt = dx * a.r.x + dz * a.r.z,
      ha = v.len / 2 + 1.7,
      hl = v.w / 2 + 0.95;
    if (Math.abs(al) < ha && Math.abs(lt) < hl) {
      const pl = hl - Math.abs(lt),
        pa = ha - Math.abs(al);
      if (pl < pa) {
        const sg = Math.sign(lt) || 1;
        S.x += a.r.x * sg * pl;
        S.z += a.r.z * sg * pl;
        const vn = S.vx * a.r.x + S.vz * a.r.z;
        if (vn * sg < 0) {
          S.vx -= a.r.x * vn * 1.3;
          S.vz -= a.r.z * vn * 1.3;
        }
      } else {
        const sg = Math.sign(al) || 1;
        S.x += a.t.x * sg * pa;
        S.z += a.t.z * sg * pa;
        const vt = S.vx * a.t.x + S.vz * a.t.z - v.v;
        if (vt * sg < 0) {
          S.vx -= a.t.x * vt * 1.2;
          S.vz -= a.t.z * vt * 1.2;
        }
      }
      S.vx *= 0.94;
      S.vz *= 0.94;
      if (v.hit <= 0) {
        v.hit = 1.6;
        shake = 0.3;
        horn();
        bubble(v.g, pick(HORN_LINES), 1.5);
      }
    }
    if (v.hit > 0) v.hit -= dt;
    const dd = Math.hypot(dx, dz);
    if (dd < 26 && dd > 8 && (v.talk -= dt) <= 0 && R() < 0.01) {
      v.talk = 8;
      horn();
    }
  }
  for (const fo of FLY)
    for (const c of fo.cars) {
      c.d += c.dir * c.v * dt;
      if (c.d > fo.L / 2 + 28) c.d = -fo.L / 2 - 28;
      if (c.d < -fo.L / 2 - 28) c.d = fo.L / 2 + 28;
      const e = Math.abs(c.d) > fo.L / 2 ? (Math.abs(c.d) - fo.L / 2) / 30 : 0;
      const o = new THREE.Vector3(Math.cos(fo.ry), 0, -Math.sin(fo.ry)).multiplyScalar(c.lane);
      c.g.position.set(
        fo.C.x + fo.A.x * c.d + o.x,
        fo.C.y + fo.H * (1 - e) + 0.6 - (e ? 0 : 0),
        fo.C.z + fo.A.z * c.d + o.z
      );
      c.g.rotation.y = fo.ry + (c.dir < 0 ? Math.PI : 0);
    }
  if (SEA) {
    SEA.t += dt;
    SEA.st.offset.x += dt * 0.004;
    SEA.st.offset.y += dt * 0.002;
    SEA.foamM.opacity = 0.35 + Math.sin(SEA.t * 1.3) * 0.18;
  }
}
