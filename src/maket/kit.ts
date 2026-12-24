// Small building kit for the scale model: cached materials, geometry batches and shapes shared by the rooms and objects.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const PAPER = '#f3f3ee';
export const INK = '#12291f';
export const MAT = '#17614f';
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

/** Period of the flutes in a cut cardboard edge, as a multiple of the sheet's thickness. */
const FLUTE = 1.45;
/**
 * A piece of white-faced corrugated cardboard: the two large faces are paper, the four cut edges show the flutes.
 * The thinnest side of the box is the thickness of the sheet, unless `thin` names another axis (0 = x, 1 = y, 2 = z).
 */
export function sheet(
  b: Batch,
  face: THREE.Material,
  edge: THREE.Material,
  [x, y, z, w, h, d]: [x: number, y: number, z: number, w: number, h: number, d: number],
  thin = [w, h, d].indexOf(Math.min(w, h, d))
) {
  const size = [w, h, d];
  const T = size[thin];
  const at = [x, y + h / 2, z];
  for (let axis = 0; axis < 3; axis++)
    for (const s of [-1, 1]) {
      // the two axes spanning this face; for an edge, u runs along the cut and v across the thickness
      let [u, v] = [0, 1, 2].filter(k => k !== axis);
      if (axis !== thin && u === thin) [u, v] = [v, u];
      const g = new THREE.PlaneGeometry(1, 1);
      const p = g.attributes.position as THREE.BufferAttribute,
        n = g.attributes.normal as THREE.BufferAttribute,
        uv = g.attributes.uv as THREE.BufferAttribute;
      const q = [0, 0, 0],
        m = [0, 0, 0];
      m[axis] = s;
      for (let i = 0; i < 4; i++) {
        const a = p.getX(i),
          c = p.getY(i);
        q[axis] = at[axis] + (s * size[axis]) / 2;
        q[u] = at[u] + a * size[u];
        q[v] = at[v] + c * size[v];
        p.setXYZ(i, q[0], q[1], q[2]);
        n.setXYZ(i, m[0], m[1], m[2]);
        if (axis === thin) uv.setXY(i, q[u] / 5, q[v] / 5);
        else uv.setXY(i, (a * size[u]) / (T * FLUTE), c + 0.5);
      }
      // keep the winding facing outward: u × v points along +axis only when the three follow each other in order
      if (((u + 1) % 3 === v ? 1 : -1) * s < 0) g.setIndex([0, 1, 2, 2, 1, 3]);
      b.add(axis === thin ? face : edge, g);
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
/** What is printed on a person's card: clothes, arms, hair and face in shades of their own colour. */
function figurePrint(pose: Pose, hair: Hair, color: string, back: boolean) {
  const S = 420; // pixels per unit; the canvas covers x -0.65..0.65 and y 0..1.8
  const tone = (to: string, k: number) => '#' + new THREE.Color(color).lerp(new THREE.Color(to), k).getHexString();
  const t = canvasTexture(1.3 * S, 1.8 * S, c => {
    c.translate(0.65 * S, 1.8 * S);
    c.scale(S, -S);
    c.lineCap = c.lineJoin = 'round';
    const fill = (style: string, path: () => void) => {
      c.fillStyle = style;
      c.beginPath();
      path();
      c.fill();
    };
    fill(color, () => c.rect(-1, 0, 2, 2));
    // trousers and shoes
    fill(tone(INK, 0.62), () => c.rect(-1, 0, 2, 0.86));
    fill(tone('#ffffff', 0.82), () => c.rect(-1, 0, 2, 0.085));
    // hem of the shirt and its neckline
    c.strokeStyle = tone(INK, 0.45);
    c.lineWidth = 0.012;
    c.beginPath();
    c.moveTo(-0.3, 0.875);
    c.lineTo(0.3, 0.875);
    c.stroke();
    if (!back) {
      fill(tone('#ffffff', 0.7), () => c.ellipse(0, 1.44, 0.075, 0.075, 0, 0, 7));
      c.beginPath();
      c.arc(0, 1.44, 0.078, Math.PI, 0);
      c.stroke();
    }
    // sleeves with their outline, hands on top
    const bones = ARMS[pose];
    for (const [style, w] of [
      [tone(INK, 0.45), 0.112],
      [tone('#ffffff', 0.12), 0.088]
    ] as const) {
      c.strokeStyle = style;
      c.lineWidth = w;
      for (const [s, ex, ey, hx, hy] of bones) {
        c.beginPath();
        c.moveTo(s * 0.175, 1.33);
        c.lineTo(s * ex, ey);
        c.lineTo(s * hx, hy);
        c.stroke();
      }
    }
    for (const [s, , , hx, hy] of bones) fill(tone('#ffffff', 0.7), () => c.ellipse(s * hx, hy, 0.046, 0.046, 0, 0, 7));
    // head
    fill(tone('#ffffff', 0.7), () => c.rect(-0.05, 1.42, 0.1, 0.12));
    const dark = tone(INK, 0.7);
    if (hair === 'long') fill(dark, () => c.rect(-0.2, back ? 1.34 : 1.44, 0.4, 0.5));
    else fill(back ? dark : tone('#ffffff', 0.7), () => c.rect(-0.2, 1.49, 0.4, 0.4));
    if (!back) {
      fill(tone('#ffffff', 0.7), () => c.ellipse(0, 1.59, 0.092, 0.115, 0, 0, 7));
      if (hair !== 'none')
        fill(dark, () => {
          c.moveTo(-0.2, 1.63);
          c.quadraticCurveTo(-0.06, 1.66, 0.03, 1.7);
          c.quadraticCurveTo(0.09, 1.68, 0.2, 1.62);
          c.lineTo(0.2, 1.9);
          c.lineTo(-0.2, 1.9);
        });
      for (const s of [-1, 1]) fill(INK, () => c.ellipse(s * 0.042, 1.605, 0.0105, 0.014, 0, 0, 7));
    }
  });
  // extruded shapes use their own x and y as texture coordinates
  t.repeat.set(1 / 1.3, 1 / 1.8);
  t.offset.set(0.5, 0);
  return t;
}
/** A person as a die-cut card: printed front and back, bare paper on the cut edge. */
export function standee(pose: Pose, hair: Hair, color: string) {
  const solid = extrude(figure(pose, hair), 0.06, 0.006, 10).translate(0, 0, -0.03);
  const src = solid.index ? solid.toNonIndexed() : solid;
  const names = ['position', 'normal', 'uv'] as const;
  const piles = [0, 1, 2].map(() => names.map(() => [] as number[])); // front, back, edge
  const normal = src.getAttribute('normal');
  for (let v = 0; v < normal.count; v += 3) {
    const nz = normal.getZ(v);
    const pile = piles[nz > 0.9 ? 0 : nz < -0.9 ? 1 : 2];
    names.forEach((n, k) => {
      const a = src.getAttribute(n);
      for (let i = v; i < v + 3; i++) for (let j = 0; j < a.itemSize; j++) pile[k].push(a.array[i * a.itemSize + j]);
    });
  }
  const g = new THREE.BufferGeometry();
  names.forEach((n, k) =>
    g.setAttribute(
      n,
      new THREE.Float32BufferAttribute(
        piles.flatMap(p => p[k]),
        n === 'uv' ? 2 : 3
      )
    )
  );
  let at = 0;
  piles.forEach((p, i) => {
    g.addGroup(at, p[0].length / 3, i);
    at += p[0].length / 3;
  });
  src.dispose();
  const print = (back: boolean) =>
    new THREE.MeshStandardMaterial({ map: figurePrint(pose, hair, color, back), roughness: 0.8 });
  const o = new THREE.Mesh(g, [print(false), print(true), mat(PAPER, { r: 0.95 })]);
  o.castShadow = o.receiveShadow = true;
  return o;
}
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
