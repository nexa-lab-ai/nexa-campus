// The objects on the four workshop plinths, one per kind of work, plus the caliper of NEXA-Bench. Everything is built from code.
import * as THREE from 'three';
import {
  INK,
  YELLOW,
  ball,
  box,
  canvasTexture,
  clamp,
  cyl,
  damp,
  extrude,
  lerp,
  mat,
  mesh,
  polygon,
  rbox,
  seeded,
  smooth
} from './kit';

export type Frame = { t: number; dt: number; on: number; pointer: THREE.Vector2 };
export type Prop = {
  group: THREE.Group;
  /** on: 0..1, how much this object is the current subject */
  update?: (f: Frame) => void;
  /** the visitor touched it */
  poke: () => void;
};
/** Light burst shared by the objects. */
export type Burst = (at: THREE.Vector3, power: number, color?: string) => void;

const TAU = Math.PI * 2;
const WHITE = '#ffffff',
  PALE = '#dfe3e4',
  GREY = '#a3acaf';
/** A flat block of an interface, standing a little proud of the layer below. */
const block = (x: number, y: number, w: number, h: number, color: string, d = 0.03) =>
  mesh(rbox(w, h, d, Math.min(0.02, d / 2.2), 2), mat(color, { r: 0.55 }), x, y, d / 2);

// ---------- applications: a window and a phone whose layers come apart ----------
export function application(): Prop {
  const g = new THREE.Group();
  const layered = (w: number, h: number, r: number, layers: THREE.Object3D[][]) => {
    const o = new THREE.Group();
    o.add(mesh(rbox(w, h, 0.07, r, 4), mat(INK, { r: 0.4 }), 0, 0, -0.035));
    const levels = layers.map(parts => {
      const l = new THREE.Group();
      l.add(...parts);
      o.add(l);
      return l;
    });
    return { o, levels };
  };
  const win = layered(2, 1.3, 0.05, [
    [block(0, 0, 1.88, 1.18, WHITE, 0.02)],
    [
      block(0, 0.53, 1.88, 0.12, PALE),
      block(-0.75, -0.06, 0.38, 1.06, PALE),
      block(-0.22, 0.2, 0.46, 0.38, GREY),
      block(0.3, 0.2, 0.46, 0.38, GREY),
      block(0.78, 0.2, 0.3, 0.38, GREY),
      block(0.17, -0.33, 1.24, 0.44, PALE)
    ],
    [
      ...[0.12, 0.2, 0.15, 0.28, 0.24, 0.34].map((h, i) => block(-0.3 + i * 0.12, -0.5 + h / 2, 0.07, h, INK, 0.04)),
      block(0.6, -0.42, 0.32, 0.14, YELLOW, 0.05),
      block(-0.8, 0.28, 0.2, 0.05, INK, 0.03),
      block(-0.8, 0.16, 0.2, 0.05, GREY, 0.03),
      block(-0.8, 0.04, 0.2, 0.05, GREY, 0.03)
    ]
  ]);
  win.o.position.set(-0.14, 0.86, -0.32);
  win.o.rotation.x = -0.07;
  g.add(win.o, mesh(box(0.9, 0.05, 0.5), mat(INK, { r: 0.5 }), -0.14, 0.025, -0.4));
  g.add(mesh(box(0.14, 0.4, 0.05), mat(INK, { r: 0.5 }), -0.14, 0.2, -0.42));
  const phone = layered(0.5, 1.02, 0.07, [
    [block(0, 0, 0.44, 0.96, WHITE, 0.02)],
    [block(0, 0.24, 0.36, 0.3, GREY), block(0, -0.02, 0.36, 0.12, PALE), block(0, -0.18, 0.36, 0.12, PALE)],
    [block(0, -0.37, 0.36, 0.12, YELLOW, 0.04), block(-0.06, 0.24, 0.12, 0.05, INK, 0.03)]
  ]);
  phone.o.position.set(0.86, 0.55, 0.42);
  phone.o.rotation.set(-0.1, -0.22, 0);
  g.add(phone.o, mesh(box(0.44, 0.04, 0.3), mat(INK, { r: 0.5 }), 0.86, 0.02, 0.4));
  let open = 1,
    apart = 0;
  return {
    group: g,
    poke: () => (open = open ? 0 : 1),
    update({ t, dt, on }) {
      apart = damp(apart, on > 0.5 ? open : 0, 3.2, dt);
      const breathe = 1 + Math.sin(t * 0.9) * 0.05;
      win.levels.forEach((l, i) => (l.position.z = apart * breathe * [0.05, 0.22, 0.44][i] + i * 0.012));
      phone.levels.forEach((l, i) => (l.position.z = apart * breathe * [0.03, 0.13, 0.26][i] + i * 0.012));
    }
  };
}

// ---------- automation: loose papers go under the gate and come out in order ----------
export function automation(): Prop {
  const g = new THREE.Group();
  const ink = mat(INK, { r: 0.45 }),
    steel = mat('#b9c0c3', { r: 0.4, m: 0.6 });
  g.add(mesh(rbox(2.36, 0.14, 0.86, 0.06), ink, 0, 0.47, 0));
  for (const x of [-0.92, 0.92])
    for (const z of [-0.32, 0.32]) g.add(mesh(cyl(0.035, 0.035, 0.42, 12), steel, x, 0.2, z));
  g.add(mesh(box(2.1, 0.05, 0.08), steel, 0, 0.12, -0.32), mesh(box(2.1, 0.05, 0.08), steel, 0, 0.12, 0.32));
  // the gate
  for (const z of [-0.5, 0.5]) g.add(mesh(box(0.3, 1.06, 0.1), ink, 0, 0.87, z));
  g.add(mesh(rbox(0.42, 0.24, 1.14, 0.04), ink, 0, 1.44, 0));
  const lamp = mesh(box(0.05, 0.05, 0.86), mat(YELLOW, { e: 0.8 }), 0.215, 1.42, 0, false);
  g.add(lamp);
  const rnd = seeded(23);
  const print = canvasTexture(128, 160, c => {
    c.fillStyle = WHITE;
    c.fillRect(0, 0, 128, 160);
    c.fillStyle = GREY;
    for (let i = 0; i < 6; i++) c.fillRect(16, 24 + i * 20, [96, 80, 92, 60, 88, 50][i], 7);
  });
  const paper = new THREE.MeshStandardMaterial({ map: print, roughness: 0.8 });
  const N = 6;
  const items = Array.from({ length: N }, () => {
    const o = new THREE.Group();
    const page = mesh(box(0.42, 0.03, 0.54), paper);
    const tab = mesh(rbox(0.15, 0.045, 0.15, 0.02), mat(YELLOW, { r: 0.45 }), 0.11, 0.025, 0.16);
    o.add(page, tab);
    g.add(o);
    return { o, tab, turn: (rnd() - 0.5) * 1.5, tilt: (rnd() - 0.5) * 0.3, z: (rnd() - 0.5) * 0.22 };
  });
  let at = 0,
    fast = 0;
  return {
    group: g,
    poke: () => (fast = 1),
    update({ dt, on }) {
      fast = Math.max(0, fast - dt * 0.35);
      at += dt * (0.05 + 0.05 * on + smooth(fast) * 0.5);
      items.forEach((m, i) => {
        const u = (at + i / N) % 1;
        const loose = 1 - smooth(clamp((u - 0.36) / 0.12));
        m.o.position.set(lerp(-1.02, 1.02, u), 0.56 + loose * 0.05, m.z * loose);
        m.o.rotation.set(0, m.turn * loose, m.tilt * loose);
        m.o.scale.setScalar(Math.max(0.001, smooth(clamp(Math.min(u, 1 - u) / 0.07))));
        m.tab.scale.setScalar(Math.max(0.001, smooth(clamp((u - 0.5) / 0.05))));
      });
    }
  };
}

// ---------- agents: one core that reads the calendar, mail, files and people, and hands out the work ----------
export function agent(): Prop {
  const g = new THREE.Group();
  const ink = mat(INK, { r: 0.4 }),
    rod = mat('#b9c0c3', { r: 0.4, m: 0.5 });
  g.add(mesh(cyl(1.08, 1.1, 0.07, 72), ink, 0, 0.035, 0), mesh(cyl(0.035, 0.035, 0.8, 14), rod, 0, 0.45, 0));
  const core = new THREE.Group();
  core.position.y = 1.02;
  const ring = mesh(new THREE.TorusGeometry(0.37, 0.028, 12, 64), mat(YELLOW, { r: 0.4, e: 0.15 }));
  core.add(mesh(ball(0.27, 40), ink), ring);
  g.add(core);
  const icon = (draw: (c: CanvasRenderingContext2D) => void) =>
    new THREE.MeshStandardMaterial({
      roughness: 0.6,
      map: canvasTexture(128, 128, c => {
        c.fillStyle = WHITE;
        c.fillRect(0, 0, 128, 128);
        c.fillStyle = c.strokeStyle = INK;
        c.lineWidth = 9;
        c.lineJoin = c.lineCap = 'round';
        draw(c);
      })
    });
  const faces = [
    // calendar
    icon(c => {
      c.strokeRect(26, 32, 76, 68);
      c.fillRect(26, 32, 76, 18);
      for (let i = 0; i < 6; i++) c.fillRect(38 + (i % 3) * 21, 60 + Math.floor(i / 3) * 18, 10, 10);
    }),
    // mail
    icon(c => {
      c.strokeRect(24, 36, 80, 58);
      c.beginPath();
      c.moveTo(26, 40);
      c.lineTo(64, 70);
      c.lineTo(102, 40);
      c.stroke();
    }),
    // file
    icon(c => {
      c.strokeRect(34, 24, 60, 80);
      for (let i = 0; i < 3; i++) c.fillRect(47, 44 + i * 17, 34, 7);
    }),
    // table
    icon(c => {
      c.strokeRect(24, 30, 80, 68);
      c.beginPath();
      for (const y of [53, 75]) {
        c.moveTo(24, y);
        c.lineTo(104, y);
      }
      c.moveTo(56, 30);
      c.lineTo(56, 98);
      c.stroke();
    }),
    // person
    icon(c => {
      c.beginPath();
      c.arc(64, 46, 17, 0, TAU);
      c.fill();
      c.beginPath();
      c.arc(64, 104, 34, Math.PI, 0);
      c.fill();
    })
  ];
  const tiles = faces.map((face, i) => {
    const a = (i / faces.length) * TAU - Math.PI / 2 + 0.32;
    const o = new THREE.Group();
    const y = 0.62 + (i % 2) * 0.26;
    const at = new THREE.Vector3(Math.cos(a) * 0.86, y, Math.sin(a) * 0.86);
    o.position.copy(at);
    const side = mat(WHITE, { r: 0.6 });
    o.add(mesh(box(0.42, 0.42, 0.05), [side, side, side, side, face, side] as unknown as THREE.Material));
    g.add(o, mesh(cyl(0.018, 0.018, y - 0.2, 10), rod, at.x, (y - 0.2) / 2 + 0.03, at.z));
    // the line from the core to this tile
    const from = core.position,
      link = mesh(cyl(0.009, 0.009, from.distanceTo(at), 8).rotateX(Math.PI / 2), rod);
    link.position.copy(from).lerp(at, 0.5);
    link.lookAt(at);
    g.add(link);
    return { o, at };
  });
  const pulse = mesh(ball(0.055, 18), mat(YELLOW, { r: 0.3, e: 0.5 }));
  g.add(pulse);
  let step = 0,
    fast = 0;
  return {
    group: g,
    poke: () => (fast = 1),
    update({ t, dt, on }) {
      fast = Math.max(0, fast - dt * 0.3);
      step += dt * (0.35 + 0.25 * on + fast * 1.6);
      const k = Math.floor(step) % tiles.length,
        u = step % 1;
      // out to the tile, a moment there, and back
      const reach = smooth(clamp(u < 0.5 ? u / 0.4 : (1 - u) / 0.4));
      pulse.position.copy(core.position).lerp(tiles[k].at, reach);
      ring.rotation.set(Math.PI / 2 + Math.sin(t * 0.7) * 0.35, Math.cos(t * 0.6) * 0.35, 0);
      tiles.forEach((x, i) => x.o.scale.setScalar(damp(x.o.scale.x, i === k && reach > 0.85 ? 1.16 : 1, 9, dt)));
    }
  };
}

// ---------- prototypes: the same screen as wireframe, as plain build and as finished product ----------
export function prototype(): Prop {
  const g = new THREE.Group();
  const W = 0.58,
    H = 1.16;
  const wire = (x: number, y: number, w: number, h: number, t = 0.014) => {
    const m = mat(INK, { r: 0.5 });
    const o = new THREE.Group();
    for (const s of [-1, 1]) {
      o.add(mesh(box(w + t, t, t), m, x, y + (s * h) / 2, 0), mesh(box(t, h, t), m, x + (s * w) / 2, y, 0));
    }
    return o;
  };
  const layout: [number, number, number, number][] = [
    [0, 0.3, 0.44, 0.34],
    [0, 0.02, 0.44, 0.12],
    [0, -0.15, 0.44, 0.12],
    [0, -0.4, 0.44, 0.15]
  ];
  const stages = [0, 1, 2].map(i => {
    const o = new THREE.Group();
    const h = 0.1 + i * 0.16;
    g.add(mesh(box(0.74, h, 0.9), mat(i === 2 ? INK : i ? GREY : PALE, { r: 0.6 }), -0.76 + i * 0.76, h / 2, 0));
    if (i === 0) o.add(wire(0, 0, W, H, 0.024), ...layout.map(b => wire(...b)));
    else {
      o.add(mesh(rbox(W, H, 0.08, 0.07, 4), mat(i === 1 ? WHITE : INK, { r: 0.4 }), 0, 0, -0.04));
      if (i === 2) o.add(block(0, 0, W - 0.06, H - 0.06, WHITE, 0.012));
      layout.forEach(([x, y, w, hh], k) =>
        o.add(block(x, y, w, hh, i === 1 ? PALE : [GREY, PALE, PALE, YELLOW][k], 0.035))
      );
      if (i === 2) o.add(block(-0.07, 0.3, 0.2, 0.05, WHITE, 0.05), block(0, -0.4, 0.16, 0.04, INK, 0.05));
    }
    o.position.set(-0.76 + i * 0.76, h + H / 2 + 0.02, 0);
    o.rotation.x = -0.06;
    g.add(o);
    return { o, y: h + H / 2 + 0.02 };
  });
  let at = 9;
  return {
    group: g,
    poke: () => (at = 0),
    update({ dt, on }) {
      at += dt;
      if (at > 7 && on > 0.6) at = 0;
      stages.forEach((s, i) => {
        const p = clamp((at - i * 0.42) / 0.95);
        s.o.position.y = s.y + Math.sin(p * Math.PI) * 0.16;
        s.o.rotation.y = smooth(p) * TAU;
      });
    }
  };
}

// ---------- NEXA-Bench: a vernier caliper measuring five blocks, one per contributor ----------
export function caliper(colors: string[]): Prop {
  const g = new THREE.Group();
  const steel = mat('#ccd2d6', { r: 0.3, m: 0.85 }),
    dark = mat(INK, { r: 0.5 });
  const sizes = [0.62, 0.4, 0.74, 0.3, 0.52];
  const xs = [-2.15, -1.08, 0, 1.06, 2.08];
  const blocks = sizes.map((w, i) => {
    const m = mat(colors[i], { r: 0.5 });
    const b = new THREE.Group();
    b.add(mesh(rbox(w, 0.5, 0.6, 0.04), m, 0, 0.25, 0));
    // each block hints at its field: text lines, picture frame, film strip, resistor bands, exam sheet
    const white = mat('#ffffff', { r: 0.7 });
    if (i === 0)
      for (let k = 0; k < 3; k++)
        b.add(mesh(box(w * (0.72 - k * 0.14), 0.045, 0.02), white, -w * 0.07 * k, 0.37 - k * 0.11, 0.3, false));
    if (i === 1)
      b.add(
        mesh(box(w * 0.7, 0.3, 0.02), white, 0, 0.26, 0.3, false),
        mesh(ball(0.06, 14).scale(1, 1, 0.3), m, 0, 0.26, 0.312, false)
      );
    if (i === 2)
      for (let k = 0; k < 4; k++)
        b.add(
          mesh(box(0.08, 0.07, 0.02), white, -0.26 + k * 0.172, 0.42, 0.3, false),
          mesh(box(0.08, 0.07, 0.02), white, -0.26 + k * 0.172, 0.08, 0.3, false)
        );
    if (i === 3)
      for (let k = 0; k < 3; k++)
        b.add(
          mesh(box(0.035, 0.5, 0.605), [mat('#7a3b12'), white, mat('#e8412a')][k], -0.08 + k * 0.08, 0.252, 0, false)
        );
    if (i === 4)
      for (let k = 0; k < 3; k++)
        b.add(
          mesh(box(0.06, 0.06, 0.02), white, -0.14, 0.38 - k * 0.12, 0.3, false),
          mesh(box(0.2, 0.03, 0.02), white, 0.05, 0.38 - k * 0.12, 0.3, false)
        );
    b.position.set(xs[i], 0, 0);
    g.add(b);
    return b;
  });
  const cal = new THREE.Group();
  const scale = canvasTexture(1024, 64, c => {
    c.fillStyle = '#dde2e4';
    c.fillRect(0, 0, 1024, 64);
    c.fillStyle = INK;
    for (let i = 0; i <= 120; i++) c.fillRect(6 + i * 8.4, 64 - (i % 10 === 0 ? 40 : i % 5 === 0 ? 28 : 17), 2, 64);
  });
  const face = new THREE.MeshStandardMaterial({ map: scale, roughness: 0.32, metalness: 0.6 });
  const beam = mesh(
    box(3.3, 0.2, 0.07),
    [steel, steel, steel, steel, face, steel] as unknown as THREE.Material,
    1.35,
    0.93,
    0
  );
  const jaw = (dir: 1 | -1) =>
    mesh(
      extrude(
        polygon([
          [0, 0],
          [0, 0.86],
          [-dir * 0.34, 0.86],
          [-dir * 0.34, 0.66],
          [-dir * 0.1, 0]
        ]),
        0.07,
        0.008
      ).translate(0, 0, -0.035),
      steel,
      0,
      0.17,
      0
    );
  const left = jaw(1);
  const right = new THREE.Group();
  right.add(
    jaw(-1),
    mesh(rbox(0.62, 0.32, 0.13, 0.03), steel, 0.33, 0.93, 0.01),
    mesh(rbox(0.36, 0.15, 0.03, 0.02), dark, 0.36, 0.95, 0.075)
  );
  const read = mesh(box(0.28, 0.07, 0.01), mat(YELLOW, { e: 0.6 }), 0.36, 0.95, 0.092, false);
  right.add(read, mesh(cyl(0.05, 0.05, 0.08, 16), dark, 0.2, 1.12, 0));
  cal.add(beam, left, right);
  cal.position.z = 0.02;
  g.add(cal);
  let i = 0,
    wait = 0,
    y = 0.9,
    x = xs[0],
    gap = 0.9;
  return {
    group: g,
    poke: () => (wait = 99),
    update({ dt, on }) {
      wait += dt * (on > 0.4 ? 1 : 0);
      if (wait > 3.4) {
        i = (i + 1) % 5;
        wait = 0;
      }
      // lift, slide over, lower, close on the block
      const travel = wait < 1.1;
      y = damp(y, travel ? 0.72 : 0, 6, dt);
      x = damp(x, xs[i], wait > 0.35 ? 6 : 0.5, dt);
      const w = sizes[i];
      gap = damp(gap, wait > 1.7 ? w : w + 0.34, 6, dt);
      cal.position.y = y;
      left.position.x = x - gap / 2;
      right.position.x = x + gap / 2;
      beam.position.x = x - gap / 2 + 1.3;
      read.scale.x = 0.3 + gap;
      blocks.forEach((b, k) => (b.position.y = damp(b.position.y, k === i && wait > 1.9 ? 0.03 : 0, 8, dt)));
    }
  };
}
