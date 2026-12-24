// Small building kit for the scale model: cached materials, geometry batches and shapes shared by the rooms and objects.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const PAPER = '#f4f4f2';
export const INK = '#171b1d';
/** The studio backdrop: must equal --ground in src/styles.css, so the page and the picture have no seam. */
export const GROUND = '#ced3d4';
export const YELLOW = '#ffd21f';

type MatOpt = { r?: number; m?: number; e?: number; o?: number; flat?: boolean; side?: THREE.Side };
const cache = new Map<string, THREE.MeshStandardMaterial>();
/** Shared standard material. e = emissive strength, o = opacity. */
export function mat(color: string, { r = 0.62, m = 0, e = 0, o = 1, flat = false, side }: MatOpt = {}) {
  const k = [color, r, m, e, o, flat, side].join();
  let x = cache.get(k);
  if (!x) {
    x = new THREE.MeshStandardMaterial({
      color,
      roughness: r,
      metalness: m,
      emissive: e ? color : '#000',
      emissiveIntensity: e,
      transparent: o < 1,
      opacity: o,
      flatShading: flat,
      side: side ?? THREE.FrontSide
    });
    cache.set(k, x);
  }
  return x;
}
/** A material of its own, for parts whose colour or glow changes. */
export const ownMat = (color: string, opt: MatOpt = {}) => mat(color, opt).clone();
export function clearMaterials() {
  cache.forEach(m => m.dispose());
  cache.clear();
}

/**
 * The whole model is cast in white; an object takes on its own colours when the visitor gets to it.
 * Returns the dial: 0 = plain white cast, 1 = full colour.
 */
export function inkable(root: THREE.Object3D) {
  const ink = { value: 0 };
  const done = new Map<THREE.Material, THREE.Material>();
  const shared = new Set<THREE.Material>(cache.values());
  const dye = (m: THREE.Material) => {
    let d = done.get(m);
    if (d) return d;
    // materials from the cache are used by several objects, so this one gets its own copy
    d = shared.has(m) ? m.clone() : m;
    d.onBeforeCompile = s => {
      s.uniforms.ink = ink;
      s.fragmentShader = s.fragmentShader
        .replace('void main() {', 'uniform float ink;\nvoid main() {')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float tone = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
          diffuseColor.rgb = mix(vec3(0.6 + 0.3 * sqrt(tone)), diffuseColor.rgb, ink);`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.9, roughnessFactor, ink);'
        )
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= ink;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= ink;');
    };
    d.customProgramCacheKey = () => 'ink';
    done.set(m, d);
    return d;
  };
  root.traverse(o => {
    const x = o as THREE.Mesh;
    if (x.material) x.material = Array.isArray(x.material) ? x.material.map(dye) : dye(x.material);
  });
  return ink;
}

export function mesh(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, cast = true) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = cast;
  o.receiveShadow = true;
  return o;
}
export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const rbox = (w: number, h: number, d: number, r = 0.05, s = 3) => new RoundedBoxGeometry(w, h, d, s, r);
export const cyl = (r1: number, r2: number, h: number, s = 28) => new THREE.CylinderGeometry(r1, r2, h, s);
export const ball = (r: number, s = 24) => new THREE.SphereGeometry(r, s, Math.round(s * 0.7));
/** Box geometry whose base sits at y. */
export const boxAt = (x: number, y: number, z: number, w: number, h: number, d: number) =>
  box(w, h, d).translate(x, y + h / 2, z);

/** Collects geometry per material and turns each pile into one mesh (one draw call). */
export class Batch {
  private piles = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(m: THREE.Material, ...geos: THREE.BufferGeometry[]) {
    const pile = this.piles.get(m) ?? [];
    // merging needs matching attributes: drop indices so boxes, cylinders and extrusions can mix
    for (const g of geos) pile.push(g.index ? g.toNonIndexed() : g);
    this.piles.set(m, pile);
  }
  build(parent: THREE.Object3D, shade?: (g: THREE.BufferGeometry) => void) {
    this.piles.forEach((geos, m) => {
      for (const g of geos)
        for (const k of Object.keys(g.attributes)) if (!/^(position|normal|uv)$/.test(k)) g.deleteAttribute(k);
      const g = mergeGeometries(geos, false)!;
      shade?.(g);
      const o = new THREE.Mesh(g, m);
      o.castShadow = o.receiveShadow = true;
      o.matrixAutoUpdate = false;
      parent.add(o);
      geos.forEach(x => x.dispose());
    });
    this.piles.clear();
  }
}

export function extrude(shape: THREE.Shape | THREE.Shape[], depth: number, bevel = 0, curve = 10) {
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    curveSegments: curve,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2
  });
}
export function polygon(points: [number, number][]) {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}

/** A limb: a tapered bar with round ends between two points. */
function limb(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const s = new THREE.Shape();
  s.absarc(x1, y1, r1, a + Math.PI / 2, a + Math.PI * 1.5, false);
  s.absarc(x2, y2, r2, a - Math.PI / 2, a + Math.PI / 2, false);
  s.closePath();
  return s;
}
const oval = (x: number, y: number, rx: number, ry: number) => {
  const s = new THREE.Shape();
  s.absellipse(x, y, rx, ry, 0, Math.PI * 2, false, 0);
  return s;
};
export type Pose = 'pocket' | 'wave' | 'show' | 'walk' | 'hold';
export type Hair = 'long' | 'short' | 'none';
/** Arms of each pose: side (-1 left, 1 right), elbow x and y, hand x and y. */
const DOWN = [0.255, 1.08, 0.245, 0.84] as const;
const ARMS: Record<Pose, (readonly [number, number, number, number, number])[]> = {
  pocket: [
    [-1, 0.32, 1.08, 0.155, 0.9],
    [1, ...DOWN]
  ],
  wave: [
    [-1, ...DOWN],
    [1, 0.36, 1.2, 0.4, 1.5]
  ],
  show: [
    [-1, 0.36, 1.2, 0.58, 1.38],
    [1, 0.32, 1.08, 0.155, 0.9]
  ],
  walk: [
    [-1, 0.28, 1.09, 0.38, 0.9],
    [1, 0.27, 1.08, 0.2, 0.86]
  ],
  hold: [
    [-1, 0.29, 1.09, 0.08, 1.1],
    [1, 0.29, 1.09, 0.06, 1.13]
  ]
};
/** Scale figure cut from card, 1.75 units tall, feet at y = 0. Overlapping parts of one colour read as a single piece. */
export function figure(pose: Pose, hair: Hair) {
  const torso = new THREE.Shape();
  torso.moveTo(-0.155, 0.8);
  torso.quadraticCurveTo(-0.15, 0.98, -0.135, 1.06);
  torso.quadraticCurveTo(-0.17, 1.22, -0.2, 1.32);
  torso.quadraticCurveTo(-0.19, 1.4, -0.06, 1.42);
  torso.lineTo(0.06, 1.42);
  torso.quadraticCurveTo(0.19, 1.4, 0.2, 1.32);
  torso.quadraticCurveTo(0.17, 1.22, 0.135, 1.06);
  torso.quadraticCurveTo(0.15, 0.98, 0.155, 0.8);
  torso.closePath();
  const parts = [torso, limb(0, 1.38, 0.05, 0, 1.52, 0.048), oval(0, 1.6, 0.108, 0.135)];
  const leg = (x: number, foot: number, out: number) =>
    parts.push(limb(x, 0.82, 0.08, foot, 0.09, 0.05), limb(foot, 0.035, 0.035, foot + out, 0.03, 0.03));
  if (pose === 'walk') {
    leg(-0.07, -0.21, -0.08);
    leg(0.07, 0.17, 0.09);
  } else {
    leg(-0.082, -0.1, -0.08);
    leg(0.082, 0.115, 0.08);
  }
  for (const [s, ex, ey, hx, hy] of ARMS[pose])
    parts.push(
      limb(s * 0.175, 1.33, 0.052, s * ex, ey, 0.042),
      limb(s * ex, ey, 0.042, s * hx, hy, 0.034),
      oval(s * hx, hy, 0.042, 0.042)
    );
  if (hair === 'long') {
    const h = new THREE.Shape();
    h.moveTo(-0.17, 1.36);
    h.quadraticCurveTo(-0.13, 1.5, -0.135, 1.62);
    h.absarc(0, 1.625, 0.138, Math.PI, 0, true);
    h.quadraticCurveTo(0.13, 1.5, 0.17, 1.36);
    h.closePath();
    parts.push(h);
  } else if (hair === 'short') {
    const h = new THREE.Shape();
    h.moveTo(-0.122, 1.6);
    h.quadraticCurveTo(-0.15, 1.77, 0.0, 1.765);
    h.quadraticCurveTo(0.09, 1.79, 0.13, 1.71);
    h.quadraticCurveTo(0.135, 1.66, 0.12, 1.6);
    h.closePath();
    parts.push(h);
  }
  return parts;
}
/** A person as a plain scale figure, the way architects show people: one silhouette, one colour. */
export const person = (pose: Pose, hair: Hair, color: string) =>
  mesh(extrude(figure(pose, hair), 0.05, 0.006, 12).translate(0, 0, -0.025), mat(color, { r: 0.7, e: 0.2 }));
/** One closed outline of a standing person, for the dashed silhouette at the empty desk. */
export function figureOutline() {
  const s = new THREE.Shape();
  s.moveTo(-0.17, 0);
  s.lineTo(-0.16, 0.8);
  s.quadraticCurveTo(-0.29, 0.86, -0.28, 1.06);
  s.quadraticCurveTo(-0.27, 1.38, -0.07, 1.42);
  s.quadraticCurveTo(-0.045, 1.44, -0.05, 1.49);
  s.absellipse(0, 1.61, 0.115, 0.14, -2.05, -1.09, true, 0);
  s.quadraticCurveTo(0.045, 1.44, 0.07, 1.42);
  s.quadraticCurveTo(0.27, 1.38, 0.28, 1.06);
  s.quadraticCurveTo(0.29, 0.86, 0.16, 0.8);
  s.lineTo(0.17, 0);
  s.lineTo(0.05, 0);
  s.lineTo(0, 0.72);
  s.lineTo(-0.05, 0);
  s.closePath();
  return s;
}

export function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Deterministic random numbers, so the model looks the same on every visit. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
/** Frame-rate independent easing toward a target. */
export const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));
