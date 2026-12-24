// The white part of the model: board, walls, floor drawing, furniture and trees, on a seamless studio backdrop.
import * as THREE from 'three';
import {
  Batch,
  GROUND,
  PAPER,
  YELLOW,
  box,
  boxAt,
  canvasTexture,
  cyl,
  extrude,
  figure,
  mat,
  mesh,
  polygon,
  seeded
} from './kit';
import { AMFI_AT, BENCH_AT, BOARD, BOARD_T, DESK_AT, DESK_H, EMPTY_AT, N_MARK, PLINTH_H, WORK_AT } from './plan';

type Rect = [x: number, z: number, w: number, d: number];
type Opening = [from: number, to: number, sill: number, head: number];

const WALL_T = 0.22;

export function buildModel(scene: THREE.Object3D) {
  const white = new Batch();
  const paper = new THREE.MeshStandardMaterial({ color: PAPER, roughness: 0.92, vertexColors: true });
  const card = (x: number, y: number, z: number, w: number, h: number, d: number) =>
    white.add(paper, boxAt(x, y, z, w, h, d));
  const foot: Rect[] = []; // footprints, for the soft contact shade painted on the floor

  // ---------- walls ----------
  /** Wall along x (alongZ = false) or z, from a to b at `at`, with window or door openings. */
  const wall = (alongZ: boolean, at: number, a: number, b: number, h: number, openings: Opening[] = []) => {
    const put = (p: number, q: number, y: number, hh: number) => {
      if (q - p < 0.01 || hh < 0.01) return;
      const c = (p + q) / 2;
      // a hair of difference in height keeps crossing walls from flickering
      if (alongZ) card(at, y, c, WALL_T, hh + 0.006, q - p);
      else card(c, y, at, q - p, hh, WALL_T);
    };
    let x = a;
    for (const [p, q, sill, head] of [...openings].sort((m, n) => m[0] - n[0])) {
      put(x, p, 0, h);
      put(p, q, 0, sill);
      if (head < h) put(p, q, head, h - head);
      x = q;
    }
    put(x, b, 0, h);
    let y = a;
    for (const [p, q, sill] of [...openings].sort((m, n) => m[0] - n[0])) {
      if (sill > 0) continue;
      foot.push(alongZ ? [at, (y + p) / 2, WALL_T, p - y] : [(y + p) / 2, at, p - y, WALL_T]);
      y = q;
    }
    foot.push(alongZ ? [at, (y + b) / 2, WALL_T, b - y] : [(y + b) / 2, at, b - y, WALL_T]);
  };
  const windows = (from: number, to: number, n: number, w = 1.6): Opening[] =>
    Array.from({ length: n }, (_, i) => {
      const c = from + ((i + 0.5) * (to - from)) / n;
      return [c - w / 2, c + w / 2, 0.8, 2.1];
    });

  wall(false, -13, -21, 21, 2.7, [...windows(-20.5, 3, 5, 2.3), ...windows(3.5, 11, 2, 1.8)]);
  wall(true, -21, -13, 6, 2.2, windows(-12, 5, 4, 1.6));
  wall(true, 21, -13, 7, 2.2, windows(1, 6, 1, 2.4));
  // workshop (works) | measuring room | amphitheatre
  wall(false, -4.4, -21, 11, 1.25, [
    [-16.9, -15.1, 0, 9],
    [-7.3, -5.5, 0, 9],
    [2.2, 3.4, 0, 9],
    [8.6, 10.2, 0, 9]
  ]);
  wall(true, 3.5, -13, -4.4, 1.25, [[-6.6, -5, 0, 9]]);
  wall(true, 11, -13, 0, 1.6, [[-3.4, -1.4, 0, 9]]);
  // low screens between the desks
  for (const x of [-16.45, -12.15, -7.85, -3.55, 0.75, 5.05]) wall(true, x, -4.4, -1.9, 0.95);
  wall(true, 10.4, 0, 6, 1.25, [[2.2, 4, 0, 9]]);
  wall(false, 0, 10.4, 21, 1.25, [[11.4, 13, 0, 9]]);
  wall(false, 6.2, -21, 4.6, 0.62, [
    [-13, -10.6, 0, 9],
    [-2, 0.4, 0, 9]
  ]);
  wall(false, 7, 18.6, 21, 1.25);

  // ---------- furniture ----------
  const desk = (x: number, z: number, w = 2.5, d = 1.35) => {
    card(x, DESK_H - 0.1, z, w, 0.1, d);
    card(x - w / 2 + 0.12, 0, z, 0.1, DESK_H - 0.1, d - 0.12);
    card(x + w / 2 - 0.12, 0, z, 0.1, DESK_H - 0.1, d - 0.12);
    foot.push([x, z, w, d]);
  };
  const chair = (x: number, z: number, turn = 0) => {
    const g = [
      boxAt(0, 0.42, 0, 0.52, 0.07, 0.5),
      boxAt(0, 0.49, -0.24, 0.5, 0.5, 0.06),
      cyl(0.035, 0.035, 0.42, 8).translate(0, 0.21, 0),
      cyl(0.24, 0.26, 0.05, 14).translate(0, 0.03, 0)
    ];
    white.add(paper, ...g.map(q => q.rotateY(turn).translate(x, 0, z)));
    foot.push([x, z, 0.5, 0.5]);
  };
  Object.values(WORK_AT).forEach(([x, z]) => {
    white.add(paper, boxAt(x, 0, z, 2.26, PLINTH_H - 0.12, 2.26));
    card(x, PLINTH_H - 0.12, z, 2.5, 0.12, 2.5);
    foot.push([x, z, 2.5, 2.5]);
  });
  Object.values(DESK_AT).forEach(([x, z], i) => {
    desk(x, z);
    chair(x + (i % 2 ? 0.5 : -0.5), z - 1.25, 0);
  });
  // measuring room: one long bench
  white.add(paper, boxAt(BENCH_AT[0], 0, BENCH_AT[1], 5.6, 0.48, 1.74));
  card(BENCH_AT[0], 0.48, BENCH_AT[1], 5.8, 0.12, 1.9);
  foot.push([BENCH_AT[0], BENCH_AT[1], 5.8, 1.9]);
  // amphitheatre: four steps rising toward the viewer, and the frame of the screen
  for (let i = 0; i < 4; i++) {
    const z = AMFI_AT[1] + 0.6 + i * 1.45;
    card(AMFI_AT[0] + 0.2, 0.28 * i, z + ((3 - i) * 1.45) / 2, 7.6, 0.28, 1.45 * (4 - i));
  }
  foot.push([AMFI_AT[0] + 0.2, AMFI_AT[1] + 2.8, 7.6, 5.8]);
  card(AMFI_AT[0], 0, -12.2, 6.8, 0.22, 1.7);
  foot.push([AMFI_AT[0], -12.2, 6.8, 1.7]);
  // the empty desk
  desk(EMPTY_AT[0], EMPTY_AT[1], 2.7, 1.4);
  chair(EMPTY_AT[0] + 0.4, EMPTY_AT[1] - 1.3, 0);
  // shelves along the workshop's back wall and by the team room
  const shelf = (x: number, z: number, w: number, h: number, rows: number) => {
    for (const s of [-1, 1]) card(x + (s * w) / 2, 0, z, 0.07, h, 0.5);
    for (let r = 0; r <= rows; r++) card(x, (r * (h - 0.07)) / rows, z, w - 0.07, 0.07, 0.49);
    foot.push([x, z, w, 0.5]);
  };
  const rnd = seeded(11);
  for (const x of [-16, -11.2, -6.4, -1.6]) {
    shelf(x, -12.5, 1.7, 1.5, 3);
    for (let k = 0; k < 9; k++)
      white.add(
        paper,
        boxAt(
          x - 0.65 + (k % 3) * 0.62 + rnd() * 0.1,
          0.07 + Math.floor(k / 3) * 0.48,
          -12.5,
          0.16 + rnd() * 0.3,
          0.2 + rnd() * 0.16,
          0.3
        )
      );
  }
  // front terrace: benches, a ping-pong table, stairs down to the mat
  const table = (x: number, z: number) => {
    card(x, 0.62, z, 2.7, 0.08, 1.5);
    white.add(paper, boxAt(x, 0.7, z, 0.03, 0.17, 1.6));
    for (const [a, b] of [
      [-1.2, -0.6],
      [1.2, -0.6],
      [-1.2, 0.6],
      [1.2, 0.6]
    ])
      white.add(paper, boxAt(x + a, 0, z + b, 0.09, 0.62, 0.09));
    foot.push([x, z, 2.7, 1.5]);
  };
  table(-16.4, 9.6);
  for (const [x, z] of [
    [-9.6, 8],
    [-5.4, 11.6],
    [3.4, 8.2]
  ]) {
    card(x, 0.34, z, 2.2, 0.1, 0.55);
    for (const s of [-1, 1]) card(x + s * 0.85, 0, z, 0.1, 0.34, 0.5);
    foot.push([x, z, 2.2, 0.55]);
  }
  for (let i = 0; i < 3; i++) card(6.4, -BOARD_T, 14.21 + i * 0.42, 4.6, 0.18 * (3 - i), 0.42);

  // trees: discs of card on a rod, each a little wider or narrower than the last
  const trees: [number, number, number][] = [
    [-19.4, 12, 1.05],
    [-12.8, 11.8, 0.85],
    [-8.4, 12.4, 1.15],
    [-2.6, 9.4, 0.8],
    [0.6, 12.3, 1.1],
    [9.4, 12.2, 0.9],
    [18.6, 11.8, 1.15],
    [19.6, 9.2, 0.8],
    [-19.6, 7.6, 0.75],
    [9.2, 8.6, 0.7]
  ];
  for (const [x, z, s] of trees) {
    white.add(paper, cyl(0.035, 0.035, 2.3 * s, 8).translate(x, 1.15 * s, z));
    for (let k = 0; k < 8; k++) {
      const r = 0.8 * Math.sin(((k + 0.9) / 8.6) * Math.PI) ** 0.7;
      white.add(paper, cyl(r * s, r * s, 0.05, 30).translate(x, (0.85 + k * 0.19) * s, z));
    }
    foot.push([x, z, 0.9 * s, 0.9 * s]);
  }
  // visitors: uncoloured, because they are not real people
  const poses = (['walk', 'pocket', 'hold'] as const).map((p, i) =>
    extrude(figure(p, i === 1 ? 'short' : 'long'), 0.045, 0, 8).translate(0, 0, -0.022)
  );
  [
    [-13, 8.6, 0.6],
    [-4.4, 9, -0.7],
    [-3.6, 9.4, 0.4],
    [2, 10.6, 0.9],
    [9.2, 5.2, -0.4],
    [19.6, 1.4, 0.5],
    [19.4, 9.6, -0.6],
    [9.6, -9.6, -0.9]
  ].forEach(([x, z, a], i) =>
    white.add(paper, poses[i % 3].clone().rotateY(a).translate(x, 0, z), cyl(0.2, 0.2, 0.03, 18).translate(x, 0.015, z))
  );
  poses.forEach(p => p.dispose());

  // soft shading baked into vertex colours: the foot of every part is a touch darker
  white.build(scene, g => {
    const p = g.attributes.position;
    const c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) c.fill(0.74 + 0.26 * Math.min(1, Math.max(0, p.getY(i) / 0.8)), i * 3, i * 3 + 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  });

  // ---------- board with the floor drawing ----------
  const K = 46;
  const floor = canvasTexture(BOARD.w * K, BOARD.d * K, c => drawFloor(c, K, foot));
  const side = new THREE.MeshStandardMaterial({ color: PAPER, roughness: 0.92 });
  const top = new THREE.MeshStandardMaterial({ map: floor, roughness: 0.95 });
  const board = new THREE.Mesh(box(BOARD.w, BOARD_T, BOARD.d), [side, side, top, side, side, side]);
  board.position.y = -BOARD_T / 2;
  board.receiveShadow = board.castShadow = true;
  scene.add(board);

  buildBackdrop(scene);
  scene.add(buildSign());
}

/** Floor plan graphics: planks, tiles, door swings and the soft contact shade under everything. */
function drawFloor(c: CanvasRenderingContext2D, K: number, foot: Rect[]) {
  const X = (x: number) => (x + BOARD.w / 2) * K;
  const Z = (z: number) => (z + BOARD.d / 2) * K;
  c.fillStyle = '#f3f3f1';
  c.fillRect(0, 0, BOARD.w * K, BOARD.d * K);
  const hatch = (x1: number, z1: number, x2: number, z2: number, step: number, alongZ: boolean, col: string, w = 1) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    const line = (xa: number, za: number, xb: number, zb: number) => {
      c.moveTo(X(xa), Z(za));
      c.lineTo(X(xb), Z(zb));
    };
    if (alongZ) for (let x = x1; x <= x2 + 1e-6; x += step) line(x, z1, x, z2);
    else for (let z = z1; z <= z2 + 1e-6; z += step) line(x1, z, x2, z);
    c.stroke();
  };
  hatch(-21, -13, 3.5, -4.4, 0.5, false, '#e0e1e0'); // workshop planks
  hatch(3.5, -13, 11, -4.4, 0.75, false, '#e0e1e0');
  hatch(3.5, -13, 11, -4.4, 0.75, true, '#e0e1e0');
  hatch(-21, -4.4, 10.4, 6.2, 1.5, false, '#e3e4e3');
  hatch(-21, -4.4, 10.4, 6.2, 1.5, true, '#e3e4e3');
  hatch(10.4, 0, 21, 7, 0.5, true, '#e0e1e0');
  // terrace paving
  c.fillStyle = '#ebecea';
  c.fillRect(0, Z(6.2), BOARD.w * K, BOARD.d * K);
  hatch(-22, 6.2, 22, 14, 2, true, '#dadcdb');
  hatch(-22, 6.2, 22, 14, 2, false, '#dadcdb');
  // door swings, as on a plan
  c.strokeStyle = '#a3aaac';
  c.lineWidth = 2;
  for (const [x, z, r, a] of [
    [-16.9, -4.4, 1.8, 0],
    [-7.3, -4.4, 1.8, 0],
    [2.2, -4.4, 1.2, 0],
    [8.6, -4.4, 1.6, 0],
    [11.4, 0, 1.6, 0],
    [-13, 6.2, 2.4, 0],
    [-2, 6.2, 2.4, 0]
  ]) {
    c.beginPath();
    c.moveTo(X(x), Z(z));
    c.lineTo(X(x), Z(z + r));
    c.arc(X(x), Z(z), r * K, Math.PI / 2, a, true);
    c.stroke();
  }
  // contact shade: drawn off canvas, only its blurred shadow lands on the floor
  const OFF = BOARD.w * K * 3;
  c.fillStyle = '#000';
  c.shadowOffsetX = OFF;
  for (const [blur, alpha] of [
    [110, 0.3],
    [40, 0.24],
    [12, 0.32]
  ]) {
    c.shadowBlur = blur;
    c.shadowColor = `rgba(22,30,34,${alpha})`;
    for (const [x, z, w, d] of foot) c.fillRect(X(x - w / 2) - OFF, Z(z - d / 2), w * K, d * K);
  }
  c.shadowColor = 'transparent';
}

/** Seamless paper behind and under the model: exactly the page's colour, and a second plane that only catches shadows. */
function buildBackdrop(scene: THREE.Object3D) {
  const plane = () => new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2);
  const base = new THREE.Mesh(plane(), new THREE.MeshBasicMaterial({ color: GROUND, toneMapped: false, fog: false }));
  base.position.y = -BOARD_T;
  const shade = new THREE.Mesh(plane(), new THREE.ShadowMaterial({ color: '#1b262b', opacity: 0.34 }));
  shade.position.y = -BOARD_T + 0.004;
  shade.receiveShadow = true;
  scene.add(base, shade);
}

/** The N mark standing on the terrace. */
function buildSign() {
  const g = new THREE.Group();
  const shapes = N_MARK.map(p => polygon(p.map(([x, y]) => [(x - 50) * 0.032, (100 - y) * 0.032] as [number, number])));
  const n = mesh(extrude(shapes, 0.42), mat(YELLOW, { r: 0.5, e: 0.3 }), 0, 0.2, -0.21);
  g.add(n, mesh(box(3.9, 0.2, 1.1), mat(PAPER, { r: 0.94 }), 0, 0.1, 0));
  g.position.set(6.4, 0, 11.2);
  g.rotation.y = -0.32;
  return g;
}
