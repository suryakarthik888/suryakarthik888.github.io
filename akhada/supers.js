/* Akhada (c) 2026 Surya Karthik. supers.js: one entry per fighter super. Each has begin, step, end, and sets s.threat when a hit is about to land */
import * as THREE from 'three';
import {parcel, dumbbell, scooter, laddoo, speaker, discoBall} from './fighters.js';
import {RING} from './arena.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0];
const flat = (geo, col, op) => {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false}));
  m.rotation.x = -Math.PI / 2;
  return m;
};

/* X = {sc, foe, strike(s, o, dmg, opts, names), puff, shake, sfx, end, cheer} from game.js */
export function makeSupers(X) {
  const pool = (n, make) =>
    Array.from({length: n}, () => {
      const m = make();
      m.visible = false;
      X.sc.add(m);
      return m;
    });
  const waves = pool(3, () => {
    const g = new THREE.Group();
    g.add(flat(new THREE.RingGeometry(0.9, 1, 56), '#fff0d2', 0.95), flat(new THREE.RingGeometry(0.72, 0.9, 56), '#ffbe2b', 0.6));
    g.children.forEach((c, i) => (c.position.y = 0.07 - i * 0.01));
    return g;
  });
  const [crate] = pool(1, parcel), [bell] = pool(1, dumbbell), [bike] = pool(1, scooter);
  crate.rotation.order = bell.rotation.order = bike.rotation.order = 'YXZ';
  const marks = pool(1, () => {
    const g = new THREE.Group();
    g.add(flat(new THREE.RingGeometry(0.86, 1, 32), '#fffaf0', 1), flat(new THREE.CircleGeometry(0.86, 32), '#e0352e', 0.45));
    g.children.forEach((c, i) => (c.position.y = 0.06 - i * 0.01));
    return g;
  });
  const balls = pool(2, laddoo);
  const lanes = pool(2, () => {
    const g = new THREE.Group(), m = flat(new THREE.PlaneGeometry(1.7, RING * 2), '#ffbe2b', 0.5);
    m.position.y = 0.05;
    g.add(m);
    return g;
  });
  const disco = discoBall(), spk = pool(2, speaker);
  disco.visible = false;
  X.sc.add(disco);
  const swirl = pool(1, () => {
    const g = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const m = flat(new THREE.RingGeometry(1.5 + i * 0.32, 1.62 + i * 0.32, 26, 1, i * 2.1, 2.2), i % 2 ? '#fffaf0' : '#ffd23f', 0.8);
      m.position.y = 0.25 + i * 0.26;
      g.add(m);
    }
    return g;
  })[0];
  const mark = marks[0];
  const hide = (...a) => a.flat().forEach(m => (m.visible = false));

  return {
    /* giant dumbbell falls in, he spins like a hammer thrower, then lets go */
    gym: {
      begin(s) {
        s.f.set('act', {pose: 'lift'});
        s.f.big = 1.4;
        bell.visible = true;
        s.v = 0;
        s.ph = 'drop';
      },
      step(s, dt) {
        const f = s.f, o = X.foe(f), d = Math.hypot(o.x - f.x, o.z - f.z);
        if (s.ph === 'drop') {
          const u = clamp(s.t / 0.75, 0, 1);
          bell.position.set(f.x, 3.05 + (1 - u * u) * 11, f.z);
          bell.rotation.set(0, Math.PI / 2 + s.t * 3, 0);
          if (u >= 1) {
            s.ph = 'spin';
            s.t0 = s.t;
            f.set('spin');
            f.w = 3;
            swirl.visible = true;
            X.sfx('big');
            X.shake(0.6);
            X.puff(f.x, 0.1, f.z, 18, 5, 1.3);
          }
        } else if (s.ph === 'spin') {
          const u = s.t - s.t0;
          f.w = Math.min(19, f.w + dt * 17);
          const px = Math.sin(f.yaw), pz = Math.cos(f.yaw);
          bell.position.set(f.x + px * 2.05, 1.25 + Math.sin(u * 5) * 0.16, f.z + pz * 2.05);
          bell.rotation.set(0.05, f.yaw, 0);
          swirl.position.set(f.x, 0, f.z);
          swirl.rotation.y = f.yaw * 0.8;
          swirl.children.forEach(m => (m.material.opacity = 0.75 * clamp(f.w / 19, 0, 1)));
          if (u > (s.nw || 0)) {
            s.nw = u + Math.max(0.17, 0.5 - u * 0.3);
            X.sfx('whoosh');
            X.puff(f.x + px * 2, 0.12, f.z + pz * 2, 2, 3, 1.2);
          }
          // the wind drags you in
          if (d < 4.6 && d > 1.2 && ['idle', 'atk', 'hurt'].includes(o.st)) {
            o.x += ((f.x - o.x) / d) * dt * 1.7;
            o.z += ((f.z - o.z) / d) * dt * 1.7;
          }
          if (d < 3.4) s.threat = 1;
          if (f.w > 9 && d < 2.9) X.strike(s, o, 8, {x: f.x, z: f.z, push: 9, knock: 1, up: 6.5}, ['One more!', 'Light weight!', 'Feel the pump!'], 2, 1.1);
          if (u > 3.3) {
            s.ph = 'fly';
            s.t0 = s.t;
            s.from = bell.position.clone();
            swirl.visible = false;
            X.sfx('dodge');
            X.say(f, 'Catch, bro!', 1);
            f.big = 1;
            f.set('hurt', {stun: 1.7}); // dizzy, and open to a hit
          }
        } else if (s.ph === 'fly') {
          const u = (s.t - s.t0) / 1.05;
          if (u < 0.72) (s.tx = o.x), (s.tz = o.z);
          mark.visible = u < 1;
          mark.position.set(s.tx, 0, s.tz);
          mark.scale.setScalar(1.5);
          const k = clamp(u, 0, 1);
          bell.position.set(s.from.x + (s.tx - s.from.x) * k, 1.2 + Math.sin(k * Math.PI) * 6.5 - k * 0.6, s.from.z + (s.tz - s.from.z) * k);
          bell.rotation.set(s.t * 9, 0.6, 0);
          if (u > 0.76) s.threat = 1;
          if (u >= 1) {
            s.ph = 'land';
            s.t0 = s.t;
            bell.rotation.set(0, Math.PI / 2, 0);
            bell.position.set(s.tx, 0.62, s.tz);
            X.slam(s, o, s.tx, s.tz, 1.55, 12, 'One Last Set!');
            X.say(f, 'Room is spinning…', 1.3);
          }
        } else {
          const u = s.t - s.t0;
          if (u > 0.45) {
            bell.position.x += dt * 5 * (s.tx >= 0 ? 1 : -1);
            bell.rotation.x += 0;
            bell.rotation.z -= dt * 7 * (s.tx >= 0 ? 1 : -1);
            bell.scale.setScalar(clamp(1 - (u - 0.9) * 3, 0.01, 1));
          }
          if (u > 1.25) X.end();
        }
      },
      end(s) {
        s.f.big = 1;
        if (['act', 'spin'].includes(s.f.st)) s.f.set('idle');
        hide(bell, swirl, mark);
        bell.scale.setScalar(1);
      }
    },
    /* a box drops on you, he tapes it, ships it, and throws it at the wrong address */
    delivery: {
      begin(s) {
        Object.assign(s, {ph: 'aim', t0: s.t, k: 0});
      },
      step(s, dt) {
        const f = s.f, o = X.foe(f), u = s.t - s.t0;
        if (s.ph === 'aim') {
          if (u < 0.62) (s.tx = o.x + o.vx * 0.16), (s.tz = o.z + o.vz * 0.16);
          mark.visible = crate.visible = true;
          mark.position.set(s.tx, 0, s.tz);
          mark.scale.setScalar(1.6 - clamp(u, 0, 0.62) * 0.65);
          const q = clamp((u - 0.35) / 0.6, 0, 1);
          crate.position.set(s.tx, 0.86 + (1 - q * q) * 9.5, s.tz);
          crate.rotation.set(0, 0.35, 0);
          if (u > 0.68) s.threat = 1;
          if (u >= 0.95) {
            X.sfx('thud');
            X.shake(0.4);
            X.puff(s.tx, 0.1, s.tz, 14, 4, 1.2);
            mark.visible = false;
            s.t0 = s.t;
            if (Math.hypot(o.x - s.tx, o.z - s.tz) < 1.12 && X.strike(s, o, 5, {x: s.tx + 0.01, z: s.tz, push: 0, stun: 0.3}, ['Packed!'], 1)) {
              if (o.hp <= 0) return X.end();
              s.ph = 'tape';
              o.set('act', {pose: 'crouch'});
              o.hide = true;
              f.set('act', {pose: 'ride'});
              s.fx = f.x;
              s.fz = f.z;
              s.n = 0;
            } else {
              s.ph = 'miss';
              s.k++;
              X.word(s.tx, s.tz, pick(['Not home!', 'Door locked!', 'Wrong flat!']));
            }
          }
        } else if (s.ph === 'miss') {
          crate.rotation.z = u * 1.5;
          crate.scale.setScalar(clamp(1 - (u - 0.12) * 4, 0.01, 1));
          if (u > 0.36) {
            crate.scale.setScalar(1);
            if (s.k >= 4) return X.end();
            s.ph = 'aim';
            s.t0 = s.t;
          }
        } else if (s.ph === 'tape') {
          o.x = s.tx;
          o.z = s.tz;
          crate.rotation.z = Math.sin(u * 38) * 0.09;
          crate.scale.set(1 + Math.sin(u * 30) * 0.05, 1 - Math.sin(u * 30) * 0.05, 1);
          if (u > (s.nt || 0)) {
            s.nt = u + 0.2;
            X.sfx('tape');
          }
          const a = Math.atan2(s.tx, s.tz);
          s.a0 = a;
          bike.visible = true;
          const k = clamp(u / 0.6, 0, 1), rr = 3.7;
          f.x = s.fx + (Math.sin(a) * rr - s.fx) * k;
          f.z = s.fz + (Math.cos(a) * rr - s.fz) * k;
          f.y = 0.16;
          f.yaw = a + Math.PI / 2;
          bike.position.set(f.x + Math.sin(f.yaw) * 0.35, 0, f.z + Math.cos(f.yaw) * 0.35);
          bike.rotation.y = f.yaw;
          if (u > 0.75) {
            s.ph = 'ride';
            s.t0 = s.t;
            s.bx = s.tx;
            s.bz = s.tz;
            X.sfx('horn');
            X.engine(true);
          }
        } else if (s.ph === 'ride') {
          const L = 2.7, k = clamp(u / L, 0, 1), a = s.a0 + (k * k * (3 - 2 * k)) * 8.2, rr = 3.7 + Math.sin(u * 5) * 0.35;
          f.x = Math.sin(a) * rr;
          f.z = Math.cos(a) * rr;
          f.yaw = a + Math.PI / 2 + Math.sin(u * 5) * 0.14;
          f.y = 0.16 + Math.abs(Math.sin(u * 13)) * 0.1;
          const fx = Math.sin(f.yaw), fz = Math.cos(f.yaw), j = clamp(u * 3.5, 0, 1);
          bike.position.set(f.x + fx * 0.35, f.y - 0.16, f.z + fz * 0.35);
          bike.rotation.set(0, f.yaw, 0.24);
          const cx = f.x - fx * 1.15, cz = f.z - fz * 1.15;
          crate.scale.setScalar(1 - 0.22 * j);
          crate.position.set(s.bx + (cx - s.bx) * j, 0.86 + j * 0.95 + Math.abs(Math.sin(u * 13)) * 0.28, s.bz + (cz - s.bz) * j);
          crate.rotation.set(0, f.yaw + 0.2, 0.24 + Math.sin(u * 17) * 0.13);
          o.x = crate.position.x;
          o.z = crate.position.z;
          if (Math.random() < dt * 30) X.puff(f.x - fx, 0.12, f.z - fz, 1, 1.4, 1.2);
          if (u > (s.ns ?? 0.35)) {
            s.ns = u + 0.85;
            X.say(o, pick(['Hello?! Hello?!', 'It is dark in here!', 'I did not order this!', 'Sir! Slow! Slow!', 'Cancel! Cancel!']), 0.8);
          }
          if (k >= 1) {
            s.ph = 'toss';
            s.t0 = s.t;
            s.from = crate.position.clone();
            s.tx = -f.x * 0.62;
            s.tz = -f.z * 0.62;
            f.set('idle');
            f.y = 0;
            X.engine(false);
            X.sfx('dodge');
          }
        } else if (s.ph === 'toss') {
          const k = clamp(u / 0.75, 0, 1);
          crate.position.set(s.from.x + (s.tx - s.from.x) * k, s.from.y * (1 - k) + 0.7 * k + Math.sin(k * Math.PI) * 4.5, s.from.z + (s.tz - s.from.z) * k);
          crate.rotation.set(u * 9, u * 4, 0);
          o.x = crate.position.x;
          o.z = crate.position.z;
          bike.scale.setScalar(clamp(1 - u * 3, 0.01, 1));
          if (k >= 1) {
            o.hide = false;
            o.set('idle');
            o.inv = 0;
            crate.visible = false;
            X.boxBurst(s.tx, s.tz);
            s.cd = 0;
            X.strike(s, o, 20, {x: o.x - 0.01, z: o.z - 0.1, push: 4, knock: 1, up: 8.5}, ['Delivered!'], 1);
            X.sfx('bell');
            X.say(f, 'OTP please.', 1.4);
            s.ph = 'done';
            s.t0 = s.t;
          }
        } else if (u > 0.4) X.end();
      },
      end(s) {
        const o = X.foe(s.f);
        o.hide = false;
        if (o.st === 'act') o.set('idle');
        if (s.f.st === 'act') s.f.set('idle');
        s.f.y = s.f.st === 'idle' ? 0 : s.f.y;
        X.engine(false);
        hide(crate, mark, bike);
        for (const m of [crate, bike]) m.scale.setScalar(1);
        crate.rotation.set(0, 0, 0);
      }
    },
    /* a lane lights up, then a laddoo the size of a scooter comes through */
    dadi: {
      begin(s) {
        Object.assign(s, {next: 0.05, k: 0, l: []});
      },
      step(s, dt) {
        const o = X.foe(s.f);
        if (s.k < 4 && s.t > s.next) {
          const i = s.k % 2, a = Math.atan2(o.x, o.z) + Math.PI + rnd(-0.8, 0.8), sx = Math.sin(a) * (RING + 1.6), sz = Math.cos(a) * (RING + 1.6), y = Math.atan2(o.x - sx, o.z - sz);
          const q = {b: balls[i], m: lanes[i], x: sx, z: sz, dx: Math.sin(y), dz: Math.cos(y), y, t: 0};
          s.l = s.l.filter(p => p.b !== q.b);
          const mid = -(sx * q.dx + sz * q.dz);
          q.m.position.set(sx + q.dx * mid, 0.002 * i, sz + q.dz * mid);
          q.m.rotation.y = y;
          q.m.visible = q.b.visible = true;
          q.b.rotation.order = 'YXZ';
          s.l.push(q);
          s.k++;
          s.next = s.t + 1.2;
        }
        for (const q of s.l) {
          q.t += dt;
          const go = q.t - 0.55;
          q.m.children[0].material.opacity = go < 0 ? 0.32 + 0.25 * Math.sin(q.t * 24) : clamp(0.4 - go, 0, 1);
          if (go > 0) {
            q.x += q.dx * 9.6 * dt;
            q.z += q.dz * 9.6 * dt;
            if (Math.random() < dt * 25) X.puff(q.x, 0.15, q.z, 1, 1.5, 1.2);
          }
          const over = Math.abs(Math.hypot(q.x, q.z) - RING - 0.5);
          q.b.position.set(q.x, 0.95 + Math.max(0, 1 - over) * 0.6, q.z);
          q.b.rotation.y = q.y;
          q.b.rotation.x = Math.max(0, go) * 10;
          const rx = o.x - q.x, rz = o.z - q.z, along = rx * q.dx + rz * q.dz, side = Math.abs(rx * q.dz - rz * q.dx);
          if (go > 0 && side < 1.2 && along > 0 && along < 2.8) s.threat = 1;
          if (go > 0 && !q.hit && Math.hypot(rx, rz) < 1.3) {
            if (X.strike(s, o, 13, {x: q.x, z: q.z, push: 8, knock: 1, up: 6}, ['Ek Laddoo Aur!', 'Eat properly!'], 3)) q.hit = 1;
          }
          if (Math.hypot(q.x, q.z) > RING + 3) q.b.visible = q.m.visible = false;
        }
        if (s.t > 6) X.end();
      },
      end() {
        hide(balls, lanes);
      }
    },
    /* DJ starts, he grows as big as a pandal, and bhangras on top of you */
    baraati: {
      begin(s) {
        Object.assign(s, {ph: 'grow', t0: s.t, k: 0, nb: 0, b: 0});
        s.f.set('act', {pose: 'nagin'});
        s.f.big = 2.7;
        disco.visible = true;
        X.sfx('grow');
        spk.forEach((m, i) => {
          const a = Math.PI + (i ? 0.62 : -0.62);
          m.position.set(Math.sin(a) * (RING + 1.5), 1.15, Math.cos(a) * (RING + 1.5));
          m.rotation.y = a + Math.PI;
          m.visible = true;
        });
      },
      step(s, dt) {
        const f = s.f, o = X.foe(f), u = s.t - s.t0;
        if (s.t > s.nb) {
          s.nb = s.t + 0.2206; // half a beat at 136 bpm, same as the drop
          s.b++;
          X.cheer(0.9);
        }
        const beat = Math.abs(Math.sin(s.t * 7.12));
        disco.position.set(0, 7.6 + Math.max(0, 1 - s.t * 2) * 4, -3);
        disco.rotation.y += dt * 3;
        spk.forEach(m => m.scale.setScalar((1 + beat * 0.12) * clamp(s.t * 4, 0.01, 1)));
        f.yaw += Math.atan2(Math.sin(-f.yaw), Math.cos(-f.yaw)) * Math.min(1, dt * 8); // dances to the audience
        const dance = () => {
          f.a.pose = s.b % 4 < 2 ? 'bhL' : 'bhR';
          f.y = beat * 0.22;
        };
        if (s.ph === 'grow') {
          if (u > 0.55) dance();
          if (u > 1) (s.ph = 'jump'), (s.t0 = s.t), (s.x0 = f.x), (s.z0 = f.z);
        } else if (s.ph === 'jump') {
          const L = 0.78, k = clamp(u / L, 0, 1);
          if (k < 0.62) (s.tx = o.x), (s.tz = o.z);
          mark.visible = true;
          mark.position.set(s.tx, 0, s.tz);
          mark.scale.setScalar(1.85);
          f.a.pose = 'leap';
          f.x = s.x0 + (s.tx - s.x0) * k;
          f.z = s.z0 + (s.tz - s.z0) * k;
          f.y = Math.sin(k * Math.PI) * 3.6;
          if (k > 0.66) s.threat = 1;
          if (k >= 1) {
            f.y = 0;
            mark.visible = false;
            s.k++;
            s.hit = X.slam(s, o, f.x, f.z, 1.7, 11, pick(['Balle Balle!', 'Shava Shava!', 'Chak de!']));
            const w = waves[s.k % 3];
            w.visible = true;
            w.position.set(f.x, 0, f.z);
            w.userData.r = 1;
            s.ph = 'dance';
            s.t0 = s.t;
          }
        } else if (s.ph === 'dance') {
          dance();
          // extra little stamps while you are stuck underneath
          if (s.hit && u > (s.ns || 0) && u < 0.75) {
            s.ns = u + 0.24;
            X.sfx('thud');
            X.shake(0.25);
            X.puff(f.x, 0.1, f.z, 6, 4, 1.1);
          }
          if (u > (s.hit ? 0.95 : 0.42)) {
            s.ns = 0;
            if (s.k >= 5 || s.n >= 2) {
              s.ph = 'out';
              f.big = 1;
              X.sfx('shrink');
              X.say(f, 'Ab mera ghutna…', 1.3);
            } else (s.ph = 'jump'), (s.x0 = f.x), (s.z0 = f.z);
            s.t0 = s.t;
          }
        } else {
          f.y = 0;
          f.a.pose = 'crouch';
          if (u > 0.75) X.end();
        }
        for (const w of waves)
          if (w.visible) {
            w.userData.r += dt * 8;
            w.scale.set(w.userData.r, 1, w.userData.r);
            w.children.forEach(c => (c.material.opacity = clamp(1 - w.userData.r / 4.5, 0, 1)));
            if (w.userData.r > 4.5) w.visible = false;
          }
      },
      end(s) {
        s.f.big = 1;
        if (s.f.st === 'act') s.f.set('idle');
        s.f.y = 0;
        hide(disco, spk, waves, mark);
      }
    }
  };
}
