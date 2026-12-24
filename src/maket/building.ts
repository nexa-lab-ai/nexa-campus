// The white part of the model: board, walls, floor drawing, furniture, trees, and the tools lying on the cutting mat.
import * as THREE from 'three';
import {
  Batch,
  INK,
  MAT,
  PAPER,
  YELLOW,
  ball,
  box,
  boxAt,
  canvasTexture,
  cyl,
  extrude,
  figure,
  mat,
  mesh,
  polygon,
  rbox,
  seeded
} from './kit';
import {
  AMFI_AT,
  BENCH_AT,
  BOARD,
  BOARD_T,
  DESK_AT,
  DESK_H,
  EMPTY_AT,
  N_MARK,
  PLINTH_H,
  WORK_AT
} from './plan';

type Rect = [x: number, z: number, w: number, d: number];
type Opening = [from: number, to: number, sill: number, head: number];

const WALL_T = 0.22;
const CUT_H = 0.05; // the inked cut face on top of every wall, as on an architect's section model

export function buildModel(scene: THREE.Object3D) {
  const white = new Batch();
  const paper = new THREE.MeshStandardMaterial({ color: PAPER, roughness: 0.94, vertexColors: true });
  const cut = mat(INK, { r: 0.9 });
  const foot: Rect[] = []; // footprints, for the soft contact shade painted on the floor

  // ---------- walls ----------
  /** Wall along x (alongZ = false) or z, from a to b at `at`, with window or door openings. */
  const wall = (alongZ: boolean, at: number, a: number, b: number, h: number, openings: Opening[] = []) => {
    const put = (p: number, q: number, y: number, hh: number) => {
      if (q - p < 0.01 || hh < 0.01) return;
      const c = (p + q) / 2;
      white.add(paper, alongZ ? boxAt(at, y, c, WALL_T, hh, q - p) : boxAt(c, y, at, q - p, hh, WALL_T));
    };
    const cap = (p: number, q: number, y: number) => {
      if (q - p < 0.01) return;
      const c = (p + q) / 2;
      white.add(cut, alongZ ? boxAt(at, y, c, WALL_T, CUT_H, q - p) : boxAt(c, y, at, q - p, CUT_H, WALL_T));
    };
    let x = a;
    for (const [p, q, sill, head] of [...openings].sort((m, n) => m[0] - n[0])) {
      put(x, p, 0, h);
      put(p, q, 0, sill);
      if (head < h) put(p, q, head, h - head);
      cap(x, p, h);
      if (head < h) cap(p, q, h);
      x = q;
    }
    put(x, b, 0, h);
    cap(x, b, h);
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
    white.add(paper, boxAt(x, DESK_H - 0.09, z, w, 0.09, d));
    white.add(paper, boxAt(x - w / 2 + 0.09, 0, z, 0.1, DESK_H - 0.09, d - 0.1));
    white.add(paper, boxAt(x + w / 2 - 0.09, 0, z, 0.1, DESK_H - 0.09, d - 0.1));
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
    white.add(paper, boxAt(x, 0, z, 2.3, PLINTH_H - 0.08, 2.3), boxAt(x, PLINTH_H - 0.08, z, 2.5, 0.08, 2.5));
    foot.push([x, z, 2.5, 2.5]);
  });
  Object.values(DESK_AT).forEach(([x, z], i) => {
    desk(x, z);
    chair(x + (i % 2 ? 0.5 : -0.5), z - 1.25, 0);
  });
  // measuring room: one long bench
  white.add(paper, boxAt(BENCH_AT[0], 0, BENCH_AT[1], 5.8, 0.6, 1.9));
  foot.push([BENCH_AT[0], BENCH_AT[1], 5.8, 1.9]);
  // amphitheatre: four steps rising toward the viewer, and the frame of the screen
  for (let i = 0; i < 4; i++) {
    const z = AMFI_AT[1] + 0.6 + i * 1.45;
    white.add(paper, boxAt(AMFI_AT[0] + 0.2, 0, z, 7.6, 0.28 * (i + 1), 1.45));
  }
  foot.push([AMFI_AT[0] + 0.2, AMFI_AT[1] + 2.8, 7.6, 5.8]);
  white.add(paper, boxAt(AMFI_AT[0], 0, -12.2, 6.8, 0.22, 1.7));
  foot.push([AMFI_AT[0], -12.2, 6.8, 1.7]);
  // the empty desk
  desk(EMPTY_AT[0], EMPTY_AT[1], 2.7, 1.4);
  chair(EMPTY_AT[0] + 0.4, EMPTY_AT[1] - 1.3, 0);
  // shelves along the workshop's back wall and by the team room
  const shelf = (x: number, z: number, w: number, h: number, rows: number) => {
    white.add(paper, boxAt(x - w / 2, 0, z, 0.06, h, 0.5), boxAt(x + w / 2, 0, z, 0.06, h, 0.5));
    for (let r = 0; r <= rows; r++) white.add(paper, boxAt(x, (r * (h - 0.06)) / rows, z, w, 0.06, 0.5));
    foot.push([x, z, w, 0.5]);
  };
  const rnd = seeded(11);
  for (const x of [-16, -11.2, -6.4, -1.6]) {
    shelf(x, -12.5, 1.7, 1.5, 3);
    for (let k = 0; k < 9; k++)
      white.add(
        paper,
        boxAt(x - 0.65 + (k % 3) * 0.62 + rnd() * 0.1, 0.07 + Math.floor(k / 3) * 0.48, -12.5, 0.16 + rnd() * 0.3, 0.2 + rnd() * 0.16, 0.3)
      );
  }
  // front terrace: benches, a ping-pong table, stairs down to the mat
  const table = (x: number, z: number) => {
    white.add(paper, boxAt(x, 0.62, z, 2.7, 0.07, 1.5), boxAt(x, 0.69, z, 0.03, 0.17, 1.6));
    for (const [a, b] of [[-1.2, -0.6], [1.2, -0.6], [-1.2, 0.6], [1.2, 0.6]]) white.add(paper, boxAt(x + a, 0, z + b, 0.09, 0.62, 0.09));
    foot.push([x, z, 2.7, 1.5]);
  };
  table(-16.4, 9.6);
  for (const [x, z] of [[-9.6, 8], [-5.4, 11.6], [3.4, 8.2]]) {
    white.add(paper, boxAt(x, 0.34, z, 2.2, 0.09, 0.55), boxAt(x - 0.85, 0, z, 0.12, 0.34, 0.5), boxAt(x + 0.85, 0, z, 0.12, 0.34, 0.5));
    foot.push([x, z, 2.2, 0.55]);
  }
  for (let i = 0; i < 3; i++) white.add(paper, boxAt(6.4, -BOARD_T, 14.15 + i * 0.42, 4.6, BOARD_T - 0.18 * (i + 1) + 0.02, 0.44));

  // trees: a pin and a paper ball, as on a study model
  const trees: [number, number, number][] = [
    [-19.4, 12, 1.05], [-12.8, 11.8, 0.85], [-8.4, 12.4, 1.15], [-2.6, 9.4, 0.8], [0.6, 12.3, 1.1], [9.4, 12.2, 0.9],
    [18.6, 11.8, 1.15], [19.6, 9.2, 0.8], [-19.6, 7.6, 0.75], [9.2, 8.6, 0.7]
  ];
  for (const [x, z, s] of trees) {
    white.add(paper, cyl(0.045, 0.045, 1.2 * s, 6).translate(x, 0.6 * s, z));
    white.add(paper, new THREE.IcosahedronGeometry(0.78 * s, 1).translate(x, 1.55 * s, z));
    foot.push([x, z, 0.9 * s, 0.9 * s]);
  }
  // visitors: uncoloured, because they are not real people
  const poses = (['walk', 'pocket', 'hold'] as const).map((p, i) =>
    extrude(figure(p, i === 1 ? 'short' : 'long'), 0.045, 0, 6).translate(0, 0, -0.022)
  );
  [
    [-13, 8.6, 0.6], [-4.4, 9, -0.7], [-3.6, 9.4, 0.4], [2, 10.6, 0.9], [9.2, 5.2, -0.4], [19.6, 1.4, 0.5], [19.4, 9.6, -0.6], [9.6, -9.6, -0.9]
  ].forEach(([x, z, a], i) =>
    white.add(paper, poses[i % 3].clone().rotateY(a).translate(x, 0, z), cyl(0.2, 0.2, 0.03, 18).translate(x, 0.015, z))
  );
  poses.forEach(p => p.dispose());

  // soft shading baked into vertex colours: the foot of every part is a touch darker
  white.build(scene, g => {
    const p = g.attributes.position;
    const c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) c.fill(0.8 + 0.2 * Math.min(1, Math.max(0, p.getY(i) / 0.9)), i * 3, i * 3 + 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  });

  // ---------- board with the floor drawing ----------
  const K = 46;
  const floor = canvasTexture(BOARD.w * K, BOARD.d * K, c => drawFloor(c, K, foot));
  const side = mat('#d9ddd2', { r: 0.95 });
  const top = new THREE.MeshStandardMaterial({ map: floor, roughness: 0.96 });
  const board = new THREE.Mesh(box(BOARD.w, BOARD_T, BOARD.d), [side, side, top, side, side, side]);
  board.position.y = -BOARD_T / 2;
  board.receiveShadow = board.castShadow = true;
  scene.add(board);

  buildMat(scene);
  buildTools(scene);
  scene.add(buildSign());
}

/** Floor plan graphics: planks, tiles, door swings, axis lines and the soft contact shade under everything. */
function drawFloor(c: CanvasRenderingContext2D, K: number, foot: Rect[]) {
  const X = (x: number) => (x + BOARD.w / 2) * K;
  const Z = (z: number) => (z + BOARD.d / 2) * K;
  c.fillStyle = '#f6f7f2';
  c.fillRect(0, 0, BOARD.w * K, BOARD.d * K);
  const hatch = (x1: number, z1: number, x2: number, z2: number, step: number, alongZ: boolean, col: string, w = 1) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    if (alongZ) for (let x = x1; x <= x2 + 1e-6; x += step) (c.moveTo(X(x), Z(z1)), c.lineTo(X(x), Z(z2)));
    else for (let z = z1; z <= z2 + 1e-6; z += step) (c.moveTo(X(x1), Z(z)), c.lineTo(X(x2), Z(z)));
    c.stroke();
  };
  hatch(-21, -13, 3.5, -4.4, 0.5, false, '#dfe4da'); // workshop planks
  hatch(3.5, -13, 11, -4.4, 0.75, false, '#dde3d9');
  hatch(3.5, -13, 11, -4.4, 0.75, true, '#dde3d9');
  hatch(-21, -4.4, 10.4, 6.2, 1.5, false, '#e0e5dc');
  hatch(-21, -4.4, 10.4, 6.2, 1.5, true, '#e0e5dc');
  hatch(10.4, 0, 21, 7, 0.5, true, '#dfe4da');
  // terrace paving
  c.fillStyle = '#eceee6';
  c.fillRect(0, Z(6.2), BOARD.w * K, BOARD.d * K);
  hatch(-22, 6.2, 22, 14, 2, true, '#d8ded2');
  hatch(-22, 6.2, 22, 14, 2, false, '#d8ded2');
  // walking line through the building
  c.setLineDash([K * 0.28, K * 0.2]);
  c.strokeStyle = '#8fa398';
  c.lineWidth = 2;
  c.beginPath();
  for (const [i, [x, z]] of (
    [[6.4, 14], [6.4, 7.6], [9.4, 7.6], [9.4, -3.2], [9.4, -5.6], [2.8, -5.6], [-20, -5.6], [-20, 3.8], [12.2, 3.8], [12.2, -2.4], [16.2, -2.4]] as const
  ).entries())
    if (i) c.lineTo(X(x), Z(z));
    else c.moveTo(X(x), Z(z));
  c.stroke();
  c.setLineDash([]);
  // door swings, as on a plan
  c.strokeStyle = '#6f877b';
  c.lineWidth = 2;
  for (const [x, z, r, a] of [
    [-16.9, -4.4, 1.8, 0], [-7.3, -4.4, 1.8, 0], [2.2, -4.4, 1.2, 0], [8.6, -4.4, 1.6, 0], [11.4, 0, 1.6, 0], [-13, 6.2, 2.4, 0], [-2, 6.2, 2.4, 0]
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
  for (const [blur, alpha] of [[34, 0.2], [12, 0.22]]) {
    c.shadowBlur = blur;
    c.shadowColor = `rgba(16,42,32,${alpha})`;
    for (const [x, z, w, d] of foot) c.fillRect(X(x - w / 2) - OFF, Z(z - d / 2), w * K, d * K);
  }
  c.shadowColor = 'transparent';
}

/** The self-healing cutting mat: exact page colour, printed grid, and a second plane that only catches shadows. */
function buildMat(scene: THREE.Object3D) {
  const S = 200;
  const grid = canvasTexture(1000, 1000, c => {
    c.fillStyle = MAT;
    c.fillRect(0, 0, 1000, 1000);
    const l = (n: number, w: number, a: number) => {
      c.strokeStyle = `rgba(214,236,178,${a})`;
      c.lineWidth = w;
      c.beginPath();
      for (let i = 0; i <= n; i++) {
        const p = (i * 1000) / n;
        c.moveTo(p, 0);
        c.lineTo(p, 1000);
        c.moveTo(0, p);
        c.lineTo(1000, p);
      }
      c.stroke();
    };
    l(10, 2.4, 0.17);
    l(2, 4, 0.2);
    l(1, 8, 0.3);
  });
  grid.wrapS = grid.wrapT = THREE.RepeatWrapping;
  grid.repeat.set(S / 10, S / 10);
  const base = new THREE.Mesh(
    new THREE.PlaneGeometry(S, S).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: grid, toneMapped: false })
  );
  base.position.y = -BOARD_T;
  scene.add(base);
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(S, S).rotateX(-Math.PI / 2),
    new THREE.ShadowMaterial({ color: '#03231a', opacity: 0.42 })
  );
  shade.position.y = -BOARD_T + 0.004;
  shade.receiveShadow = true;
  scene.add(shade);
}

/** What was used to make the model: a steel rule, a snap-off knife, a pencil, pins and offcuts. */
function buildTools(scene: THREE.Object3D) {
  const Y = -BOARD_T;
  const steel = mat('#c6ccd0', { r: 0.34, m: 0.85 });
  const dark = mat('#24302b', { r: 0.6 });

  const ruler = new THREE.Group();
  const face = canvasTexture(2048, 128, c => {
    c.fillStyle = '#d5dadb';
    c.fillRect(0, 0, 2048, 128);
    c.fillStyle = '#20302a';
    c.font = '600 30px "Atkinson Hyperlegible Mono Variable", monospace';
    for (let i = 0; i <= 300; i++) {
      const x = 14 + i * 6.73;
      c.fillRect(x, 0, 1.6, i % 10 === 0 ? 46 : i % 5 === 0 ? 32 : 20);
      if (i % 10 === 0) c.fillText(String(i / 10), x + 5, 74);
    }
  });
  const rm = new THREE.MeshStandardMaterial({ map: face, roughness: 0.36, metalness: 0.55 });
  ruler.add(mesh(box(32, 0.09, 1.9), [steel, steel, rm, steel, steel, steel] as unknown as THREE.Material, 0, 0.045, 0));
  ruler.position.set(-5, Y, 18.6);
  ruler.rotation.y = 0.035;
  scene.add(ruler);

  const knife = new THREE.Group();
  const yellow = mat(YELLOW, { r: 0.42 });
  const body = mesh(rbox(9.4, 0.62, 1.35, 0.22, 4), yellow, 0, 0.32, 0);
  const slot = mesh(box(6.6, 0.05, 0.3), dark, -0.4, 0.62, 0);
  const slider = mesh(rbox(1.15, 0.34, 0.62, 0.1), dark, -2.2, 0.74, 0);
  for (let i = 0; i < 4; i++) slider.add(mesh(box(0.07, 0.1, 0.6), mat('#3b4a43'), -0.33 + i * 0.22, 0.18, 0));
  const tip = mesh(box(0.9, 0.5, 1.05), steel, -5, 0.3, 0);
  const blade = mesh(
    extrude(polygon([[0, -0.42], [-2.5, -0.42], [-3.3, 0.42], [0, 0.42]]), 0.05).rotateX(-Math.PI / 2),
    steel,
    -5.3,
    0.28,
    0
  );
  knife.add(body, slot, slider, tip, blade);
  for (let i = 1; i < 4; i++) knife.add(mesh(box(0.025, 0.012, 0.95), dark, -5.4 - i * 0.62, 0.34, 0, false).rotateY(-0.35));
  knife.position.set(-27.6, Y, 9.6);
  knife.rotation.y = 1.16;
  scene.add(knife);

  const pencil = new THREE.Group();
  pencil.add(mesh(cyl(0.2, 0.2, 7.6, 6).rotateZ(Math.PI / 2), mat('#d8402a', { r: 0.5 })));
  pencil.add(mesh(new THREE.ConeGeometry(0.2, 0.8, 6).rotateZ(Math.PI / 2), mat('#e9cfa2', { r: 0.8 }), -4.2));
  pencil.add(mesh(new THREE.ConeGeometry(0.07, 0.26, 6).rotateZ(Math.PI / 2), dark, -4.48));
  pencil.position.set(25.6, Y + 0.2, 13);
  pencil.rotation.y = 1.9;
  scene.add(pencil);

  // offcuts of the same white board
  const off = mat('#eef1e9', { r: 0.95 });
  const pieces: [number, number, number, number, number][] = [
    [15.6, 18.2, 3.4, 1.3, 0.3], [18.4, 19.4, 1.6, 1.6, 0.9], [-25.4, -3.4, 2.4, 3.6, 0.2], [-27, -7, 1.4, 1.4, 0.6], [26, 3, 1.2, 4.6, -0.14], [27, -4, 2.6, 1.2, 0.5]
  ];
  for (const [x, z, w, d, a] of pieces) {
    const m = mesh(box(w, 0.16, d), off, x, Y + 0.08, z);
    m.rotation.y = a;
    scene.add(m);
  }
  const l = mesh(extrude(polygon([[0, 0], [4, 0], [4, 1], [1.2, 1], [1.2, 3.4], [0, 3.4]]), 0.16).rotateX(-Math.PI / 2), off, 20.4, Y, 22);
  l.rotation.y = -0.4;
  scene.add(l);
  // pins
  for (const [x, z, col] of [[-24.6, 1.6, '#e8412a'], [-25.4, 2.9, '#ffd21f'], [24.4, 8.2, '#ffd21f'], [22.8, 16.4, '#e8412a']] as const) {
    const p = new THREE.Group();
    p.add(mesh(ball(0.3, 16), mat(col, { r: 0.3 }), 0, 0.85, 0), mesh(cyl(0.03, 0.01, 0.9, 6), steel, 0, 0.4, 0));
    p.position.set(x, Y, z);
    p.rotation.z = 0.35;
    scene.add(p);
  }
}

/** The N mark standing on the terrace. */
function buildSign() {
  const g = new THREE.Group();
  const shapes = N_MARK.map(p => polygon(p.map(([x, y]) => [(x - 50) * 0.032, (100 - y) * 0.032] as [number, number])));
  const n = mesh(extrude(shapes, 0.42), mat(YELLOW, { r: 0.45 }), 0, 0.2, -0.21);
  g.add(n, mesh(box(3.9, 0.2, 1.1), mat(PAPER, { r: 0.94 }), 0, 0.1, 0));
  g.position.set(6.4, 0, 11.2);
  g.rotation.y = -0.32;
  return g;
}
