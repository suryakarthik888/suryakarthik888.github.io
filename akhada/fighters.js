/* Akhada (c) 2026 Surya Karthik. fighters.js: 3D characters, poses, the auto and the aunty gang */
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ---------- toon look: 3 step shading + ink outline, one mesh per bone ---------- */
const ramp = new THREE.DataTexture(new Uint8Array([120, 190, 255, 255]), 4, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;
export const toon = new THREE.MeshToonMaterial({vertexColors: true, gradientMap: ramp});
export const ink = new THREE.MeshBasicMaterial({color: '#2a1012', side: THREE.BackSide});
ink.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.022;');
};
export const makeToon = () => toon.clone();

const ball = (r, d = 14) => new THREE.SphereGeometry(r, d, Math.round(d * 0.7));
const box = (x, y, z, r = 0.04) => new RoundedBoxGeometry(x, y, z, 2, Math.min(r, x / 2.01, y / 2.01, z / 2.01));
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 12);
const cyl = (a, b, h, s = 14) => new THREE.CylinderGeometry(a, b, h, s);
const tor = (r, t, a = Math.PI * 2) => new THREE.TorusGeometry(r, t, 6, 18, a);

export class Kit {
  constructor() {
    this.g = [];
  }
  add(geo, col, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], order = 'XYZ') {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (typeof s === 'number') s = [s, s, s];
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...p),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...r, order)),
        new THREE.Vector3(...s)
      )
    );
    const c = new THREE.Color(col),
      n = g.attributes.position.count,
      a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.g.push(g);
    return this;
  }
  geo() {
    return mergeGeometries(this.g, false);
  }
  mesh(mat = toon, outline = true) {
    const g = this.geo(),
      m = new THREE.Mesh(g, mat);
    m.castShadow = true;
    if (outline) m.add(new THREE.Mesh(g, ink));
    return m;
  }
}

/* ---------- skeleton ---------- */
function rig(build) {
  const mat = makeToon(),
    root = new THREE.Group(),
    bones = {},
    kits = {};
  const bone = (n, parent, x, y, z) => {
    const b = new THREE.Group();
    b.position.set(x, y, z);
    b.rotation.order = 'YXZ';
    parent.add(b);
    bones[n] = b;
    kits[n] = new Kit();
    return b;
  };
  const hips = bone('hips', root, 0, 0.82, 0),
    spine = bone('spine', hips, 0, 0.08, 0),
    head = bone('head', spine, 0, 0.72, 0.02);
  bone('eyes', head, 0, 0.3, 0);
  const aL = bone('aL', spine, 0.38, 0.56, 0),
    aR = bone('aR', spine, -0.38, 0.56, 0);
  bone('fL', aL, 0, -0.32, 0);
  bone('fR', aR, 0, -0.32, 0);
  const lL = bone('lL', hips, 0.17, -0.02, 0),
    lR = bone('lR', hips, -0.17, -0.02, 0);
  bone('sL', lL, 0, -0.36, 0);
  bone('sR', lR, 0, -0.36, 0);
  bone('cloth', spine, 0, 0.62, -0.2);
  build(kits);
  for (const n in kits)
    if (kits[n].g.length) {
      const m = kits[n].mesh(mat, n !== 'eyes');
      bones[n].add(m);
      bones[n].userData.m = m;
    }
  root.userData = {bones, mat, scale: 1};
  return root;
}

function eyes(k, z, x, brow, bz = 0) {
  for (const s of [1, -1]) {
    k.add(ball(0.094), '#2a1012', [s * x, 0, z - 0.012], [0, 0, 0], [1, 1.2, 0.45]).add(ball(0.082), '#fffdf4', [s * x, 0, z], [0, 0, 0], [1, 1.2, 0.5]);
    k.add(ball(0.043), '#1a1012', [s * (x - 0.012), -0.005, z + 0.034], [0, 0, 0], [1, 1.2, 0.5]);
    k.add(cap(0.024, 0.12), brow, [s * x, 0.135, z + 0.02], [0, 0, Math.PI / 2 + s * bz]);
  }
}

/* ---------- Auto Anna: khaki shirt, folded checked lungi, red gamcha, serious moustache ---------- */
export function autoAnna() {
  const SK = '#a8683c', KH = '#c99a3f', KD = '#a87a2a', HR = '#1c1416', LU = '#2f6fb5', LW = '#f2ead6', RD = '#d9342b';
  return rig(k => {
    k.hips.add(cyl(0.33, 0.37, 0.26), LU, [0, 0.02, 0]).add(tor(0.33, 0.05), LW, [0, 0.13, 0], [Math.PI / 2, 0, 0]);
    k.hips.add(box(0.2, 0.17, 0.09), LW, [0.05, 0.08, 0.34]);
    k.spine.add(ball(0.4), KH, [0, 0.28, 0.02], [0, 0, 0], [0.96, 1, 0.84]);
    k.spine.add(ball(0.34), KH, [0, 0.52, 0], [0, 0, 0], [1.2, 0.72, 0.85]);
    k.spine.add(ball(0.33), '#fff6e2', [0, 0.32, 0.1], [0, 0, 0], [0.52, 1.18, 0.88]);
    k.spine.add(box(0.17, 0.13, 0.05, 0.02), KD, [0.24, 0.44, 0.27], [0, 0.45, 0]);
    k.spine.add(box(0.03, 0.12, 0.03, 0.01), '#e23b33', [0.26, 0.5, 0.29], [0, 0.45, 0]);
    k.spine.add(cyl(0.13, 0.15, 0.16), SK, [0, 0.72, 0]);
    // gamcha: neck roll and two ends in front
    k.spine.add(tor(0.21, 0.07), RD, [0, 0.69, 0], [Math.PI / 2 + 0.12, 0, 0], [1.15, 1, 1.1]);
    k.spine.add(box(0.14, 0.4, 0.06), RD, [-0.2, 0.46, 0.29], [-0.1, -0.25, 0]).add(box(0.145, 0.05, 0.065), LW, [-0.2, 0.32, 0.31], [-0.1, -0.25, 0]);
    k.cloth.add(box(0.2, 0.44, 0.05), RD, [0, -0.2, -0.1]).add(box(0.205, 0.05, 0.055), LW, [0, -0.36, -0.1]);
    // head
    k.head.add(ball(0.35, 18), SK, [0, 0.28, 0], [0, 0, 0], [1, 1.04, 0.96]);
    for (const s of [1, -1]) k.head.add(ball(0.08), SK, [s * 0.35, 0.27, 0]);
    k.head.add(ball(0.365, 18), HR, [0, 0.38, -0.06], [-0.25, 0, 0], [1.02, 0.86, 0.98]);
    k.head.add(ball(0.17), HR, [0.12, 0.62, 0.19], [0, 0, 0.4], [1.35, 0.7, 0.9]).add(ball(0.13), HR, [-0.12, 0.62, 0.2], [0, 0, -0.2], [1.2, 0.7, 0.9]);
    k.head.add(ball(0.065), '#98592f', [0, 0.23, 0.35], [0, 0, 0], [1.1, 0.9, 1]);
    for (const s of [1, -1]) {
      k.head.add(cap(0.052, 0.13), HR, [s * 0.09, 0.145, 0.335], [0, s * 0.35, Math.PI / 2 - s * 0.22]);
      k.head.add(new THREE.ConeGeometry(0.045, 0.13, 8), HR, [s * 0.215, 0.18, 0.285], [0, 0, -s * 0.85]);
    }
    k.head.add(box(0.12, 0.03, 0.03, 0.01), '#5c2620', [0, 0.07, 0.325]);
    eyes(k.eyes, 0.31, 0.125, HR, -0.22);
    for (const s of ['L', 'R']) {
      k['a' + s].add(cap(0.125, 0.18), KH, [0, -0.12, 0]).add(cyl(0.15, 0.15, 0.08), KD, [0, -0.27, 0]);
      k['f' + s].add(cap(0.095, 0.2), SK, [0, -0.13, 0]).add(ball(0.15), SK, [0, -0.33, 0.01], [0, 0, 0], [1, 0.95, 1.05]);
      k['l' + s].add(cyl(0.18, 0.225, 0.36), LU, [0, -0.17, 0]).add(cyl(0.232, 0.232, 0.04), LW, [0, -0.32, 0]).add(cyl(0.213, 0.213, 0.025), LW, [0, -0.2, 0]);
      for (const a of [0.4, 1.6, 2.8, 4, 5.2]) k['l' + s].add(box(0.025, 0.34, 0.02, 0.008), LW, [Math.sin(a) * 0.205, -0.17, Math.cos(a) * 0.205], [-0.12 * Math.cos(a), 0, 0.12 * Math.sin(a)]);
      k['s' + s].add(cap(0.09, 0.2), SK, [0, -0.13, 0]).add(box(0.2, 0.05, 0.38, 0.025), '#3b2320', [0, -0.42, 0.06]);
      k['s' + s].add(box(0.17, 0.1, 0.32, 0.05), SK, [0, -0.36, 0.06]).add(tor(0.09, 0.022, Math.PI), '#20140f', [0, -0.36, 0.12], [0.3, 0, 0]);
    }
    k.fL.add(tor(0.11, 0.025), '#ff9d1c', [0, -0.21, 0], [Math.PI / 2, 0, 0]);
  });
}

/* ---------- Society Aunty: magenta saree, gold border, big glasses, bun with gajra, belan ---------- */
export function societyAunty() {
  const SK = '#c98a58', SA = '#d81e74', SD = '#a80f56', GO = '#ffc02e', BL = '#0f8f86', HR = '#241619';
  return rig(k => {
    const bell = new THREE.LatheGeometry([[0.3, 0.2], [0.37, 0.08], [0.41, -0.1], [0.42, -0.3], [0.45, -0.52], [0.47, -0.6]].map(p => new THREE.Vector2(...p)).reverse(), 20);
    k.hips.add(bell, SA).add(cyl(0.475, 0.485, 0.075, 20), GO, [0, -0.59, 0]).add(cyl(0.44, 0.45, 0.02, 20), GO, [0, -0.49, 0]);
    for (let i = -2; i <= 2; i++) k.hips.add(box(0.05, 0.62, 0.05, 0.02), i % 2 ? SD : '#ee3a8c', [i * 0.06 + 0.04, -0.22, 0.42], [-0.1, 0, 0]);
    k.spine.add(ball(0.37), SA, [0, 0.12, 0], [0, 0, 0], [1.05, 0.75, 0.94]);
    k.spine.add(ball(0.37), BL, [0, 0.42, 0.02], [0, 0, 0], [1.05, 0.88, 0.86]);
    k.spine.add(cyl(0.12, 0.14, 0.14), SK, [0, 0.7, 0]);
    // pallu: a sash over the left shoulder
    k.spine.add(tor(0.37, 0.085), SA, [0.02, 0.38, 0.01], [0.05, Math.PI / 2 - 0.05, 0], [0.86, 1.12, 1.9]).add(tor(0.385, 0.03), GO, [-0.11, 0.34, 0.01], [0.05, Math.PI / 2 - 0.1, 0], [0.88, 1.06, 1]);
    k.cloth.add(box(0.36, 0.72, 0.05), SA, [0.12, -0.32, -0.12], [0.12, 0, 0]).add(box(0.365, 0.09, 0.055), GO, [0.12, -0.63, -0.16], [0.12, 0, 0]);
    k.spine.add(tor(0.17, 0.02), GO, [0, 0.61, 0.1], [1.1, 0, 0]);
    k.head.add(ball(0.35, 18), SK, [0, 0.28, 0], [0, 0, 0], [1.04, 1, 0.96]);
    k.head.add(ball(0.37, 18), HR, [0, 0.36, -0.07], [-0.3, 0, 0], [1.03, 0.9, 0.98]);
    k.head.add(ball(0.2), HR, [0, 0.52, -0.36]);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      k.head.add(ball(0.055, 8), i % 3 ? '#fffbe8' : '#ff9d1c', [Math.cos(a) * 0.17, 0.5 + Math.sin(a) * 0.17, -0.27]);
    }
    k.head.add(ball(0.035), '#d3122b', [0, 0.42, 0.325]);
    k.head.add(ball(0.055), '#b97645', [0, 0.2, 0.35]);
    k.head.add(cap(0.032, 0.09), '#b3122f', [0, 0.075, 0.325], [0, 0, Math.PI / 2]);
    for (const s of [1, -1]) {
      k.head.add(tor(0.118, 0.023), '#5a1230', [s * 0.14, 0.27, 0.355], [0, s * 0.18, 0]);
      k.head.add(box(0.02, 0.025, 0.36, 0.008), '#5a1230', [s * 0.29, 0.3, 0.2], [0, s * 0.35, 0]);
      k.head.add(ball(0.05), GO, [s * 0.36, 0.13, 0.04]).add(new THREE.ConeGeometry(0.055, 0.1, 8), GO, [s * 0.36, 0.06, 0.04]);
    }
    k.head.add(box(0.06, 0.022, 0.03, 0.01), '#5a1230', [0, 0.28, 0.375]);
    eyes(k.eyes, 0.31, 0.135, HR, 0.18);
    for (const s of ['L', 'R']) {
      k['a' + s].add(cap(0.125, 0.12), BL, [0, -0.09, 0]).add(cyl(0.138, 0.138, 0.04), GO, [0, -0.2, 0]).add(cap(0.095, 0.16), SK, [0, -0.2, 0]);
      k['f' + s].add(cap(0.09, 0.2), SK, [0, -0.13, 0]).add(ball(0.13), SK, [0, -0.32, 0.01]);
      ['#d3122b', GO, '#1ba34a', GO].forEach((c, i) => k['f' + s].add(tor(0.1, 0.017), c, [0, -0.13 - i * 0.035, 0], [Math.PI / 2, 0, 0]));
      k['l' + s].add(cap(0.14, 0.16), SD, [0, -0.18, 0]);
      k['s' + s].add(cap(0.1, 0.18), SD, [0, -0.1, 0]).add(box(0.2, 0.055, 0.36, 0.025), '#1d57c4', [0, -0.42, 0.06]);
      k['s' + s].add(box(0.16, 0.09, 0.3, 0.045), SK, [0, -0.36, 0.06]).add(tor(0.088, 0.024, Math.PI), '#ffffff', [0, -0.36, 0.12], [0.3, 0, 0]);
    }
    // belan
    k.fR.add(cyl(0.075, 0.075, 0.5), '#e2a55c', [0, -0.34, 0.3], [Math.PI / 2, 0, 0]);
    for (const z of [0.0, 0.62]) k.fR.add(cap(0.036, 0.12), '#b87a35', [0, -0.34, z], [Math.PI / 2, 0, 0]);
  });
}

/* shared shoes and shins for the new fighters */
const feet = (k, trouser, shoe, r = 0.105) => {
  for (const s of ['L', 'R']) {
    k['l' + s].add(cap(r + 0.045, 0.18), trouser, [0, -0.16, 0]);
    k['s' + s].add(cap(r, 0.2), trouser, [0, -0.13, 0]).add(box(0.21, 0.13, 0.38, 0.06), shoe, [0, -0.38, 0.06]).add(box(0.22, 0.045, 0.4, 0.02), '#fffaf0', [0, -0.435, 0.06]);
  }
};

/* ---------- Gym Bhai: all chest, no legs, gold chain, headband ---------- */
export function gymBhai() {
  const SK = '#b97645', TK = '#ffd21f', BK = '#262a3a', HR = '#1c1416', RD = '#e0352e';
  const g = rig(k => {
    k.hips.add(cyl(0.26, 0.3, 0.26), BK, [0, 0, 0]).add(cyl(0.3, 0.3, 0.15), '#8a4a26', [0, 0.14, 0]).add(box(0.17, 0.13, 0.06, 0.02), '#ffc02e', [0, 0.14, 0.29]);
    k.spine.add(ball(0.32), TK, [0, 0.24, 0], [0, 0, 0], [1, 1, 0.86]);
    k.spine.add(ball(0.42), SK, [0, 0.5, 0], [0, 0, 0], [1.28, 0.74, 0.86]);
    k.spine.add(ball(0.4), TK, [0, 0.43, 0.035], [0, 0, 0], [0.92, 0.9, 0.95]);
    for (const q of [1, -1]) {
      k.spine.add(ball(0.21), SK, [q * 0.2, 0.52, 0.26], [0, 0, 0], [1.1, 0.8, 0.62]).add(ball(0.2), SK, [q * 0.24, 0.7, -0.02], [0, 0, 0], [1.25, 0.8, 1]);
      k.spine.add(box(0.09, 0.36, 0.05, 0.02), TK, [q * 0.13, 0.62, 0.36], [-0.35, 0, q * 0.1]);
    }
    k.spine.add(cyl(0.17, 0.2, 0.18), SK, [0, 0.76, 0]).add(tor(0.21, 0.03), '#ffc02e', [0, 0.7, 0.1], [1.15, 0, 0]);
    k.head.add(ball(0.33, 18), SK, [0, 0.27, 0], [0, 0, 0], [0.98, 1.04, 0.96]).add(ball(0.335, 18), HR, [0, 0.4, -0.05], [-0.2, 0, 0], [0.98, 0.72, 0.96]);
    for (let i = 0; i < 7; i++) k.head.add(new THREE.ConeGeometry(0.085, 0.24, 7), HR, [(i - 3) * 0.075, 0.68 - Math.abs(i - 3) * 0.022, 0.08], [0.35, 0, -(i - 3) * 0.13]);
    k.head.add(cyl(0.336, 0.336, 0.085, 20), RD, [0, 0.445, 0]);
    k.head.add(ball(0.3), HR, [0, 0.13, 0.05], [0, 0, 0], [0.94, 0.66, 0.95]).add(ball(0.12), SK, [0, 0.19, 0.29], [0, 0, 0], [1.5, 0.75, 0.6]);
    k.head.add(ball(0.055), '#a66437', [0, 0.24, 0.335]).add(box(0.15, 0.045, 0.03, 0.012), '#ffffff', [0, 0.115, 0.335]);
    for (const q of [1, -1]) k.head.add(ball(0.07), SK, [q * 0.33, 0.27, 0]);
    eyes(k.eyes, 0.3, 0.12, HR, -0.32);
    for (const q of ['L', 'R']) {
      k['a' + q].add(ball(0.21), SK, [0, 0.02, 0]).add(cap(0.165, 0.15), SK, [0, -0.17, 0]).add(ball(0.16), SK, [0, -0.17, 0.07]);
      k['f' + q].add(cap(0.13, 0.16), SK, [0, -0.13, 0]).add(cyl(0.135, 0.135, 0.1), RD, [0, -0.2, 0]).add(ball(0.175), SK, [0, -0.35, 0]).add(box(0.27, 0.1, 0.27, 0.04), BK, [0, -0.32, 0]);
      k['l' + q].add(cap(0.13, 0.12), BK, [0, -0.12, 0]);
      k['s' + q].add(cap(0.066, 0.22), SK, [0, -0.13, 0]).add(cyl(0.08, 0.08, 0.1), '#ffffff', [0, -0.28, 0]).add(box(0.21, 0.13, 0.38, 0.06), '#ff5a2c', [0, -0.38, 0.06]).add(box(0.22, 0.045, 0.4, 0.02), '#ffffff', [0, -0.435, 0.06]);
    }
  });
  g.userData.bones.aL.position.x = 0.5;
  g.userData.bones.aR.position.x = -0.5;
  return g;
}

/* ---------- Delivery Bhaiya: helmet on, giant bag, always late ---------- */
export function deliveryBhaiya() {
  const SK = '#9c6238', JK = '#17a99a', JD = '#0d776d', OR = '#ff6b2c', HR = '#241619', WH = '#fffaf0';
  return rig(k => {
    k.hips.add(cyl(0.3, 0.29, 0.26), '#2a3a66', [0, 0.02, 0]);
    k.spine.add(ball(0.37), JK, [0, 0.26, 0], [0, 0, 0], [0.98, 0.95, 0.82]).add(ball(0.34), JK, [0, 0.5, 0], [0, 0, 0], [1.16, 0.74, 0.86]);
    k.spine.add(cyl(0.355, 0.355, 0.075), WH, [0, 0.3, 0], [0, 0, 0], [1.05, 1, 0.88]).add(box(0.035, 0.5, 0.03, 0.01), WH, [0, 0.36, 0.315], [-0.06, 0, 0]);
    for (const q of [1, -1]) k.spine.add(box(0.1, 0.36, 0.05, 0.02), OR, [q * 0.23, 0.5, 0.27], [-0.2, 0, q * 0.06]);
    k.spine.add(cyl(0.13, 0.15, 0.14), SK, [0, 0.7, 0]).add(tor(0.17, 0.055), JD, [0, 0.67, 0.01], [H + 0.1, 0, 0]);
    // the bag
    k.spine.add(box(0.86, 0.86, 0.56, 0.06), OR, [0, 0.48, -0.55]).add(box(0.9, 0.13, 0.6, 0.05), '#d94a14', [0, 0.92, -0.55]).add(box(0.88, 0.07, 0.58, 0.02), WH, [0, 0.36, -0.55]);
    k.spine.add(ball(0.2), WH, [0, 0.62, -0.83], [0, 0, 0], [1, 1, 0.18]).add(cap(0.03, 0.12), OR, [0, 0.67, -0.87]).add(cap(0.03, 0.09), OR, [0.05, 0.61, -0.87], [0, 0, H]);
    k.spine.add(box(0.3, 0.05, 0.07, 0.02), '#2b2226', [0, 1.01, -0.55]);
    k.head.add(ball(0.34, 18), SK, [0, 0.27, 0], [0, 0, 0], [1, 1.03, 0.96]).add(ball(0.42, 20), OR, [0, 0.39, -0.14], [-0.3, 0, 0], [1.03, 0.98, 0.94]);
    k.head.add(box(0.12, 0.05, 0.62, 0.02), WH, [0, 0.77, -0.08]).add(ball(0.4, 18), '#38465c', [0, 0.57, 0.02], [-0.55, 0, 0], [0.98, 0.44, 0.98]);
    for (const q of [1, -1]) k.head.add(ball(0.09), WH, [q * 0.42, 0.36, 0]).add(box(0.05, 0.26, 0.05, 0.02), '#2b2226', [q * 0.3, 0.08, 0.13], [0, 0, q * -0.35]);
    k.head.add(ball(0.06), '#8a522c', [0, 0.21, 0.345]).add(cap(0.022, 0.13), HR, [0, 0.135, 0.335], [0, 0, H]).add(box(0.1, 0.035, 0.03, 0.012), '#ffffff', [0, 0.075, 0.325]);
    eyes(k.eyes, 0.31, 0.125, HR, 0.12);
    for (const q of ['L', 'R']) {
      k['a' + q].add(cap(0.13, 0.17), JK, [0, -0.13, 0]).add(cyl(0.142, 0.142, 0.05), WH, [0, -0.18, 0]);
      k['f' + q].add(cap(0.11, 0.17), JK, [0, -0.11, 0]).add(cyl(0.12, 0.12, 0.05), JD, [0, -0.23, 0]).add(ball(0.14), '#2b2226', [0, -0.33, 0.01]);
    }
    feet(k, '#2a3a66', '#ffffff');
  });
}

/* ---------- Dadi: white hair, cotton saree, walking stick, zero fear ---------- */
export function dadi() {
  const SK = '#c08a5e', SA = '#fdf3dc', SB = '#2458b8', BL = '#5b8fe0', HR = '#eef0f4', GO = '#ffc02e';
  const g = rig(k => {
    const bell = new THREE.LatheGeometry([[0.48, -0.6], [0.45, -0.5], [0.42, -0.28], [0.4, -0.08], [0.37, 0.08], [0.3, 0.2]].map(p => new THREE.Vector2(...p)), 20);
    k.hips.add(bell, SA).add(cyl(0.485, 0.495, 0.11, 20), SB, [0, -0.57, 0]).add(cyl(0.455, 0.462, 0.025, 20), SB, [0, -0.46, 0]);
    for (let i = -2; i <= 2; i++) k.hips.add(box(0.05, 0.6, 0.05, 0.02), i % 2 ? '#e8d9b8' : '#ffffff', [i * 0.06 - 0.03, -0.2, 0.42], [-0.1, 0, 0]);
    k.spine.add(ball(0.37), SA, [0, 0.12, 0], [0, 0, 0], [1.05, 0.75, 0.95]).add(ball(0.37), BL, [0, 0.42, 0], [0, 0, 0], [1.05, 0.86, 0.9]).add(ball(0.28), SA, [0, 0.5, -0.17], [0, 0, 0], [1.2, 0.9, 0.9]);
    k.spine.add(tor(0.37, 0.09), SB, [0.03, 0.34, 0.01], [0, H, -0.62], [0.98, 1.15, 1.7], 'ZYX').add(tor(0.385, 0.03), GO, [-0.09, 0.26, 0.01], [0, H, -0.62], [0.98, 1.12, 1.1], 'ZYX');
    k.cloth.add(box(0.42, 0.66, 0.05), SB, [0.08, -0.3, -0.16], [0.12, 0, 0]).add(box(0.425, 0.12, 0.055), GO, [0.08, -0.57, -0.2], [0.12, 0, 0]);
    k.spine.add(cyl(0.12, 0.14, 0.14), SK, [0, 0.69, 0]);
    // shawl, because it is always cold
    k.spine.add(tor(0.25, 0.09), '#b8433f', [0, 0.62, 0.02], [H + 0.2, 0, 0], [1.25, 1, 1]);
    k.head.add(ball(0.35, 18), SK, [0, 0.27, 0], [0, 0, 0], [1.05, 0.98, 0.96]).add(ball(0.372, 18), HR, [0, 0.35, -0.08], [-0.34, 0, 0], [1.04, 0.92, 0.98]).add(ball(0.21), HR, [0, 0.58, -0.32]).add(tor(0.13, 0.03), '#b8433f', [0, 0.53, -0.25], [0.9, 0, 0]);
    k.head.add(ball(0.062), '#ad774c', [0, 0.18, 0.35]).add(ball(0.026), GO, [0.055, 0.18, 0.385]);
    k.head.add(cap(0.026, 0.11), '#a5524a', [0, 0.075, 0.33], [0, 0, H]);
    for (const q of [1, -1]) {
      k.head.add(tor(0.112, 0.017), '#c98e1c', [q * 0.14, 0.25, 0.358], [0, q * 0.18, 0]).add(box(0.018, 0.02, 0.36, 0.008), '#c98e1c', [q * 0.285, 0.27, 0.2], [0, q * 0.35, 0]);
      k.head.add(ball(0.045), GO, [q * 0.365, 0.14, 0.03]).add(cap(0.012, 0.09), '#96633d', [q * 0.2, 0.1, 0.29], [0, 0, q * 0.5]);
    }
    k.head.add(box(0.06, 0.018, 0.03, 0.008), '#c98e1c', [0, 0.26, 0.375]);
    eyes(k.eyes, 0.31, 0.135, '#d5d9e0', 0.24);
    for (const q of ['L', 'R']) {
      k['a' + q].add(cap(0.125, 0.14), BL, [0, -0.1, 0]).add(cyl(0.138, 0.138, 0.04), SB, [0, -0.23, 0]).add(cap(0.088, 0.14), SK, [0, -0.22, 0]);
      k['f' + q].add(cap(0.085, 0.2), SK, [0, -0.13, 0]).add(ball(0.125), SK, [0, -0.32, 0.01]).add(tor(0.095, 0.022), GO, [0, -0.19, 0], [H, 0, 0]);
      k['l' + q].add(cap(0.13, 0.16), '#e8d9b8', [0, -0.18, 0]);
      k['s' + q].add(cap(0.09, 0.18), '#e8d9b8', [0, -0.1, 0]).add(box(0.2, 0.12, 0.35, 0.055), '#7a3b2a', [0, -0.385, 0.06]);
    }
    k.fR.add(cyl(0.038, 0.048, 1.25), '#8a5228', [0, -0.33, 0.42], [H, 0, 0]).add(tor(0.11, 0.042, Math.PI), '#8a5228', [0, -0.22, -0.2], [0, H, 0]).add(cyl(0.056, 0.056, 0.09), '#2b2226', [0, -0.33, 1.04], [H, 0, 0]);
  });
  g.userData.scale = 0.9;
  return g;
}

/* ---------- Baraati Uncle: safa, shades, sherwani, first on the dance floor ---------- */
export function baraatiUncle() {
  const SK = '#b67b4c', SH = '#7b3fb0', SD = '#5a2a86', GO = '#ffc02e', PK = '#ff4f7e', HR = '#4a4348', WH = '#fffaf0';
  return rig(k => {
    const skirt = new THREE.LatheGeometry([[0.44, -0.4], [0.42, -0.2], [0.4, 0], [0.39, 0.16]].map(p => new THREE.Vector2(...p)), 20);
    k.hips.add(skirt, SH).add(cyl(0.445, 0.455, 0.07, 20), GO, [0, -0.38, 0]).add(box(0.045, 0.52, 0.04, 0.015), GO, [0, -0.13, 0.415], [-0.06, 0, 0]);
    k.spine.add(ball(0.43), SH, [0, 0.2, 0.05], [0, 0, 0], [0.98, 0.9, 0.95]).add(ball(0.36), SH, [0, 0.5, 0], [0, 0, 0], [1.16, 0.76, 0.88]);
    for (let i = 0; i < 4; i++) k.spine.add(ball(0.035, 8), GO, [0, 0.06 + i * 0.13, [0.455, 0.46, 0.425, 0.35][i]]);
    k.spine.add(cyl(0.17, 0.19, 0.13), GO, [0, 0.69, 0]);
    // marigold mala
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * Math.PI * 2;
      k.spine.add(ball(0.062, 8), i % 2 ? '#ff8a14' : '#ffd23f', [Math.sin(a) * 0.27, 0.42 + Math.cos(a) * 0.27, 0.3 - Math.max(0, Math.cos(a)) * 0.17 + Math.max(0, -Math.cos(a)) * 0.16]);
    }
    k.head.add(ball(0.35, 18), SK, [0, 0.27, 0], [0, 0, 0], [1.04, 1, 0.96]).add(ball(0.355, 16), HR, [0, 0.29, -0.06], [0, 0, 0], [1.02, 0.86, 0.94]);
    // safa
    for (let i = 0; i < 4; i++) k.head.add(tor(0.31 - i * 0.055, 0.115), i % 2 ? '#ff86a6' : PK, [0, 0.5 + i * 0.09, -0.02], [H + (i % 2 ? 0.16 : -0.12), i % 2 ? 0.12 : -0.1, 0]);
    k.head.add(ball(0.2), PK, [0, 0.76, -0.02]).add(ball(0.075), GO, [0, 0.56, 0.4]).add(ball(0.045), '#1ba37a', [0, 0.56, 0.46]);
    for (let i = -2; i <= 2; i++) k.head.add(new THREE.ConeGeometry(0.055, 0.4, 6), i % 2 ? GO : PK, [i * 0.065, 0.86 - Math.abs(i) * 0.03, 0.26], [0.12, 0, -i * 0.24]);
    // shades
    for (const q of [1, -1]) {
      k.head.add(box(0.24, 0.17, 0.07, 0.035), '#17151c', [q * 0.14, 0.27, 0.335], [0, q * 0.2, 0]).add(box(0.09, 0.025, 0.02, 0.008), '#8fb4d8', [q * 0.14 - 0.03, 0.31, 0.375], [0, q * 0.2, 0.5]).add(box(0.02, 0.03, 0.34, 0.008), '#17151c', [q * 0.3, 0.29, 0.18], [0, q * 0.3, 0]);
      k.head.add(ball(0.075), SK, [q * 0.355, 0.24, 0]).add(cap(0.045, 0.12), HR, [q * 0.085, 0.13, 0.335], [0, q * 0.35, H + q * 0.16]);
    }
    k.head.add(box(0.08, 0.03, 0.05, 0.01), '#17151c', [0, 0.3, 0.36]).add(ball(0.07), '#a56a3e', [0, 0.195, 0.355]).add(box(0.15, 0.05, 0.03, 0.015), '#ffffff', [0, 0.055, 0.325]);
    k.cloth.add(box(0.26, 0.8, 0.05), PK, [0, -0.1, -0.14], [0.08, 0, 0]).add(box(0.265, 0.1, 0.055), GO, [0, -0.44, -0.17], [0.08, 0, 0]);
    for (const q of ['L', 'R']) {
      k['a' + q].add(cap(0.13, 0.18), SH, [0, -0.13, 0]);
      k['f' + q].add(cap(0.11, 0.16), SH, [0, -0.1, 0]).add(cyl(0.125, 0.125, 0.075), GO, [0, -0.22, 0]).add(ball(0.14), SK, [0, -0.33, 0.01]);
    }
    feet(k, WH, '#d99a1e', 0.1);
    k.fL.add(tor(0.05, 0.022), '#e23b33', [0.09, -0.38, 0.07]);
  });
}

/* ---------- poses: [x,y,z] per bone. -x on arms = forward ---------- */
const H = Math.PI / 2;
export const REST = {
  hips: [0, 0, 0], spine: [0.1, 0.22, 0], head: [-0.04, -0.2, 0],
  aL: [-0.95, 0, 0.32], fL: [-1.55, 0, 0], aR: [-0.75, 0, -0.35], fR: [-1.7, 0, 0],
  lL: [-0.32, 0, 0.1], sL: [0.42, 0, 0], lR: [0.24, 0, -0.12], sR: [0.36, 0, 0], y: 0.79, tilt: 0
};
export const POSE = {
  stand: {spine: [0, 0, 0], head: [0, 0, 0], aL: [0.05, 0, 0.3], fL: [-0.35, 0, 0], aR: [0.05, 0, -0.3], fR: [-0.35, 0, 0], lL: [0, 0, 0.06], sL: [0.02, 0, 0], lR: [0, 0, -0.06], sR: [0.02, 0, 0], y: 0.86},
  p1w: {spine: [0.05, -0.55, 0], aR: [0.55, 0, -0.45], fR: [-2, 0, 0]},
  p1: {spine: [0.28, 0.75, 0], head: [-0.1, -0.6, 0], aR: [-1.5, 0, 0.2], fR: [-0.05, 0, 0], aL: [-0.6, 0, 0.5], lL: [-0.6, 0, 0.1], lR: [0.55, 0, -0.1], y: 0.74},
  p2w: {spine: [0.05, 0.7, 0], aL: [0.5, 0, 0.45], fL: [-2, 0, 0]},
  p2: {spine: [0.28, -0.75, 0], head: [-0.1, 0.6, 0], aL: [-1.5, 0, -0.2], fL: [-0.05, 0, 0], aR: [-0.5, 0, -0.5], lL: [-0.6, 0, 0.1], lR: [0.55, 0, -0.1], y: 0.74},
  p3w: {spine: [0.45, -0.9, 0], aR: [0.9, 0, -0.5], fR: [-0.7, 0, 0], sL: [0.9, 0, 0], sR: [0.8, 0, 0], y: 0.64},
  p3: {spine: [-0.25, 1, 0], head: [-0.2, -0.7, 0], aR: [-2.65, 0, 0.2], fR: [-0.35, 0, 0], aL: [0.4, 0, 0.6], lL: [-0.25, 0, 0.1], lR: [0.35, 0, -0.1], sL: [0.1, 0, 0], sR: [0.1, 0, 0], y: 0.98},
  kw: {spine: [0.15, -0.4, 0], lR: [-1.1, 0, -0.1], sR: [1.9, 0, 0], aL: [-0.8, 0, 0.8], aR: [-0.3, 0, -0.9]},
  k: {hips: [0, 0.35, 0], spine: [-0.5, 0.2, 0], lR: [-1.75, 0, 0], sR: [0.02, 0, 0], lL: [0.12, 0, 0.1], sL: [0.12, 0, 0], aL: [-0.6, 0, 1.2], aR: [0.7, 0, -0.9], y: 0.86},
  gw: {spine: [0.1, 0, 0], aL: [-1.1, 0, 0.9], fL: [-0.4, 0, 0], aR: [-1.1, 0, -0.9], fR: [-0.4, 0, 0], y: 0.72},
  g: {spine: [0.5, 0, 0], head: [-0.4, 0, 0], aL: [-1.5, 0, 0.05], fL: [-0.25, 0, 0], aR: [-1.5, 0, -0.05], fR: [-0.25, 0, 0], lL: [-0.7, 0, 0.1], lR: [0.5, 0, -0.1], y: 0.72},
  lift: {spine: [-0.18, 0, 0], head: [-0.4, 0, 0], aL: [-2.95, 0, 0.12], fL: [-0.1, 0, 0], aR: [-2.95, 0, -0.12], fR: [-0.1, 0, 0], y: 0.8},
  slam: {spine: [0.85, 0, 0], head: [-0.4, 0, 0], aL: [-1.3, 0, 0.1], fL: [-0.1, 0, 0], aR: [-1.3, 0, -0.1], fR: [-0.1, 0, 0], lL: [-0.8, 0, 0.1], lR: [0.5, 0, -0.1], y: 0.66},
  held: {tilt: -H, spine: [-0.2, 0, 0], head: [-0.3, 0, 0], aL: [-1.8, 0, 1.2], fL: [-0.3, 0, 0], aR: [-1.8, 0, -1.2], fR: [-0.3, 0, 0], lL: [-0.8, 0, 0.3], sL: [0.9, 0, 0], lR: [-0.2, 0, -0.3], sR: [1.1, 0, 0], y: 0.82},
  hurt: {spine: [-0.42, -0.35, 0], head: [-0.5, 0.3, 0.2], aL: [-0.4, 0, 0.9], fL: [-0.7, 0, 0], aR: [-0.2, 0, -1], fR: [-0.7, 0, 0], y: 0.76},
  air: {tilt: -1.15, spine: [0.35, 0, 0], head: [-0.2, 0, 0], aL: [-2.2, 0, 0.9], fL: [-0.3, 0, 0], aR: [-2.2, 0, -0.9], fR: [-0.3, 0, 0], lL: [-0.9, 0, 0.2], sL: [0.6, 0, 0], lR: [-0.6, 0, -0.2], sR: [0.8, 0, 0], y: 0.8},
  down: {tilt: -H, spine: [0, 0, 0], head: [0.1, 0.4, 0], aL: [-0.3, 0, 1.5], fL: [-0.2, 0, 0], aR: [-0.3, 0, -1.6], fR: [-0.2, 0, 0], lL: [-0.12, 0, 0.35], sL: [0.2, 0, 0], lR: [-0.5, 0, -0.3], sR: [0.9, 0, 0], y: 0.3},
  guard: {spine: [0.22, 0, 0], head: [0.1, 0, 0], aL: [-1.5, 0, -0.3], fL: [-1.75, 0, 0], aR: [-1.5, 0, 0.3], fR: [-1.75, 0, 0], sL: [0.7, 0, 0], sR: [0.6, 0, 0], y: 0.72},
  dodge: {spine: [0.6, 0, 0], aL: [-0.7, 0, 0.5], aR: [-0.7, 0, -0.5], lL: [-1.1, 0, 0.1], sL: [1.6, 0, 0], lR: [-0.5, 0, -0.1], sR: [1.7, 0, 0], y: 0.55},
  whistle: {spine: [-0.15, 0.2, 0], head: [-0.2, -0.1, 0], aR: [-1.35, 0, 0.75], fR: [-1.85, 0, 0], aL: [-2.9, 0, 0.35], fL: [-0.1, 0, 0], y: 0.86},
  scold: {spine: [0.12, 0.35, 0], head: [-0.05, -0.25, 0.12], aR: [-1.9, 0, -0.75], fR: [-0.35, 0, 0], aL: [0.35, 0, 1], fL: [-1.6, 0, 0], y: 0.86},
  flex: {spine: [-0.1, 0, 0], head: [-0.05, 0.25, 0], aL: [0, 0, 1.5], fL: [0, 0, 2.1], aR: [0, 0, -1.5], fR: [0, 0, -2.1], y: 0.86},
  crouch: {spine: [0.75, 0, 0], head: [-0.5, 0, 0], aL: [0.6, 0, 0.7], aR: [0.6, 0, -0.7], fL: [-0.5, 0, 0], fR: [-0.5, 0, 0], lL: [-1, 0, 0.3], sL: [1.6, 0, 0], lR: [-1, 0, -0.3], sR: [1.6, 0, 0], y: 0.5},
  watch: {spine: [0.12, 0.2, 0], head: [0.28, 0.2, 0], aL: [-1.05, 0, -0.35], fL: [-1.5, 0, -0.5], aR: [-2.7, 0, -0.3], fR: [-0.2, 0, 0], y: 0.86},
  stick: {spine: [-0.12, 0.25, 0], head: [-0.12, -0.2, 0], aR: [-2.3, 0, -0.55], fR: [-0.3, 0, 0], aL: [0.35, 0, 1], fL: [-1.6, 0, 0], y: 0.84},
  nagin: {spine: [-0.18, 0, 0], head: [-0.1, 0, 0.1], aL: [-2.6, 0, 0.55], fL: [-1.1, 0, -0.5], aR: [-2.6, 0, -0.55], fR: [-1.1, 0, 0.5], lL: [-0.35, 0, 0.35], sL: [0.7, 0, 0], lR: [-0.35, 0, -0.35], sR: [0.7, 0, 0], y: 0.74},
  spin: {spine: [-0.32, 0, 0], head: [0.1, 0, 0], aL: [-1.45, 0, -0.22], fL: [-0.05, 0, 0], aR: [-1.45, 0, 0.22], fR: [-0.05, 0, 0], lL: [-0.25, 0, 0.35], sL: [0.4, 0, 0], lR: [-0.1, 0, -0.35], sR: [0.4, 0, 0], y: 0.78},
  bhL: {spine: [-0.1, 0.25, 0.22], head: [-0.05, 0, -0.25], aL: [-0.2, 0, 2.6], fL: [0, 0, 0.5], aR: [-0.2, 0, -1.5], fR: [0, 0, -1.9], lL: [-1.25, 0, 0.3], sL: [1.3, 0, 0], lR: [0, 0, -0.1], sR: [0.15, 0, 0], y: 0.86},
  bhR: {spine: [-0.1, -0.25, -0.22], head: [-0.05, 0, 0.25], aL: [-0.2, 0, 1.5], fL: [0, 0, 1.9], aR: [-0.2, 0, -2.6], fR: [0, 0, -0.5], lL: [0, 0, 0.1], sL: [0.15, 0, 0], lR: [-1.25, 0, -0.3], sR: [1.3, 0, 0], y: 0.86},
  leap: {spine: [-0.1, 0, 0], head: [0.3, 0, 0], aL: [-0.2, 0, 2.5], fL: [0, 0, 0.3], aR: [-0.2, 0, -2.5], fR: [0, 0, -0.3], lL: [-0.9, 0, 0.35], sL: [1.2, 0, 0], lR: [-0.9, 0, -0.35], sR: [1.2, 0, 0], y: 0.86},
  ride: {spine: [0.12, 0, 0], head: [-0.1, 0, 0], aL: [-1.1, 0, 0.12], fL: [-0.5, 0, 0], aR: [-1.1, 0, -0.12], fR: [-0.5, 0, 0], lL: [-1.35, 0, 0.2], sL: [1.25, 0, 0], lR: [-1.35, 0, -0.2], sR: [1.25, 0, 0], y: 0.8},
  winA: {spine: [-0.12, 0, 0], head: [-0.2, 0, 0], aL: [-2.9, 0, 0.4], fL: [-0.4, 0, 0], aR: [-2.9, 0, -0.4], fR: [-0.4, 0, 0], y: 0.86},
  winB: {spine: [-0.05, 0, 0], head: [-0.1, 0, 0], aL: [0.35, 0, 1], fL: [-1.7, 0, 0], aR: [-2.8, 0, -0.35], fR: [-0.3, 0, 0], y: 0.86}
};
export function applyPose(root, cur, pose, k, dt) {
  const f = 1 - Math.exp(-k * dt),
    b = root.userData.bones;
  for (const n in REST) {
    const t = pose[n] ?? REST[n];
    if (typeof t === 'number') cur[n] += (t - cur[n]) * f;
    else {
      const c = cur[n];
      for (let i = 0; i < 3; i++) c[i] += (t[i] - c[i]) * f;
      b[n].rotation.set(c[0], c[1], c[2]);
    }
  }
  b.hips.position.y = cur.y;
  b.hips.rotation.x += cur.tilt;
}
export const newPose = () => JSON.parse(JSON.stringify(REST));

/* ---------- loose props ---------- */
export function chappal() {
  return new Kit().add(box(0.24, 0.07, 0.48, 0.03), '#1d57c4').add(tor(0.11, 0.03, Math.PI), '#ffffff', [0, 0.04, 0.07], [0.3, 0, 0]).mesh();
}
export function autoRickshaw() {
  const G = '#1f9d4d', Y = '#ffc42e', K = '#241a1c', k = new Kit();
  k.add(box(1.5, 0.52, 1.5, 0.16), G, [0, 0.62, -0.5]).add(box(1.1, 0.62, 0.7, 0.24), G, [0, 0.66, 0.72]).add(box(1.52, 0.1, 1.52, 0.04), Y, [0, 0.86, -0.5]);
  k.add(box(1.52, 0.24, 2.0, 0.12), Y, [0, 1.92, -0.32]).add(box(1.44, 0.95, 0.14, 0.06), Y, [0, 1.42, -1.2]).add(box(0.9, 0.3, 0.16, 0.05), '#9fd9ea', [0, 1.5, -1.24]);
  k.add(box(1.2, 0.72, 0.07, 0.03), '#bdeaf2', [0, 1.45, 0.68], [-0.24, 0, 0]);
  for (const s of [1, -1]) {
    k.add(box(0.07, 0.95, 0.07, 0.03), K, [s * 0.66, 1.42, 0.62], [-0.24, 0, 0]).add(cyl(0.3, 0.3, 0.2), K, [s * 0.68, 0.3, -0.72], [0, 0, H]).add(cyl(0.13, 0.13, 0.22), '#e8dcc3', [s * 0.68, 0.3, -0.72], [0, 0, H]);
    k.add(ball(0.09), Y, [s * 0.42, 0.72, 1.0]).add(box(0.22, 0.12, 0.05, 0.02), '#e2332c', [s * 0.55, 0.7, -1.27]);
  }
  k.add(cyl(0.3, 0.3, 0.18), K, [0, 0.3, 1.0], [0, 0, H]).add(cyl(0.13, 0.13, 0.2), '#e8dcc3', [0, 0.3, 1.0], [0, 0, H]).add(ball(0.15), '#fff3b8', [0, 0.86, 1.05]);
  k.add(box(1.25, 0.4, 0.5, 0.1), '#7c1f2b', [0, 1, -0.75]).add(tor(0.3, 0.05), '#ff8a14', [0, 1.06, 0.98], [0.2, 0, 0], [1.2, 0.8, 1]);
  return k.mesh();
}
export function gossipAunty(c1, c2) {
  const k = new Kit(), SK = '#bd8050', HR = '#241619';
  k.add(cyl(0.26, 0.44, 0.9), c1, [0, 0.45, 0]).add(cyl(0.445, 0.45, 0.07), '#ffc02e', [0, 0.04, 0]).add(ball(0.34), c2, [0, 1.05, 0], [0, 0, 0], [1, 0.9, 0.85]);
  k.add(tor(0.33, 0.08), c1, [0, 1.02, 0], [0, H, 0], [0.88, 1.1, 1.8]).add(ball(0.31), SK, [0, 1.6, 0]).add(ball(0.33), HR, [0, 1.67, -0.06], [-0.3, 0, 0], [1, 0.9, 1]).add(ball(0.16), HR, [0, 1.8, -0.32]);
  for (const s of [1, -1]) k.add(ball(0.065), '#fff', [s * 0.12, 1.6, 0.28], [0, 0, 0], [1, 1.2, 0.5]).add(ball(0.034), '#1a1012', [s * 0.11, 1.6, 0.31]).add(cap(0.09, 0.32), SK, [s * 0.38, 1.14, 0.12], [-0.6, 0, s * 0.7]);
  return k.add(ball(0.03), '#d3122b', [0, 1.72, 0.29]).add(ball(0.05), '#8e1426', [0, 1.46, 0.28], [0, 0, 0], [1, 1.2, 0.5]).mesh();
}

/* a box big enough for a customer */
export function parcel() {
  const k = new Kit(), C = '#c98d4e', T = '#f4d9a0', I = '#5a3420';
  k.add(box(1.75, 1.7, 1.75, 0.05), C).add(box(1.78, 1.73, 0.3, 0.03), T);
  k.add(box(0.72, 0.03, 0.55, 0.01), '#fffaf0', [0.42, 0.87, 0.45]);
  for (let i = 0; i < 3; i++) k.add(box(0.5 - i * 0.1, 0.02, 0.06, 0.005), I, [0.42, 0.89, 0.3 + i * 0.14]);
  // "this side up" arrows, printed upside down of course
  for (const q of [1, -1]) k.add(box(0.09, 0.5, 0.03, 0.01), I, [q * 0.3 - 0.35, 0.1, 0.885]).add(new THREE.ConeGeometry(0.17, 0.26, 3), I, [q * 0.3 - 0.35, -0.24, 0.885], [Math.PI, 0, 0], [1, 1, 0.12]);
  k.add(ball(0.2), '#e0352e', [0.52, -0.3, 0.87], [0, 0, 0], [1, 1, 0.1]).add(ball(0.13), '#fffaf0', [0.52, -0.3, 0.89], [0, 0, 0], [1, 1, 0.1]);
  return k.mesh();
}
/* 100 kg each side. Do not try at home. */
export function dumbbell() {
  const k = new Kit().add(cyl(0.1, 0.1, 2.3), '#c9d2dc', [0, 0, 0], [H, 0, 0]);
  for (const q of [1, -1]) {
    [[0.62, 0.3, 0.72, '#2b2a3a'], [0.5, 0.24, 1.0, '#e0352e'], [0.36, 0.2, 1.22, '#2b2a3a']].forEach(([r, h, z, c]) => k.add(cyl(r, r, h, 18), c, [0, 0, q * z], [H, 0, 0]));
    k.add(cyl(0.45, 0.45, 0.31, 18), '#ffc02e', [0, 0, q * 0.72], [H, 0, 0]).add(cyl(0.13, 0.13, 0.3), '#c9d2dc', [0, 0, q * 1.3], [H, 0, 0]);
  }
  return k.mesh();
}
export function scooter() {
  const k = new Kit(), O = '#ff6b2c', K = '#2b2226', W = '#fffaf0';
  k.add(box(0.56, 0.5, 1.05, 0.2), O, [0, 0.58, -0.55]).add(box(0.46, 0.14, 1.0, 0.06), K, [0, 0.88, -0.45]).add(box(0.5, 0.1, 0.7, 0.04), K, [0, 0.34, 0.2]);
  k.add(box(0.62, 0.8, 0.13, 0.06), O, [0, 0.72, 0.62], [-0.22, 0, 0]).add(box(0.36, 0.34, 0.04, 0.02), W, [0, 0.8, 0.7], [-0.22, 0, 0]).add(cyl(0.045, 0.045, 0.5), K, [0, 1.2, 0.5], [-0.22, 0, 0]);
  k.add(cap(0.045, 0.75), K, [0, 1.42, 0.45], [0, 0, H]).add(ball(0.14), '#fff3b8', [0, 1.24, 0.62]).add(box(0.3, 0.1, 0.06, 0.02), '#e0352e', [0, 0.68, -1.08]);
  for (const z of [0.8, -0.72]) k.add(cyl(0.3, 0.3, 0.17), K, [0, 0.3, z], [0, 0, H]).add(cyl(0.13, 0.13, 0.19), W, [0, 0.3, z], [0, 0, H]);
  for (const q of [1, -1]) k.add(cyl(0.02, 0.02, 0.3), K, [q * 0.35, 1.55, 0.47], [0, 0, -q * 0.3]).add(ball(0.09), K, [q * 0.42, 1.72, 0.47], [0, 0, 0], [1.2, 0.8, 0.4]);
  return k.mesh();
}
export function laddoo() {
  const k = new Kit().add(ball(0.92, 18), '#f59a1c');
  for (let i = 0; i < 70; i++) {
    const y = 1 - (2 * (i + 0.5)) / 70, a = i * 2.4, r = Math.sqrt(1 - y * y);
    k.add(ball(0.15, 7), i % 9 === 0 ? '#5f9e3d' : i % 7 === 0 ? '#8e3b1c' : i % 2 ? '#ffb32e' : '#ff9a14', [Math.cos(a) * r * 0.87, y * 0.87, Math.sin(a) * r * 0.87]);
  }
  return k.mesh();
}
export function speaker() {
  const k = new Kit().add(box(1.3, 2.3, 0.9, 0.08), '#2b2438').add(box(1.36, 0.1, 0.96, 0.04), '#ff4f7e', [0, 1.15, 0]);
  for (const [y, r] of [[-0.45, 0.48], [0.6, 0.31]]) k.add(cyl(r, r, 0.1, 20), '#ffc02e', [0, y, 0.45], [H, 0, 0]).add(cyl(r * 0.84, r * 0.84, 0.12, 20), '#4a4160', [0, y, 0.46], [H, 0, 0]).add(ball(r * 0.4), '#ff4f7e', [0, y, 0.5]);
  return k.mesh();
}
export function discoBall() {
  const k = new Kit(), P = ['#ffffff', '#9be7f2', '#ff9dbb', '#ffe07a', '#c9b3ff', '#dfe9f5'];
  for (let j = 1; j < 9; j++) {
    const a = (j / 9) * Math.PI, n = Math.max(5, Math.round(Math.sin(a) * 15));
    for (let i = 0; i < n; i++) {
      const b = (i / n) * Math.PI * 2, r = Math.sin(a) * 0.55;
      k.add(box(0.19, 0.17, 0.05, 0.015), P[(i * 7 + j * 5) % 6], [Math.sin(b) * r, Math.cos(a) * 0.55, Math.cos(b) * r], [-(H - a), b, 0], 1, 'YXZ');
    }
  }
  return k.add(ball(0.52), '#6a5f8a').add(cyl(0.03, 0.03, 4), '#2b2438', [0, 2.4, 0]).mesh();
}

export const FIGHTERS = {
  anna: {
    id: 'anna', name: 'Auto Anna', line: 'Meter is broken. So are you.', make: autoAnna, speed: 4.8, pow: 1, color: '#ffb81f',
    moves: {p: 'Meter Down', p3: 'Double Meter', k: 'Side Stand Kick', g: 'One and Half'}, sup: 'Return Empty', supSub: 'His auto drifts through the ring',
    intro: ['Koramangala? Two hundred extra.', 'No change, only punches.'], win: ['Return empty, brother.', 'Five star rating, please.'], hit: ['Aiyo!', 'Ey, my shirt!', 'Loss for me, sir!'],
    supPose: 'whistle', winPose: 'winA', skin: '#a8683c'
  },
  aunty: {
    id: 'aunty', name: 'Society Aunty', line: 'She knows what time you came home.', make: societyAunty, speed: 4.1, pow: 0.97, color: '#ff4f9a',
    moves: {p: 'Belan Jab', p3: 'Full Belan', k: 'Chappal Kick', g: 'Shaadi Kab?'}, sup: 'Log Kya Kahenge', supSub: 'Gossip closes in from all sides',
    intro: ['Beta, park outside the gate.', 'I will tell your mother.'], win: ['Now greet me properly.', 'Tell everyone. I already did.'], hit: ['Hai hai!', 'My blood pressure!', 'Such manners!'],
    supPose: 'scold', winPose: 'winB', skin: '#c98a58'
  },
  gym: {
    id: 'gym', name: 'Gym Bhai', line: 'Skipped leg day. Again.', make: gymBhai, speed: 4.5, pow: 1.2, color: '#ffd21f',
    moves: {p: 'One More Rep', p3: 'Drop Set', k: 'Rare Leg Day', g: 'Spot Me Bhai'}, sup: 'One Last Set', supSub: 'Spins a giant dumbbell, then throws it', cry: 'Hold my protein!',
    intro: ['Bro, what do you bench?', 'Rest day? Never heard of it.'], win: ['Easy set. Next!', 'Now carry my gym bag.'], hit: ['Cramp! Cramp!', 'My protein!', 'Not the face, bro!'],
    supPose: 'flex', winPose: 'flex', tip: 'Run from the dumbbell'
  },
  delivery: {
    id: 'delivery', name: 'Delivery Bhaiya', line: 'Reached your gate. Which gate?', make: deliveryBhaiya, speed: 5.3, pow: 0.89, color: '#ff6b2c',
    moves: {p: 'Order Up', p3: 'Combo Offer', k: 'Doorstep Kick', g: 'Wrong Address'}, sup: 'Ten Minute Delivery', supSub: 'Packs you in a box and ships you', cry: 'Package for you!',
    intro: ['Sir, location is wrong.', 'OTP please, sir.'], win: ['Delivered. Bye, sir.', 'Left it with the security.'], hit: ['Careful, fragile!', 'My bag!', 'Sir, please!'],
    supPose: 'watch', winPose: 'winA', turn: 0.5, tip: 'Keep moving or get packed'
  },
  dadi: {
    id: 'dadi', name: 'Dadi', line: 'Eighty two. Still undefeated.', make: dadi, speed: 3.9, pow: 1.05, reach: 0.3, color: '#5b8fe0',
    moves: {p: 'Stick Check', p3: 'Old School', k: 'Knee Is Fine', g: 'Come, Eat'}, sup: 'Ek Laddoo Aur', supSub: 'Giant laddoos roll across the ring',
    intro: ['So thin! Eat something first.', 'In my time, we fought barefoot.'], win: ['Good fight. Wear a sweater.', 'Now sit. Food is ready.'], hit: ['Arre beta!', 'My chashma!', 'My poor knee!'],
    supPose: 'stick', winPose: 'winB', tip: 'Step out of the laddoo lane'
  },
  baraati: {
    id: 'baraati', name: 'Baraati Uncle', line: 'Not invited. Already dancing.', make: baraatiUncle, speed: 4.6, pow: 1.06, color: '#c07bff',
    moves: {p: 'Thumka Jab', p3: 'One More Song', k: 'Nagin Kick', g: 'Selfie Please'}, sup: 'Balle Balle', supSub: 'Grows giant and dances all over you', cry: 'Oye, balle balle!',
    intro: ['Where is the paneer counter?', 'Bhaiya, change the song!'], win: ['DJ, once more!', 'Best wedding ever.'], hit: ['My safa!', 'My back! My back!', 'Volume down!'],
    supPose: 'nagin', winPose: 'nagin', tip: 'Run! Watch the circle'
  }
};
