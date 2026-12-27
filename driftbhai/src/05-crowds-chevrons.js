/* 05-crowds-chevrons.js — People models, LED corner chevrons, crowds behind barricades */
/* ---------- people (crowds + bikers) ---------- */
const skinC = ['#c98a5b', '#a86b42', '#e0b48a', '#8a5434'],
  jackC = ['#e53935', '#2f6fe0', '#ffd21f', '#2eaa4a', '#ff7a1a', '#e83e8c', '#7b4bd6', '#f4f6f8'];
function person(jacket, hat) {
  const g = new THREE.Group();
  const jm = new THREE.MeshStandardMaterial({color: jacket, roughness: 0.8});
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.55, 3, 8), jm);
  body.position.y = 0.95;
  body.castShadow = true;
  g.add(body);
  const legs = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.2, 0.6, 6),
    new THREE.MeshStandardMaterial({color: '#2a2f3a'})
  );
  legs.position.y = 0.3;
  g.add(legs);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 8),
    new THREE.MeshStandardMaterial({color: pick(skinC), roughness: 0.7})
  );
  head.position.y = 1.55;
  g.add(head);
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.21, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({color: hat, roughness: 0.9})
  );
  cap.position.y = 1.58;
  g.add(cap);
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.5, 2, 6), jm);
  arm.position.set(0.32, 1.25, 0);
  arm.rotation.z = -2.6;
  g.add(arm);
  g.userData.arm = arm;
  return g;
}
const crowds = [],
  CHEV = [];
{
  const wrapD = (a, b) => {
      const d = Math.abs(a - b);
      return Math.min(d, N - d);
    },
    safe = (x, z, m) => {
      const j = nearest(x, z, null);
      return Math.hypot(T[j].p.x - x, T[j].p.z - z) >= m;
    },
    at = (j, off) => {
      j = ((j % N) + N) % N;
      return T[j].p.clone().addScaledVector(T[j].r, off);
    };
  /* sharp corners get NFS-style LED chevrons on the outside edge */
  const ks = [];
  for (let i = 0; i < N; i++) ks.push([Math.abs(T[i].k), i]);
  ks.sort((a, b) => b[0] - a[0]);
  const corners = [];
  for (const [k, i] of ks) {
    if (k < 0.32) break;
    if (corners.every(j => wrapD(i, j) > 150)) corners.push(i);
    if (corners.length >= 9) break;
  }
  const chevTex = dir =>
    canvasTex(
      160,
      100,
      (x, w, h) => {
        x.fillStyle = '#07080a';
        x.fillRect(0, 0, w, h);
        x.strokeStyle = '#2a2d33';
        x.lineWidth = 6;
        x.strokeRect(3, 3, w - 6, h - 6);
        const path = new Path2D();
        const c = o => {
          const s = dir;
          path.moveTo(w / 2 + s * (o + 18), 12);
          path.lineTo(w / 2 + s * (o - 22), h / 2);
          path.lineTo(w / 2 + s * (o + 18), h - 12);
          path.lineTo(w / 2 + s * (o + 40), h - 12);
          path.lineTo(w / 2 + s * o, h / 2);
          path.lineTo(w / 2 + s * (o + 40), 12);
          path.closePath();
        };
        c(-34);
        c(14);
        x.fillStyle = '#fff';
        for (let yy = 8; yy < h - 6; yy += 7)
          for (let xx = 8; xx < w - 6; xx += 7)
            if (x.isPointInPath(path, xx, yy)) {
              x.beginPath();
              x.arc(xx, yy, 2.6, 0, 7);
              x.fill();
            }
      },
      false
    );
  const texL = chevTex(-1),
    texR = chevTex(1),
    postM = new THREE.MeshStandardMaterial({color: '#2a2f36', roughness: 0.6}),
    backM = new THREE.MeshStandardMaterial({color: '#121418', roughness: 0.7}),
    postG = new THREE.CylinderGeometry(0.06, 0.06, 1.5, 6),
    backG = new THREE.BoxGeometry(1.7, 1.12, 0.1),
    faceG = new THREE.PlaneGeometry(1.6, 1.0);
  const zones = [];
  corners.forEach((i, ci) => {
    const side = T[i].k > 0 ? -1 : 1,
      off = (MAP.city ? TW / 2 + 2.4 : TW / 2 + 3.3) * side;
    let n = 0;
    zones.push(i);
    for (let d = -40; d <= 40; d += 8) {
      const j = (((i + d) % N) + N) % N,
        o = at(j, off);
      if (!safe(o.x, o.z, TW / 2 + 1.4)) continue;
      if (MAP.coastZ && o.z > MAP.coastZ(o.x) - 3) continue;
      const g = new THREE.Group(),
        yy = T[j].p.y + (MAP.city ? 0.22 : 0.45);
      g.position.set(o.x, yy, o.z);
      const pst = new THREE.Mesh(postG, postM);
      pst.position.y = 0.75;
      g.add(pst);
      const bk = new THREE.Mesh(backG, backM);
      bk.position.y = 1.9;
      bk.castShadow = true;
      g.add(bk);
      const m = new THREE.MeshBasicMaterial({
        map: T[i].k > 0 ? texL : texR,
        color: new THREE.Color(0.5, 0.16, 0.02),
        toneMapped: false
      });
      const f = new THREE.Mesh(faceG, m);
      f.position.set(0, 1.9, 0.056);
      g.add(f);
      g.lookAt(o.x - T[j].t.x * 4 - T[j].r.x * side * 1.6, yy, o.z - T[j].t.z * 4 - T[j].r.z * side * 1.6);
      sc.add(g);
      CHEV.push({m, n: n++, c: ci, i: j});
    }
  });
  /* audiences on the straights, behind barricades that follow the road edge */
  const flagC = ['#ffd21f', '#e53935', '#2f6fe0', '#2eaa4a'],
    NG = MAP.city ? 10 : 7,
    chosen = [];
  for (let g = 0; g < NG; g++) {
    let i = Math.round(((g + 0.55) * N) / NG);
    for (let t = 0; t < 120; t++) {
      const c = (i + t) % N;
      if (zones.every(z => wrapD(c, z) > 60) && wrapD(c, 0) > 60) {
        i = c;
        break;
      }
    }
    chosen.push(i);
  }
  const barM = new THREE.MeshStandardMaterial({
      map: canvasTex(
        128,
        32,
        (x, w, h) => {
          for (let i = 0; i < 8; i++) {
            x.fillStyle = i % 2 ? (MAP.city ? '#16181b' : '#d9262e') : MAP.city ? '#f2c21a' : '#f4f6f8';
            x.beginPath();
            x.moveTo(i * 16, h);
            x.lineTo(i * 16 + 16, 0);
            x.lineTo(i * 16 + 32, 0);
            x.lineTo(i * 16 + 16, h);
            x.fill();
          }
        },
        false
      ),
      roughness: 0.7
    }),
    bpM = new THREE.MeshStandardMaterial({color: '#9aa1a9', metalness: 0.5, roughness: 0.5}),
    barG = new THREE.BoxGeometry(2.3, 0.42, 0.06),
    bpG = new THREE.BoxGeometry(0.07, 1.05, 0.07),
    footG = new THREE.BoxGeometry(0.07, 0.05, 0.7);
  chosen.forEach((i, gi) => {
    let side = gi % 2 ? 1 : -1;
    {
      const o = at(i, (TW / 2 + 3) * side);
      if ((MAP.coastZ && o.z > MAP.coastZ(o.x) - 28) || !safe(o.x, o.z, TW / 2 + 2)) side = -side;
    }
    const grp = new THREE.Group(),
      people = [],
      bo = (MAP.city ? TW / 2 + 1.05 : TW / 2 + 4.6) * side,
      st = Math.max(1, Math.round(2.4 / SEG));
    for (let d = -Math.round(17 / SEG); d <= Math.round(17 / SEG); d += st) {
      const j = (((i + d) % N) + N) % N,
        o = at(j, bo);
      if (!safe(o.x, o.z, TW / 2 + 0.9)) continue;
      const yy = T[j].p.y + (MAP.city ? 0.22 : 0.5),
        ry = Math.atan2(T[j].t.x, T[j].t.z);
      const bar = new THREE.Mesh(barG, barM);
      bar.position.set(o.x, yy + 0.72, o.z);
      bar.rotation.y = ry + Math.PI / 2;
      bar.castShadow = true;
      grp.add(bar);
      for (const e of [-1.1, 1.1]) {
        const q = new THREE.Mesh(bpG, bpM);
        q.position.set(o.x + T[j].t.x * e, yy + 0.52, o.z + T[j].t.z * e);
        q.rotation.y = ry;
        grp.add(q);
        const ft = new THREE.Mesh(footG, bpM);
        ft.position.set(q.position.x, yy + 0.03, q.position.z);
        ft.rotation.y = ry + Math.PI / 2;
        grp.add(ft);
      }
    }
    for (let k = 0; k < (MAP.city ? 16 : 12); k++) {
      const j = (((i + Math.round(rr(-15, 15) / SEG)) % N) + N) % N,
        off = (MAP.city ? TW / 2 + 2.1 + rr(0, 1.4) : TW / 2 + 6 + rr(0, 3)) * side,
        o = at(j, off);
      if (!safe(o.x, o.z, TW / 2 + 1.6)) continue;
      const p = person(pick(jackC), pick(jackC)),
        py = T[j].p.y + (MAP.city ? 0.22 : 0.4);
      p.position.set(o.x, py, o.z);
      p.userData.by = py;
      p.lookAt(T[j].p.x, py, T[j].p.z);
      if (R() < 0.35) {
        const f = new THREE.Mesh(
          new THREE.PlaneGeometry(0.7, 0.45),
          new THREE.MeshStandardMaterial({color: pick(flagC), side: THREE.DoubleSide})
        );
        f.position.set(0.32, 2.1, 0);
        p.add(f);
        p.userData.flag = f;
      }
      p.userData.ph = R() * 6;
      grp.add(p);
      people.push(p);
    }
    if (people.length < 10) return;
    sc.add(grp);
    crowds.push({i, people, grp, told: 0});
  });
}
function stepChev() {
  const t = performance.now() * 0.001,
    f = Math.floor(t * 9);
  for (const b of CHEV) {
    const on = (((f - b.n) % 5) + 5) % 5 < 2,
      fl = Math.random() < 0.03 ? 0.3 : 1,
      k = (on ? 1 : 0.16) * fl;
    b.m.color.setRGB(3.4 * k, 1.05 * k, 0.12 * k);
  }
}
