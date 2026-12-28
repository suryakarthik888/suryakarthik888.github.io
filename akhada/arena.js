/* Akhada (c) 2026 Surya Karthik. arena.js: the mitti ring, mohalla, crowd and lights */
import * as THREE from 'three';
import {Kit, toon, ink} from './fighters.js';
export const RING = 5.7;
let seed = 7;
const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const rr = (a, b) => a + (b - a) * R();
const pick = a => a[(R() * a.length) | 0];
const canvas = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

function mitti() {
  return canvas(1024, 1024, (x, w) => {
    const g = x.createRadialGradient(512, 512, 60, 512, 512, 512);
    g.addColorStop(0, '#d9814a');
    g.addColorStop(0.7, '#c4683a');
    g.addColorStop(1, '#a04c2c');
    x.fillStyle = g;
    x.fillRect(0, 0, w, w);
    for (let i = 0; i < 1500; i++) {
      x.fillStyle = pick(['#e8965a55', '#8e3f2433', '#f0a86a44', '#7a341f2a']);
      x.beginPath();
      x.ellipse(R() * w, R() * w, rr(2, 22), rr(1, 6), R() * 3, 0, 7);
      x.fill();
    }
    // chalk lines, a little rubbed out
    x.strokeStyle = '#fff1d8';
    x.lineCap = 'round';
    for (const [r, lw] of [[455, 9], [438, 4], [170, 8]]) {
      for (let a = 0; a < 6.28; a += 0.05) {
        x.globalAlpha = rr(0.35, 0.95);
        x.lineWidth = lw * rr(0.7, 1.1);
        x.beginPath();
        x.arc(512, 512, r, a, a + 0.052);
        x.stroke();
      }
    }
    x.globalAlpha = 0.8;
    x.fillStyle = '#fff1d8';
    for (let i = 0; i < 16; i++) {
      x.save();
      x.translate(512, 512);
      x.rotate((i * Math.PI) / 8);
      x.beginPath();
      x.moveTo(0, -188);
      x.quadraticCurveTo(26, -218, 0, -250);
      x.quadraticCurveTo(-26, -218, 0, -188);
      x.fill();
      x.beginPath();
      x.arc(0, -404, 9, 0, 7);
      x.fill();
      x.restore();
    }
    x.globalAlpha = 1;
    for (let i = 0; i < 160; i++) {
      const a = R() * 6.28, r = 512 * Math.sqrt(rr(0.55, 0.98));
      x.fillStyle = pick(['#ffab1c', '#ffcf3d', '#f0592a']);
      x.beginPath();
      x.ellipse(512 + Math.cos(a) * r, 512 + Math.sin(a) * r, 6, 3.5, R() * 3, 0, 7);
      x.fill();
    }
  });
}
const paving = () =>
  canvas(512, 512, (x, w) => {
    x.fillStyle = '#54647a';
    x.fillRect(0, 0, w, w);
    for (let j = 0; j < 8; j++)
      for (let i = -1; i < 5; i++) {
        x.fillStyle = pick(['#6a7b91', '#62738a', '#70829a', '#5d6d83']);
        x.beginPath();
        x.roundRect(i * 128 + (j % 2) * 64 + 3, j * 64 + 3, 122, 58, 9);
        x.fill();
      }
  });

export function buildArena(sc, lowEnd) {
  sc.background = new THREE.Color('#ff9d5c');
  sc.fog = new THREE.Fog('#f08a5a', 26, 60);
  sc.add(new THREE.HemisphereLight('#ffe2c4', '#7a5a8c', 1.75));
  const sun = new THREE.DirectionalLight('#fff0d0', 2.3);
  sun.position.set(-7, 13, 6);
  if (!lowEnd) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, {left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34});
    sun.shadow.normalBias = 0.04;
  }
  sc.add(sun);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(RING + 0.35, 56), new THREE.MeshLambertMaterial({map: mitti()}));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const pt = paving();
  pt.wrapS = pt.wrapT = THREE.RepeatWrapping;
  pt.repeat.set(12, 12);
  const out = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshLambertMaterial({map: pt}));
  out.rotation.x = -Math.PI / 2;
  out.position.y = -0.04;
  sc.add(floor, out);

  // painted ring wall, low so it never hides the fight
  const k = new Kit(), box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, s = 10) => new THREE.CylinderGeometry(a, b, h, s), ball = (r, d = 8) => new THREE.SphereGeometry(r, d, d - 2);
  const N = 44;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, r = RING + 0.55;
    k.add(box(0.88, 0.34, 0.42), i % 2 ? '#d5322e' : '#fff0d2', [Math.sin(a) * r, 0.15, Math.cos(a) * r], [0, a, 0]);
    k.add(box(0.9, 0.08, 0.5), '#ffbe2b', [Math.sin(a) * r, 0.35, Math.cos(a) * r], [0, a, 0]);
  }
  // poles with marigold garlands and bulbs (back half only, keeps the view open)
  const poles = [];
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (i - 3) * 0.52, r = RING + 1.15, p = [Math.sin(a) * r, Math.cos(a) * r];
    poles.push(p);
    k.add(cyl(0.08, 0.1, 3), '#0f7f86', [p[0], 1.5, p[1]]).add(ball(0.17), '#ffbe2b', [p[0], 3.05, p[1]]);
    for (let y = 0.5; y < 2.8; y += 0.55) k.add(cyl(0.105, 0.105, 0.14), '#fff0d2', [p[0], y, p[1]]);
  }
  for (let i = 0; i < 6; i++)
    for (let j = 1; j < 12; j++) {
      const t = j / 12, y = 2.95 - Math.sin(t * Math.PI) * 0.65;
      k.add(ball(0.115, 7), j % 2 ? '#ff8a14' : '#ffc62b', [poles[i][0] + (poles[i + 1][0] - poles[i][0]) * t, y, poles[i][1] + (poles[i + 1][1] - poles[i][1]) * t]);
    }
  // gada stand
  for (const [x, s] of [[-7.9, 1], [-7.3, 0.85]]) {
    k.add(cyl(0.05, 0.05, 1.7 * s), '#a9702f', [x, 0.85 * s, -1.6], [0.1, 0, 0]).add(ball(0.36 * s, 12), '#e2a02c', [x, 1.75 * s, -1.52]).add(cyl(0.02, 0.09, 0.2), '#ffd56b', [x, 1.75 * s + 0.42 * s, -1.5]);
  }
  // horn speakers
  for (const s of [1, -1]) {
    k.add(cyl(0.08, 0.1, 4.4), '#46323c', [s * 8.4, 2.2, -5.4]);
    for (const q of [0.5, -0.5]) k.add(cyl(0.55, 0.12, 0.8, 14), '#b9c4cf', [s * 8.4 + q * 0.7, 4.3, -5], [Math.PI / 2 - 0.25, 0, -q * 0.9]);
  }
  // mohalla: buildings with balconies, windows and washing lines
  const cols = ['#e8785a', '#48a5a4', '#f2b84a', '#c9608e', '#6f8fd0', '#e59a62'];
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 5.1, h = rr(6, 10), z = -15.5 - Math.abs(i - 4) * -0.7, c = cols[i % cols.length];
    k.add(box(4.9, h, 4), c, [x, h / 2, z]).add(box(5.1, 0.3, 4.2), '#fff0d2', [x, h, z]);
    for (let f = 0; f < 3; f++)
      for (const q of [-1.2, 1.2]) {
        const y = 1.7 + f * 2.5;
        if (y > h - 0.9) continue;
        k.add(box(1.15, 1.35, 0.12), '#fff0d2', [x + q, y, z + 2.02]).add(box(0.9, 1.1, 0.16), R() > 0.45 ? '#ffe08a' : '#3b4a6b', [x + q, y, z + 2.03]);
        if (f && R() > 0.35) {
          k.add(box(1.7, 0.12, 0.8), '#fff0d2', [x + q, y - 0.85, z + 2.4]).add(box(1.7, 0.1, 0.06), '#46323c', [x + q, y - 0.25, z + 2.78]);
          for (let b = -3; b < 4; b++) k.add(box(0.05, 0.6, 0.05), '#46323c', [x + q + b * 0.26, y - 0.55, z + 2.78]);
          if (R() > 0.4) k.add(box(0.5, 0.65, 0.04), pick(['#ff4f9a', '#fff', '#ffc62b', '#2f6fb5']), [x + q + rr(-0.4, 0.4), y - 0.5, z + 2.84]);
        }
      }
  }
  // big tree
  k.add(cyl(0.45, 0.8, 5), '#7a4a34', [10.5, 2.5, -9]);
  for (let i = 0; i < 9; i++) k.add(ball(rr(1.2, 1.9), 9), pick(['#2f8a57', '#3a9c5c', '#277a55']), [10.5 + rr(-2.2, 2.2), rr(5, 7.2), -9 + rr(-1.6, 1.6)]);
  // chai cart
  k.add(box(2.2, 1, 1.1), '#2f6fb5', [-10.4, 0.75, -5.6]).add(box(2.5, 0.12, 1.5), '#d5322e', [-10.4, 2.7, -5.6]).add(cyl(0.3, 0.24, 0.4), '#d7dde3', [-10.7, 1.45, -5.4]);
  for (const s of [1, -1]) k.add(cyl(0.05, 0.05, 1.6), '#fff0d2', [-10.4 + s * 1.05, 1.95, -5.1]);
  const stat = k.mesh(toon, false);
  stat.castShadow = false;
  sc.add(stat);

  const bulbs = new Kit();
  for (let r = 0; r < 3; r++)
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      bulbs.add(ball(0.085, 6), i % 2 ? '#fff2a8' : '#ffd05a', [-12 + 24 * t, 6.2 - Math.sin(t * Math.PI) * 1.4 + r * 0.3, -8 - r * 2.2]);
    }
  sc.add(new THREE.Mesh(bulbs.geo(), new THREE.MeshBasicMaterial({vertexColors: true})));

  /* ---------- crowd: three instanced meshes, front arc left open ---------- */
  const people = [];
  for (let row = 0; row < 3; row++)
    for (let a = 0.95; a < Math.PI * 2 - 0.95; a += 0.92 / (7.7 + row * 1.15)) {
      if (R() < 0.08) continue;
      const r = 7.75 + row * 1.15 + rr(-0.15, 0.15), aa = a + rr(-0.02, 0.02);
      const x = Math.sin(aa) * r, z = Math.cos(aa) * r;
      if (x < -6.7 && x > -8.5 && z > -2.4 && z < -0.8) continue;
      people.push({x, z, y: row * 0.28, yaw: Math.atan2(-x, -z), s: rr(0.88, 1.1), ph: R() * 6.28, sp: rr(3, 6)});
    }
  const n = people.length;
  const bodyG = new Kit().add(new THREE.CapsuleGeometry(0.31, 0.62, 3, 9), '#ffffff', [0, 0.78, 0]).geo();
  const armG = new Kit();
  for (const s of [1, -1]) armG.add(new THREE.CapsuleGeometry(0.09, 0.5, 3, 6), '#ffffff', [s * 0.4, 1.35, 0.05], [0, 0, -s * 0.45]);
  armG.add(ball(0.29, 10), '#ffffff', [0, 1.62, 0]);
  const hairK = new Kit().add(ball(0.305, 10), '#ffffff', [0, 1.7, -0.06], [-0.3, 0, 0], [1, 0.9, 1]);
  for (const s of [1, -1]) hairK.add(ball(0.042, 6), '#ffffff', [s * 0.1, 1.62, 0.275]); // eyes share the hair colour
  hairK.add(new THREE.CapsuleGeometry(0.02, 0.08, 2, 5), '#ffffff', [0, 1.51, 0.27], [0, 0, Math.PI / 2]);
  const hairG = hairK.geo();
  const crowd = [bodyG, armG.geo(), hairG].map((g, gi) => {
    const m = new THREE.InstancedMesh(g, toon, n);
    const P = [['#e8443a', '#ffb52b', '#26a69a', '#3f6fd1', '#f06aa7', '#fff0d2', '#7bbf4a', '#8a5fc9', '#ff8a3c'], ['#a8683c', '#c98a58', '#8a5230', '#d79c69'], ['#241619', '#1b1416', '#3a2620', '#8f8a88']][gi];
    for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(pick(P)));
    m.frustumCulled = false;
    sc.add(m);
    return m;
  });
  const D = new THREE.Object3D();
  let hype = 0, tick = 0;
  return {
    sun,
    people,
    cheer(v) {
      hype = Math.max(hype, v);
    },
    update(t, dt) {
      hype = Math.max(0, hype - dt * 0.55);
      if (tick++ % 2) return;
      for (let i = 0; i < n; i++) {
        const p = people[i];
        D.position.set(p.x, p.y + Math.abs(Math.sin(t * p.sp + p.ph)) * (0.05 + hype * 0.55), p.z);
        D.rotation.set(0, p.yaw, Math.sin(t * p.sp * 0.5 + p.ph) * 0.07);
        D.scale.setScalar(p.s);
        D.updateMatrix();
        for (const m of crowd) m.setMatrixAt(i, D.matrix);
      }
      for (const m of crowd) m.instanceMatrix.needsUpdate = true;
    }
  };
}
