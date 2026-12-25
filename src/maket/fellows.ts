// The coloured objects, part 3: the desks of Elif Naz, Duygu and Alper.
import * as THREE from 'three';
import type { Prop } from './works';
import {
  Batch,
  INK,
  PAPER,
  YELLOW,
  ball,
  box,
  boxAt,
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

const printed = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, roughness: 0.7 });

// ---------- Elif Naz: a clapperboard that deals three films (her app suggests three for a mood) ----------
const POSTERS: ((c: CanvasRenderingContext2D) => void)[] = [
  // sun over hills
  c => {
    c.fillStyle = '#ffb84d';
    c.fillRect(0, 0, 200, 290);
    c.fillStyle = '#fff3d6';
    c.beginPath();
    c.arc(128, 104, 42, 0, 7);
    c.fill();
    c.fillStyle = '#c2571f';
    c.beginPath();
    c.moveTo(0, 230);
    c.quadraticCurveTo(70, 130, 200, 214);
    c.lineTo(200, 290);
    c.lineTo(0, 290);
    c.fill();
  },
  // moon over the sea
  c => {
    c.fillStyle = '#1d3a6b';
    c.fillRect(0, 0, 200, 290);
    c.fillStyle = '#f4f0dc';
    c.beginPath();
    c.arc(92, 92, 40, 0, 7);
    c.fill();
    c.fillStyle = '#1d3a6b';
    c.beginPath();
    c.arc(110, 82, 36, 0, 7);
    c.fill();
    c.fillStyle = '#5f8fd0';
    for (let i = 0; i < 4; i++) c.fillRect(20 + i * 12, 188 + i * 22, 160 - i * 24, 8);
  },
  // two figures
  c => {
    c.fillStyle = '#2d8f7b';
    c.fillRect(0, 0, 200, 290);
    c.fillStyle = '#f6e7c8';
    for (const [x, h] of [
      [68, 150],
      [130, 176]
    ]) {
      c.beginPath();
      c.arc(x, 290 - h, 22, 0, 7);
      c.fill();
      c.beginPath();
      c.roundRect(x - 28, 290 - h + 30, 56, h, 24);
      c.fill();
    }
  }
];
export function clapper(color: string): Prop {
  const g = new THREE.Group();
  const dark = mat(INK, { r: 0.5 }),
    white = mat('#ffffff', { r: 0.5 });
  g.add(mesh(rbox(1.5, 0.08, 0.7, 0.03), dark, 0, 0.04, 0));
  const W = 1.24,
    H = 0.78,
    T = 0.07;
  // three posters behind the slate, each on its own rod
  const posters = POSTERS.map((draw, i) => {
    const p = new THREE.Group();
    const face = printed(canvasTexture(200, 290, draw));
    const sheet = new THREE.Mesh(box(0.42, 0.61, 0.025), [white, white, white, white, face, white]);
    sheet.castShadow = sheet.receiveShadow = true;
    sheet.position.y = 1.0;
    p.add(sheet, mesh(cyl(0.012, 0.012, 1, 8), dark, 0, 0.4, 0));
    p.position.set((i - 1) * 0.12, 0.1, -0.2 - (i % 2) * 0.05);
    g.add(p);
    return p;
  });
  const slate = new THREE.Group();
  const print = canvasTexture(496, 312, c => {
    c.fillStyle = color;
    c.fillRect(0, 0, 496, 312);
    c.strokeStyle = '#fff';
    c.lineWidth = 7;
    c.strokeRect(22, 22, 452, 268);
    c.beginPath();
    c.moveTo(22, 112);
    c.lineTo(474, 112);
    c.moveTo(22, 200);
    c.lineTo(474, 200);
    c.moveTo(174, 22);
    c.lineTo(174, 112);
    c.moveTo(324, 22);
    c.lineTo(324, 112);
    c.stroke();
    c.fillStyle = '#fff';
    for (const [x, y, w] of [
      [44, 58, 88],
      [196, 58, 56],
      [346, 58, 100],
      [44, 148, 260],
      [44, 238, 180]
    ])
      c.fillRect(x, y, w, 16);
  });
  const body = mat(color, { r: 0.5 });
  const board = new THREE.Mesh(box(W, H, T), [body, body, body, body, printed(print), body]);
  board.castShadow = board.receiveShadow = true;
  board.position.y = H / 2;
  // striped sticks: the lower one is fixed, the upper one swings on the hinge at the left end
  const stick = () => {
    const s = new THREE.Group();
    s.add(mesh(box(W, 0.13, T), white, W / 2, 0.065, 0));
    const b = new Batch();
    for (let i = 0; i < 5; i++) {
      const x = 0.04 + i * 0.255;
      b.add(
        dark,
        extrude(
          polygon([
            [x, 0],
            [x + 0.12, 0],
            [x + 0.18, 0.13],
            [x + 0.06, 0.13]
          ]),
          T + 0.006
        ).translate(0, 0, -T / 2 - 0.003)
      );
    }
    b.build(s);
    return s;
  };
  const low = stick(),
    arm = stick();
  low.position.set(-W / 2, H, 0);
  arm.position.set(-W / 2, H + 0.135, 0);
  slate.add(
    board,
    low,
    arm,
    mesh(cyl(0.035, 0.035, T + 0.03, 16).rotateX(Math.PI / 2), dark, -W / 2 + 0.04, H + 0.13, 0)
  );
  slate.position.set(0, 0.08, 0.12);
  slate.rotation.x = -0.1;
  g.add(slate);
  let at = 9,
    was = 0,
    up = 0;
  return {
    group: g,
    poke: () => (at = 0),
    update({ t, dt, on }) {
      if (on > 0.8 && was <= 0.8) at = 0.2;
      was = on;
      if (at < 9) at += dt;
      // open slowly, snap shut, and the films spring up
      const open = at < 0.55 ? smooth(at / 0.55) : at < 0.66 ? 1 - (at - 0.55) / 0.11 : 0;
      arm.rotation.z = 0.06 + open * 0.55;
      const want = at < 0.62 ? 0 : 1;
      up = damp(up, want, want ? 5 : 9, dt);
      posters.forEach((p, i) => {
        const k = i - 1;
        p.rotation.z = -k * 0.3 * up;
        p.position.x = k * lerp(0.12, 0.26, up);
        p.position.y = lerp(-0.34, 0.24 - Math.abs(k) * 0.05, up) + Math.sin(t * 1.4 + i) * 0.012 * on;
      });
    }
  };
}

// ---------- Duygu: a box of note cards; the ones nobody opens fade, and one comes back on its day (her app Saklıca) ----------
export function cardBox(color: string): Prop {
  const g = new THREE.Group();
  const shell = mat(color, { r: 0.55 }),
    W = 1.36,
    D = 0.92,
    H = 0.46;
  const b = new Batch();
  b.add(
    shell,
    boxAt(0, 0, 0, W, 0.05, D),
    boxAt(0, 0, D / 2 - 0.025, W, H, 0.05),
    boxAt(0, 0, -D / 2 + 0.025, W, H + 0.16, 0.05),
    boxAt(-W / 2 + 0.025, 0, 0, 0.05, H, D),
    boxAt(W / 2 - 0.025, 0, 0, 0.05, H, D)
  );
  b.add(mat(INK, { r: 0.5 }), boxAt(0, H * 0.3, D / 2 + 0.004, 0.5, 0.2, 0.02));
  b.add(mat(PAPER, { r: 0.8 }), boxAt(0, H * 0.3 + 0.03, D / 2 + 0.012, 0.44, 0.14, 0.02));
  b.build(g);
  const face = printed(
    canvasTexture(440, 280, c => {
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, 440, 280);
      c.fillStyle = '#d9574f';
      c.fillRect(0, 54, 440, 5);
      c.fillStyle = '#20282b';
      c.fillRect(30, 22, 170, 16);
      c.fillStyle = '#b9c6ca';
      for (let i = 0; i < 4; i++) c.fillRect(30, 88 + i * 34, [372, 330, 356, 210][i], 11);
      c.fillStyle = color;
      c.beginPath();
      c.arc(382, 236, 24, 0, 7);
      c.fill();
      c.strokeStyle = '#fff';
      c.lineWidth = 7;
      c.lineCap = c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(371, 236);
      c.lineTo(379, 245);
      c.lineTo(393, 227);
      c.stroke();
    })
  );
  const N = 9;
  const cards = Array.from({ length: N }, (_, i) => {
    const c = new THREE.Group();
    // cards near the back are the forgotten ones: paler paper
    const paper = mat(['#ffffff', '#f6f3ea', '#e9e2d0'][Math.floor(i / 3)], { r: 0.85 });
    const front = i < 3 ? face : paper;
    const sheet = new THREE.Mesh(box(1.18, 0.75, 0.018), [paper, paper, paper, paper, front, paper]);
    sheet.castShadow = sheet.receiveShadow = true;
    c.add(
      sheet,
      mesh(
        box(0.26, 0.1, 0.018),
        mat(i % 3 === 1 ? YELLOW : i % 3 ? INK : color, { r: 0.6 }),
        -0.4 + (i % 4) * 0.26,
        0.42,
        0
      )
    );
    const z = 0.32 - i * 0.082;
    c.position.set(0, 0.46, z);
    c.rotation.x = -0.12;
    g.add(c);
    return { c, z, up: 0 };
  });
  let pick = 0,
    wait = 2.4,
    was = 0;
  return {
    group: g,
    poke: () => {
      pick = (pick + 1) % 3;
      wait = 5;
    },
    update({ t, dt, on }) {
      if (on > 0.8 && was <= 0.8) wait = 4;
      was = on;
      wait -= dt;
      if (wait < 0) {
        pick = (pick + 1) % 3;
        wait = 4.5;
      }
      cards.forEach((k, i) => {
        k.up = damp(k.up, on > 0.3 && i === pick ? 1 : 0, 4.2, dt);
        const e = smooth(clamp(k.up));
        k.c.position.y = 0.46 + e * 0.78 + Math.sin(t * 1.5) * 0.015 * e;
        k.c.position.z = k.z + e * 0.1;
        k.c.rotation.x = -0.12 - e * 0.06;
        k.c.rotation.y = Math.sin(t * 0.8) * 0.05 * e;
      });
    }
  };
}

// ---------- Alper: a Galton board; falling balls pile up into the bell curve ----------
export function bellBoard(color: string): Prop {
  const g = new THREE.Group();
  const ROWS = 8,
    DX = 0.138,
    DY = 0.092,
    R = 0.031,
    FLOOR = 0.1,
    WALL = 0.6,
    TOP = WALL + 0.12 + ROWS * DY;
  /** balls per bin: the binomial distribution of eight left-or-right turns, sixty balls */
  const BINS = [0, 2, 7, 13, 16, 13, 7, 2, 0];
  const frame = mat(color, { r: 0.45 }),
    pin = mat('#5b666a', { r: 0.35, m: 0.4 });
  const W = 9 * DX + 0.1,
    H = 1.72;
  g.add(mesh(rbox(1.62, 0.1, 0.62, 0.04), mat(INK, { r: 0.5 }), 0, 0.05, 0));
  const board = new THREE.Group();
  const b = new Batch();
  b.add(mat('#ffffff', { r: 0.8 }), boxAt(0, 0, -0.04, W, H, 0.04));
  b.add(
    frame,
    boxAt(-W / 2 - 0.03, 0, 0.01, 0.06, H + 0.05, 0.16),
    boxAt(W / 2 + 0.03, 0, 0.01, 0.06, H + 0.05, 0.16),
    boxAt(0, 0, 0.01, W, FLOOR, 0.16),
    boxAt(0, H, 0.01, W, 0.05, 0.16)
  );
  // hopper
  for (const s of [-1, 1])
    b.add(
      frame,
      box(0.52, 0.035, 0.1)
        .rotateZ(s * 0.5)
        .translate(s * 0.3, TOP + 0.21, 0.03)
    );
  for (let i = 1; i < 9; i++) b.add(pin, boxAt((i - 4.5) * DX, FLOOR, 0.03, 0.012, WALL - FLOOR, 0.09));
  for (let r = 0; r < ROWS; r++)
    for (let k = 0; k <= r; k++)
      b.add(
        pin,
        cyl(0.013, 0.013, 0.1, 10)
          .rotateX(Math.PI / 2)
          .translate((k - r / 2) * DX, TOP - r * DY, 0.03)
      );
  b.build(board);
  // the curve the balls are expected to follow
  const s = Math.sqrt(ROWS) / 2;
  const bell = (x: number) => FLOOR + 8 * 2 * R * Math.exp(-((x / DX) ** 2) / (2 * s * s)) + 0.02;
  const curve = new THREE.CatmullRomCurve3(
    Array.from({ length: 33 }, (_, i) => {
      const x = (i / 16 - 1) * 4.4 * DX;
      return new THREE.Vector3(x, bell(x), 0.09);
    })
  );
  board.add(mesh(new THREE.TubeGeometry(curve, 64, 0.012, 8), mat(INK, { r: 0.4 }), 0, 0, 0));
  const total = BINS.reduce((x, y) => x + y, 0);
  const marbles = new THREE.InstancedMesh(ball(R, 14), mat(YELLOW, { r: 0.25 }), total);
  marbles.castShadow = true;
  marbles.frustumCulled = false;
  board.add(marbles);
  board.position.y = 0.08;
  board.rotation.x = -0.08;
  g.add(board);

  // every ball knows its turns and its resting place; the order is shuffled so all bins fill together
  const rnd = seeded(7);
  const shuffle = <T>(a: T[]) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const filled = BINS.map(() => 0);
  const balls = shuffle(BINS.flatMap((n, bin) => Array.from({ length: n }, () => bin))).map(bin => {
    const n = filled[bin]++;
    return {
      turns: shuffle(Array.from({ length: ROWS }, (_, i) => (i < bin ? 1 : 0) as number)),
      x: (bin - 4) * DX + (n % 2 ? 1 : -1) * R * 1.02,
      y: FLOOR + R + Math.floor(n / 2) * R * 1.96
    };
  });
  const STEP = 0.085,
    GAP = 0.032,
    DONE = total * GAP + ROWS * STEP + 0.5;
  const m = new THREE.Matrix4(),
    none = new THREE.Vector3();
  const lay = (clock: number) => {
    balls.forEach((q, i) => {
      const k = (clock - i * GAP) / STEP;
      let x = ((i % 5) - 2) * R * 1.6,
        y = TOP + 0.24;
      if (k > 0) {
        const row = Math.floor(k),
          f = k - row;
        if (row < ROWS) {
          const right = q.turns.slice(0, row).reduce((a, c) => a + c, 0);
          x = (right - row / 2 + (q.turns[row] - 0.5) * f) * DX;
          y = TOP + 0.05 - (row + f * f) * DY + Math.sin(f * Math.PI) * 0.03;
        } else {
          const e = clamp((k - ROWS) / 3.4);
          x = lerp((q.turns.reduce((a, c) => a + c, 0) - ROWS / 2) * DX, q.x, clamp(e * 2));
          y = lerp(TOP + 0.05 - ROWS * DY, q.y, e * e);
        }
      }
      m.makeTranslation(x, y, 0.035);
      // waiting balls stay inside the hopper: only a handful are shown there
      if (k <= 0 && i % 6) m.scale(none);
      marbles.setMatrixAt(i, m);
    });
    marbles.instanceMatrix.needsUpdate = true;
  };
  lay(DONE);
  let clock = DONE,
    was = 0;
  return {
    group: g,
    poke: () => (clock = 0),
    update({ dt, on }) {
      if (on > 0.8 && was <= 0.8) clock = 0;
      was = on;
      if (clock >= DONE) return;
      clock = Math.min(DONE, clock + dt);
      lay(clock);
    }
  };
}
