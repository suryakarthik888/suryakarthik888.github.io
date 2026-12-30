/* 00-setup.js — Imports, DOM helpers, math + random helpers */
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const $ = id => document.getElementById(id);
const touch = matchMedia('(pointer:coarse)').matches;
const small = () => innerWidth < 700;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  lerp = (a, b, t) => a + (b - a) * t,
  sstep = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
let seed = 7;
const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  rr = (a, b) => a + R() * (b - a),
  pick = a => a[(Math.random() * a.length) | 0];
function noise(x, z) {
  return (
    Math.sin(x * 0.013 + 1.3) * Math.cos(z * 0.011) * 0.6 +
    Math.sin(x * 0.031 + z * 0.027) * 0.3 +
    Math.sin(x * 0.071 - z * 0.059) * 0.12
  );
}
